using System.Diagnostics;

namespace ScoreDAW;

internal static class HostPaths
{
    public const string Version = "0.1.3";
    public static string DataDir { get; private set; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ScoreDAW.Windows");
    public static bool TestMode { get; private set; }
    public static int DebugPort { get; private set; }
    public static string WebRootOverride { get; private set; }
    public static string LogPath => Path.Combine(DataDir, "logs", "host.log");

    public static void Initialize(string[] args)
    {
        TestMode = args.Contains("--test-mode", StringComparer.OrdinalIgnoreCase);
        for (int i = 0; i < args.Length - 1; i++)
        {
            if (args[i] == "--data-dir") DataDir = Path.GetFullPath(args[++i]);
            else if (args[i] == "--web-root") WebRootOverride = Path.GetFullPath(args[++i]);
            else if (args[i] == "--diagnostics-port" && int.TryParse(args[++i], out int port) && port >= 1024 && port <= 65535) DebugPort = port;
        }
        Directory.CreateDirectory(Path.Combine(DataDir, "logs"));
        try { if (File.Exists(LogPath) && new FileInfo(LogPath).Length > 2_000_000) File.Move(LogPath, LogPath + ".previous", true); } catch { }
        Log($"Starting ScoreDAW Windows {Version}; OS {Environment.OSVersion.Version}; .NET {Environment.Version}; test mode={TestMode}");
    }

    public static void Log(string message)
    {
        try { File.AppendAllText(LogPath, $"{DateTimeOffset.Now:O} {message}{Environment.NewLine}"); } catch { }
    }

    public static bool IsTrusted(string address) => Uri.TryCreate(address, UriKind.Absolute, out var uri) && uri.Scheme == "https" && uri.Host.Equals(MainForm.AppHost, StringComparison.OrdinalIgnoreCase) && uri.IsDefaultPort;
}
