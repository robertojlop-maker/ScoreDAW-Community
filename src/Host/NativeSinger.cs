using System.Diagnostics;
using System.Security.Cryptography;
using Microsoft.ML.OnnxRuntime;
using Microsoft.ML.OnnxRuntime.Tensors;

namespace ScoreDAW;

// One lazily loaded CPU model for every singer/phrase. The score, diction,
// measured expression, gain and room processing remain in the existing engine.
internal sealed class NativeSinger : IDisposable
{
    private const string ModelHash = "3880a7bf207da0f02b1f33c5db790f00e62a1cf15789d80298a3652e1fed71eb";
    private readonly string modelPath;
    private readonly SemaphoreSlim lane = new(1, 1);
    private InferenceSession session;
    private bool disposed;
    public bool Available => File.Exists(modelPath);
    public NativeSinger(string webRoot) => modelPath = Path.Combine(webRoot, "tools", "voz-viva", "neural-runtime", "vocoder.onnx");

    private InferenceSession Session()
    {
        if (session != null) return session;
        using (var file = File.OpenRead(modelPath))
            if (Convert.ToHexStringLower(SHA256.HashData(file)) != ModelHash) throw new InvalidDataException("The singing model checksum does not match.");
        using var options = new SessionOptions {
            IntraOpNumThreads = Math.Clamp(Environment.ProcessorCount / 4, 1, 4),
            InterOpNumThreads = 1, ExecutionMode = ExecutionMode.ORT_SEQUENTIAL,
            GraphOptimizationLevel = GraphOptimizationLevel.ORT_ENABLE_ALL
        };
        OrtEnv.Instance().DisableTelemetryEvents();
        session = new InferenceSession(modelPath, options);
        HostPaths.Log("Native singer ready; ONNX Runtime CPU; model=" + ModelHash);
        return session;
    }

    public async Task<object> Render(int frames, string mel64, string pitch64)
    {
        if (frames < 1 || frames > 6000) throw new ArgumentOutOfRangeException(nameof(frames));
        byte[] melBytes = Convert.FromBase64String(mel64), pitchBytes = Convert.FromBase64String(pitch64);
        if (melBytes.Length != checked(frames * 128 * sizeof(float)) || pitchBytes.Length != frames * sizeof(float)) throw new InvalidDataException("Invalid singing feature dimensions.");
        var mel = new float[frames * 128]; var pitch = new float[frames];
        Buffer.BlockCopy(melBytes, 0, mel, 0, melBytes.Length); Buffer.BlockCopy(pitchBytes, 0, pitch, 0, pitchBytes.Length);
        if (Array.Exists(mel, x => !float.IsFinite(x)) || Array.Exists(pitch, x => !float.IsFinite(x) || x < 0)) throw new InvalidDataException("Invalid singing feature value.");
        await lane.WaitAsync().ConfigureAwait(false);
        try {
            ObjectDisposedException.ThrowIf(disposed, this);
            return await Task.Run<object>(() => {
                var clock = Stopwatch.StartNew();
                var inputs = new[] {
                    NamedOnnxValue.CreateFromTensor("mel", new DenseTensor<float>(mel, new[] { 1, frames, 128 })),
                    NamedOnnxValue.CreateFromTensor("f0", new DenseTensor<float>(pitch, new[] { 1, frames }))
                };
                using var output = Session().Run(inputs);
                float[] pcm = output.First(x => x.Name == "waveform").AsTensor<float>().ToArray();
                byte[] data = new byte[pcm.Length * sizeof(float)]; Buffer.BlockCopy(pcm, 0, data, 0, data.Length);
                return new { pcm = Convert.ToBase64String(data), sampleRate = 44100, samples = pcm.Length, milliseconds = clock.Elapsed.TotalMilliseconds };
            }).ConfigureAwait(false);
        } finally { lane.Release(); }
    }

    public void Dispose()
    {
        // Pending callers fail cleanly; wait for only the current phrase before releasing native memory.
        disposed = true;
        lane.Wait();
        try { session?.Dispose(); session = null; } finally { lane.Release(); }
    }
}
