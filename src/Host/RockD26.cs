// Offline D26. Only the trusted main ScoreDAW WebView reaches this bridge.
// No arbitrary paths or arguments are accepted from a project or a web page.
using System.Diagnostics;
using System.Linq;
using System.Text;
using System.Text.Json.Nodes;

namespace ScoreDAW;
internal sealed class RockD26 : IDisposable
{
    private static readonly string Root = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory,
        "..","..","Laboratorio Vocal","Rock D - 26 - Voz rock"));
    private static readonly string Python = Path.Combine(Environment.GetFolderPath(
        Environment.SpecialFolder.UserProfile), "anaconda3", "python.exe");
    private static readonly string Session = Path.Combine(Root,"integracion","sesion.py");
    private static readonly string PopSession = Path.Combine(AppContext.BaseDirectory, "voices","PopSinger","studio.py");
    private static readonly string PopData = Path.Combine(HostPaths.DataDir,"Singers","Pop-P03B-v1");
    private static readonly string PopPython = Path.Combine(Path.GetDirectoryName(Python),"envs","chatterbox","python.exe");
    private bool idlePop;
    private static readonly string PopProfile = Path.GetFullPath(Path.Combine(Root,"..","Perfiles locales","PopSinger-P03B-v1"));
    public bool PopAvailable => Available && File.Exists(PopSession)
        && File.Exists(Path.Combine(AppContext.BaseDirectory, "web","tools","voz-viva","assets","voices","english-lexicon.json"))
        && new[]{"profile.json","solo.npz","solo+moon.npz","drive+solo.npz"}.All(f=>File.Exists(Path.Combine(PopProfile,f)));
    private readonly object sync = new();
    private Process child, idle;
    private System.Threading.Timer expiry;
    public bool ReleaseIdle() {
        lock(sync){
            expiry?.Dispose(); expiry=null;
            var p=idle; idle=null;
            if(p!=null){
                try { if(!p.HasExited)p.Kill(true); } catch {}
                p.Dispose();
            }
            return true;
        }
    }
    private string id;
    private JsonObject status;
    private bool closed;
    public bool Available => File.Exists(Python) && File.Exists(Session)
        && File.Exists(Path.Combine(Path.GetDirectoryName(Python), "envs","chatterbox","python.exe"))
        && File.Exists(Path.Combine(Root,"fuentes","modelos","SoulX-Singer","model.pt"));
    private static JsonObject State(string name,string message) =>
        new() { ["state"]=name,["percent"]=0,["message"]=message };

    public object Start(JsonObject request)
    {
        if (!Available) throw new InvalidOperationException("The local singing engine is unavailable.");
        // The request selects one of two built-in engines. No path comes from a score.
        var singer=request["singer"]?.ToString() ?? "m26";
        if(singer!="m26" && singer!="p03b")throw new InvalidOperationException("Unknown local singer.");
        bool pop=singer=="p03b";
        if(pop && !PopAvailable)throw new InvalidOperationException("Pop Singer is not installed on this computer. A saved take can still play.");
        var json=request.ToJsonString();
        if (Encoding.UTF8.GetByteCount(json)>4*1024*1024) throw new InvalidOperationException("Vocal plan is too large.");
        lock(sync)
        {
            if(closed || child!=null) throw new InvalidOperationException("Wait for the current vocal render.");
            var ticket=Guid.NewGuid().ToString("N");
            bool warm=request["checks"]?["warm"]?.ToString().Equals("true",StringComparison.OrdinalIgnoreCase)==true;
            if(!warm || idlePop!=pop || idle?.HasExited==true)ReleaseIdle();
            expiry?.Dispose();expiry=null;
            var info = new ProcessStartInfo(pop ? PopPython : Python) {
                UseShellExecute=false, CreateNoWindow=true, WorkingDirectory=Root,
                RedirectStandardInput=true, RedirectStandardOutput=true, RedirectStandardError=true,
                StandardInputEncoding=new UTF8Encoding(false), StandardOutputEncoding=Encoding.UTF8,
                StandardErrorEncoding=Encoding.UTF8
            };
            if(pop){
                info.Environment["SCORED_D26_ROOT"]=Root;
                info.Environment["SCORED_WEB_ROOT"]=Path.Combine(AppContext.BaseDirectory,"web");
                info.Environment["SCORED_POP_DATA"]=PopData;
            }
            foreach(string arg in new[]{"-I","-B","-u",pop ? PopSession : Session,warm?"--loop":ticket}) info.ArgumentList.Add(arg);
            var proc=idle ?? Process.Start(info) ?? throw new InvalidOperationException("Singer could not start.");
            bool resumed=idle!=null;idle=null;child=proc;id=ticket;status=State("work",pop ? "Starting Pop Singer" : "Starting Rock Singer");
            _=Task.Run(()=>Run(proc,ticket,json,warm,resumed,pop));
            return new {id=ticket};
        }
    }
    private async Task Run(Process proc,string ticket,string json,bool warm,bool resumed,bool pop)
    {
        bool retained=false;
        try {
            if(!resumed)proc.BeginErrorReadLine();
            if(warm){
                await proc.StandardInput.WriteLineAsync(ticket+" "+json);
                await proc.StandardInput.FlushAsync();
            } else {
                await proc.StandardInput.WriteAsync(json);
                proc.StandardInput.Close();
            }
            JsonObject last=null;
            while(await proc.StandardOutput.ReadLineAsync() is string text) {
                if(!text.StartsWith('{'))continue;
                var line=JsonNode.Parse(text) as JsonObject;
                if(line==null) continue;
                last=line;
                if(warm && line["state"]?.ToString()=="ready")break;
                lock(sync) {
                    if (ticket==id && child==proc && line["state"]?.ToString()=="work")status=line;
                }
            }
            if(!warm)await proc.WaitForExitAsync();
            if(last?["state"]?.ToString()=="ready" && (warm || proc.ExitCode==0)) {
                string audio=pop ? Path.Combine(PopData,"sessions",ticket,"voz.wav")
                    : Path.Combine(Root,"intercambio","sesiones",ticket,"voz.wav");
                var bytes=new FileInfo(audio).Length;
                if(bytes<44 || bytes>100000000 || last["result"]?["bytes"]?.GetValue<long>()!=bytes)
                    throw new IOException("Invalid vocal audio");
                string file="d26-"+ticket+".wav";
                File.Copy(audio, Path.Combine(MainForm.RenderDir,file),false);
                last["url"]="https://"+MainForm.RenderHost+"/"+file;
            } else if(last?["state"]?.ToString()!="error")
                last=State("error","The singer stopped unexpectedly. Check the local lab session log.");
            lock(sync) { if(child==proc && id==ticket){status=last; child=null;
                if(warm && last["state"]?.ToString()=="ready" && !closed){
                    idle=proc;idlePop=pop;
                    expiry=new System.Threading.Timer(_=>{lock(sync){if(idle==proc)ReleaseIdle();}},null,300000,System.Threading.Timeout.Infinite);
                    retained=true;
                }} }
        } catch(Exception e) {
            HostPaths.Log("D26: "+e.GetType().Name);
            try { if(!proc.HasExited)proc.Kill(true); } catch {}
            lock(sync) { if (child==proc){status=State("error","The singer could not finish. Check the local installation."); child=null;} }
        } finally {if(!retained)proc.Dispose();}
    }
    public object Status(string ticket) {
        lock(sync) {
            if(ticket!=id || status==null) throw new InvalidOperationException("D26 session not found.");
            return status.DeepClone();
        }
    }
    public bool Stop(string ticket) {
        lock(sync) {
            if(ticket!=id || child==null)return false;
            var p=child;
            try { if(!p.HasExited)p.Kill(true); } catch(Exception e){HostPaths.Log("D26 stop: "+e.GetType().Name);}
            child=null;
            status=State("cancelled","Vocal render cancelled. Your previous take is unchanged.");
            return true;
        }
    }
    public void Dispose() {lock(sync){closed=true;Stop(id);ReleaseIdle();}}
}
