# SCADA Tank Simulation

Aromatherapy Candle Production System - SCADA Tank Simulation with WPF and WebView2.

## Features

- 🎛️ **Real-time tank level and temperature simulation**
- 🤖 **PID control algorithm** for automatic process control
- 🎮 **Manual control mode** with valve and heater sliders
- 📊 **Real-time Chart.js visualization** for level and temperature trends
- 🚨 **Alarm system** (high/low level, high/low temperature)
- 🎨 **Dark industrial theme** matching XAML design
- 🔗 **C# ↔ JavaScript bidirectional communication** via WebView2
- 🌐 **Cross-platform development** - Runs in browser on Linux, WPF app on Windows

## How to Run

### Linux Development (Browser Mode)

Simply serve the wwwroot directory with any HTTP server:

```bash
# Using Python 3
python3 -m http.server 8000 --directory wwwroot

# Or using Python 2
python -m SimpleHTTPServer 8000 --directory wwwroot

# Or using Node.js live-server (requires npm)
npx live-server --root=wwwroot --port=8000
```

Then open your browser to: **http://localhost:8000**

### Windows (WPF Application)

Build and run the .NET WPF application:

```bash
# Build the project
dotnet build

# Run the application
dotnet run

# Or build and run in one command
dotnet run --project ScadaTankSimulation.csproj
```

## Project Structure

```
scada/
├── wwwroot/
│   ├── index.html              # Main web application interface
│   ├── css/
│   │   └── styles.css          # Dark industrial theme styles
│   └── js/
│       ├── app.js              # Main application controller
│       ├── simulation.js       # Tank physics engine
│       ├── pid-controller.js   # PID control algorithm
│       ├── visualization.js    # SVG tank rendering
│       ├── chart-manager.js    # Chart.js real-time graphs
│       └── communication.js    # C# ↔ JavaScript bridge
├── MainWindow.xaml             # WPF window layout
├── MainWindow.xaml.cs          # WebView2 integration & C# backend
├── App.xaml                    # Application resources & theme
├── Program.cs                  # Application entry point
├── ScadaTankSimulation.csproj  # .NET project configuration
└── scada.sln                   # Visual Studio solution file
```

## Usage

### Process Controls

1. **START** - Begin the simulation process
2. **STOP** - Stop the simulation (keeps current values)
3. **RESET** - Reset to initial state (empty tank, ambient temperature)

### Control Modes

#### Manual Mode
- Use **Inlet Valve** slider to control liquid inflow (0-100%)
- Use **Heater Power** slider to control temperature (0-100%)
- Watch the tank level and temperature respond in real-time

#### PID Auto Mode
- System automatically controls valve and heater
- Adjust **Level Setpoint** (0-100 cm) - desired tank level
- Adjust **Temp Setpoint** (30-90°C) - desired temperature
- Tune PID parameters (Kp, Ki, Kd) for optimal performance

### PID Parameter Tuning

**Level PID:**
- **Kp** (Proportional): Higher = faster response, may cause oscillation
- **Ki** (Integral): Eliminates steady-state error
- **Kd** (Derivative): Reduces overshoot and dampens oscillation

**Temperature PID:**
- Similar tuning principles apply
- Defaults work well for most scenarios

### Alarm Conditions

| Alarm | Threshold | Reset Point |
|-------|-----------|-------------|
| High Level | > 90 cm | 85 cm |
| Low Level | < 10 cm | 15 cm |
| High Temp | > 80°C | 75°C |
| Low Temp | < 40°C | 45°C |

## Physics Model

### Tank Level Dynamics
```
Outflow = Coefficient × Area × √(2gh)
d(Level)/dt = (Inflow - Outflow) / Tank_Area
```

### Temperature Dynamics
```
Heat_Loss = Coefficient × (Temp - Ambient)
d(Temp)/dt = (Heat_Input - Heat_Loss) / (Mass × Specific_Heat)
```

### PID Control
```
Output = Kp·e(t) + Ki·∫e(t)dt + Kd·de(t)/dt
```

Where:
- e(t) = Setpoint - Process_Variable
- Output controls: Inlet Valve (level), Heater (temperature)

## Technical Specifications

### Tank Specifications
- Max Level: 100 cm (1 meter)
- Tank Diameter: 200 cm
- Max Inflow Rate: 30 cm³/s
- Max Heater Power: 2000 Watts
- Working Fluid: Water (density = 1.0 g/cm³)

### Technology Stack
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Visualization:** SVG (tank), Chart.js (graphs)
- **Backend:** C# / .NET 8.0 / WPF
- **Communication:** WebView2 postMessage API
- **Charts:** Chart.js 4.4.0

## Browser Compatibility

- ✅ Chrome/Edge (Chromium)
- ✅ Firefox
- ✅ Safari
- ✅ Any modern browser with ES6+ support

## Development

### Running on Linux (Current)
- No build tools required
- Edit files and refresh browser
- Live reload with `npx live-server`

### Building for Windows
Requires:
- .NET 8.0 SDK
- Windows 10+ (for WebView2)
- Visual Studio 2022 or VS Code with C# extension

## License

This project is for educational and demonstration purposes.

## Author

**Dev-arch00** - GitHub: [@Dev-arch00](https://github.com/Dev-arch00)

---

**Status:** ✅ Fully functional and ready to use!

**Note:** This is a simulation for educational purposes. Not intended for industrial process control.
