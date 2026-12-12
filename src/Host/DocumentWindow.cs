using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ScoreDAW;

// Manuals share the local resource mapping, without exposing the native bridge.
internal sealed class DocumentWindow : Form
{
    private readonly WebView2 view = new() { Dock = DockStyle.Fill };
    public DocumentWindow(CoreWebView2Environment environment, string root, string address)
    {
        Text = "ScoreDAW — Manual";
        Size = new Size(1180, 850);
        MinimumSize = new Size(700, 500);
        StartPosition = FormStartPosition.CenterParent;
        Controls.Add(view);
        Load += async (_, _) =>
        {
            try
            {
                await view.EnsureCoreWebView2Async(environment);
                var core = view.CoreWebView2;
                core.SetVirtualHostNameToFolderMapping(MainForm.AppHost, root, CoreWebView2HostResourceAccessKind.DenyCors);
                core.Settings.AreHostObjectsAllowed = false;
                core.Settings.IsWebMessageEnabled = false;
                core.NavigationStarting += (_, e) => { if (!HostPaths.IsTrusted(e.Uri)) { e.Cancel = true; MainForm.OpenExternal(e.Uri); } };
                core.NewWindowRequested += (_, e) => { e.Handled = true; if (HostPaths.IsTrusted(e.Uri)) core.Navigate(e.Uri); else MainForm.OpenExternal(e.Uri); };
                core.DocumentTitleChanged += (_, _) => Text = "ScoreDAW — " + core.DocumentTitle;
                core.Navigate(address);
            }
            catch (Exception error) { HostPaths.Log("Manual window: " + error); Close(); }
        };
        FormClosed += (_, _) => view.Dispose();
    }
}
