// =====================================================================
//  ScoreDAW for Windows — MainForm.cs
//  ---------------------------------------------------------------------
//  The window: a WebView2 that shows the SAME interface as the web
//  version (index.html, css, js), served from https://app.scoredaw/ so
//  everything a browser allows (audio worklets, Web MIDI, microphone,
//  file pickers) works. Native features (plugins, file dialogs) are
//  reached through Bridge.cs.
// =====================================================================
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ScoreDAW
{
    public sealed class HostSettings
    {
        public List<string> PluginFolders { get; set; } = new();
        public int BufferMs { get; set; } = 20;
        public int X { get; set; } = -1;
        public int Y { get; set; } = -1;
        public int W { get; set; } = 1600;
        public int H { get; set; } = 950;
        public bool Maximized { get; set; } = true;

        private static string PathOf => Path.Combine(PluginScanner.DataDir, "settings.json");
        public static HostSettings Load()
        {
            try { if (File.Exists(PathOf)) return JsonSerializer.Deserialize<HostSettings>(File.ReadAllText(PathOf)) ?? new HostSettings(); }
            catch { }
            return new HostSettings();
        }
        public void Save()
        {
            Directory.CreateDirectory(PluginScanner.DataDir);
            File.WriteAllText(PathOf + ".tmp", JsonSerializer.Serialize(this, new JsonSerializerOptions { WriteIndented = true }));
            File.Move(PathOf + ".tmp", PathOf, true);
        }
    }

    public sealed class MainForm : Form
    {
        // ------------------------------------------------------------ CONFIG
        public const string AppHost = "app.scoredaw";           // virtual host of the interface
        public const string RenderHost = "render.scoredaw";     // virtual host of offline plugin renders
        public static readonly string RenderDir = Path.Combine(HostPaths.DataDir, "render", Environment.ProcessId.ToString());

        private readonly WebView2 web = new() { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(14, 12, 28) };
        private readonly System.Windows.Forms.Timer idleTimer = new() { Interval = 33 };
        private readonly string[] args;
        internal HostSettings Settings = HostSettings.Load();
        internal Bridge Bridge;
        private bool closeConfirmed;
        private FormWindowState stateBeforeFull;
        private FormBorderStyle borderBeforeFull;

        public MainForm(string[] args)
        {
            this.args = args;
            Text = "ScoreDAW for Windows v" + HostPaths.Version;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.FromArgb(14, 12, 28);
            MinimumSize = new Size(1100, 680);
            StartPosition = Settings.X >= 0 ? FormStartPosition.Manual : FormStartPosition.CenterScreen;
            if (Settings.X >= 0) Location = new Point(Settings.X, Settings.Y);
            Size = new Size(Settings.W, Settings.H);
            if (Settings.Maximized) WindowState = FormWindowState.Maximized;
            if (HostPaths.TestMode) { ShowInTaskbar = false; WindowState = FormWindowState.Minimized; }
            KeyPreview = true;
            Controls.Add(web);
            Load += async (s, e) => {
                try { await InitAsync(); }
                catch (Exception error) { HostPaths.Log("Initialization failed: " + error); MessageBox.Show(error.Message + "\n\nLog: " + HostPaths.LogPath, "ScoreDAW for Windows", MessageBoxButtons.OK, MessageBoxIcon.Error); Close(); }
            };
        }

        /// <summary>Folder with index.html: "web" next to the exe, else the first parent folder that has it.</summary>
        private static string FindWebRoot()
        {
            if (HostPaths.WebRootOverride != null)
                return File.Exists(Path.Combine(HostPaths.WebRootOverride, "index.html")) ? HostPaths.WebRootOverride : null;
            string exeDir = AppContext.BaseDirectory;
            string local = Path.Combine(exeDir, "web");
            if (File.Exists(Path.Combine(local, "index.html"))) return local;
            // Source/debug launches use this project's web folder only.
            var dir = new DirectoryInfo(exeDir);
            for (int i = 0; i < 6 && dir != null; i++, dir = dir.Parent)
                if (File.Exists(Path.Combine(dir.FullName, "global.json")) && File.Exists(Path.Combine(dir.FullName, "web", "index.html"))) return Path.Combine(dir.FullName, "web");
            return null;
        }

        private async Task InitAsync()
        {
            string root = FindWebRoot();
            if (root == null)
            {
                MessageBox.Show("The ScoreDAW interface (index.html) was not found.\nPut the 'web' folder next to ScoreDAW.exe.", "ScoreDAW", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close(); return;
            }
            Directory.CreateDirectory(RenderDir);
            string browserArgs = "--autoplay-policy=no-user-gesture-required --disable-features=CalculateNativeWinOcclusion";
            if (HostPaths.TestMode) browserArgs += " --use-fake-device-for-media-stream --use-fake-ui-for-media-stream --disable-background-timer-throttling";
            if (HostPaths.DebugPort > 0) browserArgs += " --remote-debugging-address=127.0.0.1 --remote-debugging-port=" + HostPaths.DebugPort;
            var options = new CoreWebView2EnvironmentOptions(browserArgs);
            CoreWebView2Environment env;
            try
            {
                env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(HostPaths.DataDir, "WebView2"), options);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                MessageBox.Show("ScoreDAW needs the Microsoft Edge WebView2 Runtime (included in Windows 11).\nDownload it from https://developer.microsoft.com/microsoft-edge/webview2/", "ScoreDAW", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close(); return;
            }
            await web.EnsureCoreWebView2Async(env);
            var cw = web.CoreWebView2;
            cw.SetVirtualHostNameToFolderMapping(AppHost, root, CoreWebView2HostResourceAccessKind.DenyCors);
            HostPaths.Log("WebView2 " + env.BrowserVersionString + "; web root: " + root);
            cw.SetVirtualHostNameToFolderMapping(RenderHost, RenderDir, CoreWebView2HostResourceAccessKind.Allow);
            cw.Settings.AreHostObjectsAllowed = false;
            cw.Settings.AreDefaultContextMenusEnabled = false;     // ScoreDAW has its own right-click menus
            cw.Settings.AreBrowserAcceleratorKeysEnabled = false;  // Ctrl+P, Ctrl+F… belong to ScoreDAW
            cw.Settings.IsStatusBarEnabled = false;
            cw.Settings.IsZoomControlEnabled = false;              // ScoreDAW has its own interface scale
            cw.Settings.AreDevToolsEnabled = true;                 // Ctrl+Shift+I (diagnostics)
            cw.PermissionRequested += (s, e) => {
                HostPaths.Log("Permission: " + e.PermissionKind + "; trusted=" + HostPaths.IsTrusted(e.Uri));
                if (!HostPaths.IsTrusted(e.Uri)) { e.State = CoreWebView2PermissionState.Deny; e.Handled = true; return; }
                if (new[] { "Microphone", "MidiSystemExclusiveMessages", "ClipboardRead", "FileReadWrite" }.Contains(e.PermissionKind.ToString())) { e.State = CoreWebView2PermissionState.Allow; e.Handled = true; }
            };   // microphone, MIDI, clipboard, files
            cw.NewWindowRequested += (s, e) => { e.Handled = true; if (HostPaths.IsTrusted(e.Uri)) new DocumentWindow(env, root, e.Uri).Show(this); else OpenExternal(e.Uri); };
            cw.NavigationStarting += (s, e) => { if (!HostPaths.IsTrusted(e.Uri)) { e.Cancel = true; OpenExternal(e.Uri); } };
            cw.NavigationCompleted += (s, e) => HostPaths.Log("Navigation completed: " + e.IsSuccess + "; " + e.WebErrorStatus);
            cw.ProcessFailed += (s, e) => HostPaths.Log("WebView2 process failed: " + e.ProcessFailedKind);
            cw.DocumentTitleChanged += (s, e) => Text = "ScoreDAW for Windows v" + HostPaths.Version +
                (string.IsNullOrWhiteSpace(cw.DocumentTitle) || cw.DocumentTitle == "ScoreDAW" ? "" : " — " + cw.DocumentTitle);
            cw.DownloadStarting += OnDownloadStarting;
            Bridge = new Bridge(this, cw, root);
            cw.WebMessageReceived += (s, e) => { if (HostPaths.IsTrusted(e.Source) && HostPaths.IsTrusted(cw.Source)) Bridge.OnMessage(e.WebMessageAsJson); };
            idleTimer.Tick += (s, e) => Bridge?.Tick();
            idleTimer.Start();
            // The interface files (js, css, html) change with every ScoreDAW update, but WebView2 keeps
            // a disk cache of them: without this an updated ScoreDAW could still run the OLD scripts.
            // Only the cache is cleared — your settings, presets and library folders (local storage) stay.
            // Preserve useful compiled/resource caches on repeat launches; invalidate on an app update.
            string cacheVersionFile = Path.Combine(HostPaths.DataDir, "cache-version.txt");
            string cacheVersion = HostPaths.Version + ":" + File.GetLastWriteTimeUtc(Path.Combine(root, "index.html")).Ticks;
            try {
                if (!File.Exists(cacheVersionFile) || File.ReadAllText(cacheVersionFile) != cacheVersion) {
                    await cw.Profile.ClearBrowsingDataAsync(CoreWebView2BrowsingDataKinds.DiskCache);
                    File.WriteAllText(cacheVersionFile, cacheVersion);
                }
            } catch (Exception error) { HostPaths.Log("Cache update: " + error.Message); }
            cw.Navigate("https://" + AppHost + "/index.html");
        }

        /// <summary>A file opened with ScoreDAW.exe (double-click a .sdaw.json) is sent to the interface once it is ready.</summary>
        internal string StartupFile => args.FirstOrDefault(a => File.Exists(a) && (a.EndsWith(".json", StringComparison.OrdinalIgnoreCase) || a.EndsWith(".sdaw", StringComparison.OrdinalIgnoreCase)));

        internal static void OpenExternal(string url)
        {
            if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || (uri.Scheme != "https" && uri.Scheme != "http" && uri.Scheme != "mailto")) return;
            try { System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(url) { UseShellExecute = true }); } catch (Exception e) { HostPaths.Log("Open link: " + e.Message); }
        }

        /// <summary>Exports (WAV, MIDI, project…) are saved with the normal Windows "Save as" dialog.</summary>
        private void OnDownloadStarting(object sender, CoreWebView2DownloadStartingEventArgs e)
        {
            var deferral = e.GetDeferral();
            BeginInvoke(new Action(() =>
            {
                using (deferral)
                {
                    string name = Path.GetFileName(e.ResultFilePath);
                    string ext = Path.GetExtension(name);
                    using var dlg = new SaveFileDialog { FileName = name, Filter = (ext.Length > 1 ? ext.TrimStart('.').ToUpperInvariant() + " file|*" + ext + "|" : "") + "All files|*.*", OverwritePrompt = true };
                    if (dlg.ShowDialog(this) == DialogResult.OK)
                    {
                        e.ResultFilePath = dlg.FileName; e.Handled = true;
                        // tell the page how it ended: the file is complete (renamed over the old one) or failed
                        var op = e.DownloadOperation; string path = dlg.FileName;
                        op.StateChanged += (s2, e2) =>
                        {
                            if (op.State == CoreWebView2DownloadState.Completed) Bridge?.Event("download", new { state = "completed", path, name });
                            else if (op.State == CoreWebView2DownloadState.Interrupted) Bridge?.Event("download", new { state = "failed", path, name, reason = op.InterruptReason.ToString() });
                        };
                    }
                    else { e.Cancel = true; Bridge?.Event("download", new { state = "cancelled", name }); }
                }
            }));
        }

        internal void ToggleFullScreen()
        {
            if (FormBorderStyle != FormBorderStyle.None)
            {
                stateBeforeFull = WindowState; borderBeforeFull = FormBorderStyle;
                FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Normal; WindowState = FormWindowState.Maximized;
            }
            else { FormBorderStyle = borderBeforeFull; WindowState = stateBeforeFull; }
        }

        protected override void OnKeyDown(KeyEventArgs e)
        {
            if (e.KeyCode == Keys.F11) { ToggleFullScreen(); e.Handled = true; }
            else if (e.KeyCode == Keys.I && e.Control && e.Shift) { web.CoreWebView2?.OpenDevToolsWindow(); e.Handled = true; }
            base.OnKeyDown(e);
        }

        /// <summary>The page asked to stay open (its autosave failed and the user chose to save first).</summary>
        internal void CancelClose() { closeConfirmed = false; }

        /// <summary>Before closing: the interface saves the plugin states into the autosave.</summary>
        protected override void OnFormClosing(FormClosingEventArgs e)
        {
            if (!closeConfirmed && Bridge != null && Bridge.Ready)
            {
                e.Cancel = true;
                closeConfirmed = true;
                Bridge.RequestClose(() => BeginInvoke(new Action(Close)));
                return;
            }
            Settings.Maximized = WindowState == FormWindowState.Maximized;
            if (WindowState == FormWindowState.Normal) { Settings.X = Left; Settings.Y = Top; Settings.W = Width; Settings.H = Height; }
            try { Settings.Save(); } catch { }
            idleTimer.Stop();
            Bridge?.Shutdown();
            base.OnFormClosing(e);
        }
    }
}
