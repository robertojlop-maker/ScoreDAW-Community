namespace ScoreDAW;

internal static class Program
{
    [STAThread]
    private static void Main(string[] args)
    {
        HostPaths.Initialize(args);
        ApplicationConfiguration.Initialize();
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
        Application.ThreadException += (_, e) =>
        {
            HostPaths.Log("UI exception: " + e.Exception);
            MessageBox.Show($"{e.Exception.Message}\n\nDiagnostic log:\n{HostPaths.LogPath}", "ScoreDAW for Windows", MessageBoxButtons.OK, MessageBoxIcon.Error);
        };
        AppDomain.CurrentDomain.UnhandledException += (_, e) => HostPaths.Log("Fatal exception: " + e.ExceptionObject);
        TaskScheduler.UnobservedTaskException += (_, e) => { HostPaths.Log("Background exception: " + e.Exception); e.SetObserved(); };
        Application.Run(new MainForm(args));
    }
}
