using System;
using System.IO;
using System.Text.Json;
using System.Threading.Tasks;
using System.Windows;
using Microsoft.Web.WebView2.Core;

namespace ScadaTankSimulation
{
    public partial class MainWindow : Window
    {
        public MainWindow()
        {
            InitializeComponent();
            InitializeWebView();
        }

        private async void InitializeWebView()
        {
            try
            {
                await webView.EnsureCoreWebView2Async();

                // Get the path to wwwroot/index.html
                var htmlPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "wwwroot", "index.html");

                if (File.Exists(htmlPath))
                {
                    webView.Source = new Uri(htmlPath);
                }
                else
                {
                    // Fallback for development
                    var currentDir = Directory.GetCurrentDirectory();
                    var devPath = Path.Combine(currentDir, "wwwroot", "index.html");

                    if (File.Exists(devPath))
                    {
                        webView.Source = new Uri(devPath);
                    }
                    else
                    {
                        MessageBox.Show($"Cannot find index.html\nSearched in:\n{htmlPath}\n{devPath}",
                                       "File Not Found", MessageBoxButton.OK, MessageBoxImage.Error);
                    }
                }

                // Set up web message receiver for communication from JS
                webView.WebMessageReceived += WebView_WebMessageReceived;

                // Configure WebView2 settings
                webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = false;
                webView.CoreWebView2.Settings.AreDevToolsEnabled = true;
            }
            catch (Exception ex)
            {
                MessageBox.Show($"Error initializing WebView2: {ex.Message}",
                               "Initialization Error", MessageBoxButton.OK, MessageBoxImage.Error);
            }
        }

        private void WebView_WebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try
            {
                var message = JsonSerializer.Deserialize<JsonMessage>(e.WebMessageAsJson);

                if (message != null)
                {
                    // Handle messages from JavaScript
                    switch (message.Type)
                    {
                        case "statusUpdate":
                            // Could log or process status updates here
                            break;
                        case "alarm":
                            // Handle alarm notifications
                            break;
                        case "stateChange":
                            // Handle state transitions
                            break;
                    }
                }
            }
            catch (Exception ex)
            {
                // Silently handle parsing errors
                System.Diagnostics.Debug.WriteLine($"Error parsing web message: {ex.Message}");
            }
        }

        // Methods to call JavaScript from C# (can be used for future enhancements)
        public async Task StartProcessAsync()
        {
            await webView.CoreWebView2.ExecuteScriptAsync("startProcess();");
        }

        public async Task StopProcessAsync()
        {
            await webView.CoreWebView2.ExecuteScriptAsync("stopProcess();");
        }

        public async Task ResetProcessAsync()
        {
            await webView.CoreWebView2.ExecuteScriptAsync("resetProcess();");
        }

        public async Task SetControlModeAsync(bool usePid)
        {
            await webView.CoreWebView2.ExecuteScriptAsync($"setControlMode({usePid.ToString().ToLower()});");
        }
    }

    // Message class for communication with JavaScript
    public class JsonMessage
    {
        public string? Type { get; set; }
        public int? State { get; set; }
        public double? Temperature { get; set; }
        public double? Level { get; set; }
        public string? Message { get; set; }
    }
}
