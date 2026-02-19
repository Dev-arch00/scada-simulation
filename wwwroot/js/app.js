/**
 * Main Application Controller
 * Coordinates all modules and manages the simulation loop
 */

class ScadaApplication {
    constructor() {
        // PID controllers
        this.levelPID = new LevelPIDController();
        this.tempPID = new TemperaturePIDController();

        // Simulation state
        this.isRunning = false;
        this.usePID = false;

        // Timing
        this.lastTime = 0;
        this.accumulatedTime = 0;
        this.updateInterval = PHYSICS.UPDATE_INTERVAL; // 100ms

        // Chart update timing
        this.chartUpdateCounter = 0;
        this.chartUpdateInterval = 10; // Update charts every 10 physics updates (1 second)

        // Animation frame ID
        this.animationFrameId = null;

        // Initialize
        this.init();
    }

    /**
     * Initialize the application
     */
    init() {
        console.log('SCADA Application initializing...');

        // Initialize charts
        chartManager.init();

        // Setup simulation callbacks
        simulation.onStateChange = this.handleStateChange.bind(this);
        simulation.onAlarm = this.handleAlarm.bind(this);
        simulation.onUpdate = this.handleUpdate.bind(this);

        // Setup UI event listeners
        this.setupEventListeners();

        // Initial UI update
        this.updateUI(simulation.getState());

        console.log('SCADA Application initialized');
    }

    /**
     * Setup UI event listeners
     */
    setupEventListeners() {
        // Process control buttons
        document.getElementById('btn-start').addEventListener('click', () => this.startProcess());
        document.getElementById('btn-stop').addEventListener('click', () => this.stopProcess());
        document.getElementById('btn-reset').addEventListener('click', () => this.resetProcess());

        // Control mode selector
        document.querySelectorAll('input[name="control-mode"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.setControlMode(e.target.value === 'pid');
            });
        });

        // Setpoint controls
        const levelSetpoint = document.getElementById('level-setpoint');
        levelSetpoint.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('level-setpoint-value').textContent = value;
            simulation.setLevelSetpoint(value);
            this.levelPID.setSetpoint(value);
            chartManager.updateSetpoints(value, simulation.tempSetpoint);
        });

        const tempSetpoint = document.getElementById('temp-setpoint');
        tempSetpoint.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('temp-setpoint-value').textContent = value;
            simulation.setTempSetpoint(value);
            this.tempPID.setSetpoint(value);
            chartManager.updateSetpoints(simulation.levelSetpoint, value);
        });

        // Manual controls
        const inletValve = document.getElementById('inlet-valve-control');
        inletValve.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('inlet-valve-value').textContent = value;
            if (!this.usePID) {
                simulation.setInletValve(value);
            }
        });

        const heater = document.getElementById('heater-control');
        heater.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            document.getElementById('heater-value').textContent = value;
            if (!this.usePID) {
                simulation.setHeaterPower(value);
            }
        });

        // PID parameter controls
        this.setupPIDControls();
    }

    /**
     * Setup PID parameter controls
     */
    setupPIDControls() {
        // Level PID
        ['level-kp', 'level-ki', 'level-kd'].forEach(id => {
            const input = document.getElementById(id);
            input.addEventListener('change', () => this.updateLevelPIDGains());
        });

        // Temperature PID
        ['temp-kp', 'temp-ki', 'temp-kd'].forEach(id => {
            const input = document.getElementById(id);
            input.addEventListener('change', () => this.updateTempPIDGains());
        });
    }

    /**
     * Update level PID gains from UI
     */
    updateLevelPIDGains() {
        const kp = parseFloat(document.getElementById('level-kp').value);
        const ki = parseFloat(document.getElementById('level-ki').value);
        const kd = parseFloat(document.getElementById('level-kd').value);

        this.levelPID.setGains(kp, ki, kd);
        console.log('Level PID gains updated:', { kp, ki, kd });
    }

    /**
     * Update temperature PID gains from UI
     */
    updateTempPIDGains() {
        const kp = parseFloat(document.getElementById('temp-kp').value);
        const ki = parseFloat(document.getElementById('temp-ki').value);
        const kd = parseFloat(document.getElementById('temp-kd').value);

        this.tempPID.setGains(kp, ki, kd);
        console.log('Temperature PID gains updated:', { kp, ki, kd });
    }

    /**
     * Start the process
     */
    startProcess() {
        if (simulation.state === ProcessState.STOPPED) {
            simulation.start();
            this.isRunning = true;

            // Enable/disable buttons
            document.getElementById('btn-start').disabled = true;
            document.getElementById('btn-stop').disabled = false;

            // Start simulation loop
            this.lastTime = performance.now();
            this.startSimulationLoop();

            // Notify C#
            commBridge.sendStateChange(simulation.state, ProcessState.STOPPED);
        }
    }

    /**
     * Stop the process
     */
    stopProcess() {
        if (simulation.state !== ProcessState.STOPPED) {
            simulation.stop();
            this.isRunning = false;

            // Enable/disable buttons
            document.getElementById('btn-start').disabled = false;
            document.getElementById('btn-stop').disabled = true;

            // Stop simulation loop
            this.stopSimulationLoop();

            // Notify C#
            commBridge.sendStateChange(simulation.state, simulation.previousState);
        }
    }

    /**
     * Reset the process
     */
    resetProcess() {
        simulation.reset();
        this.isRunning = false;

        // Reset PID controllers
        this.levelPID.reset();
        this.tempPID.reset();

        // Reset charts
        chartManager.reset();
        tankViz.reset();

        // Reset UI controls
        document.getElementById('btn-start').disabled = false;
        document.getElementById('btn-stop').disabled = true;

        // Update UI
        this.updateUI(simulation.getState());

        // Stop simulation loop
        this.stopSimulationLoop();

        // Notify C#
        commBridge.sendStateChange(ProcessState.STOPPED, simulation.state);
    }

    /**
     * Set control mode
     * @param {boolean} usePID - True for PID control, false for manual
     */
    setControlMode(usePID) {
        this.usePID = usePID;
        simulation.setControlMode(usePID);

        // Update UI
        const manualControls = document.getElementById('manual-controls');

        if (usePID) {
            // Disable manual controls
            manualControls.style.opacity = '0.5';
            manualControls.style.pointerEvents = 'none';

            // Reset PID controllers
            this.levelPID.reset();
            this.tempPID.reset();
        } else {
            // Enable manual controls
            manualControls.style.opacity = '1';
            manualControls.style.pointerEvents = 'auto';

            // Set controls to current positions
            document.getElementById('inlet-valve-control').value = simulation.inletValvePosition;
            document.getElementById('heater-control').value = simulation.heaterPower;
        }

        // Notify C#
        commBridge.sendMessage({
            type: 'modeChange',
            usePID: usePID,
            mode: usePID ? 'PID' : 'Manual'
        });

        console.log('Control mode changed to:', usePID ? 'PID' : 'Manual');
    }

    /**
     * Start the simulation loop
     */
    startSimulationLoop() {
        const loop = (currentTime) => {
            if (!this.isRunning) return;

            // Calculate delta time
            const deltaTime = currentTime - this.lastTime;
            this.lastTime = currentTime;

            // Accumulate time
            this.accumulatedTime += deltaTime;

            // Update physics at fixed interval
            while (this.accumulatedTime >= this.updateInterval) {
                const dt = this.updateInterval / 1000; // Convert to seconds

                // Run PID control if enabled
                if (this.usePID) {
                    this.runPIDControl(dt);
                }

                // Update simulation
                simulation.update(dt);

                this.accumulatedTime -= this.updateInterval;

                // Update charts periodically
                this.chartUpdateCounter++;
                if (this.chartUpdateCounter >= this.chartUpdateInterval) {
                    chartManager.update(simulation.getState());
                    this.chartUpdateCounter = 0;
                }
            }

            // Animate visualization
            tankViz.animate();

            // Request next frame
            this.animationFrameId = requestAnimationFrame(loop);
        };

        this.animationFrameId = requestAnimationFrame(loop);
    }

    /**
     * Stop the simulation loop
     */
    stopSimulationLoop() {
        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    /**
     * Run PID control calculations
     * @param {number} dt - Time step in seconds
     */
    runPIDControl(dt) {
        // Level control
        const levelOutput = this.levelPID.calculate(simulation.level, dt);
        simulation.setInletValve(levelOutput);

        // Update inlet valve display
        document.getElementById('inlet-valve-control').value = levelOutput;
        document.getElementById('inlet-valve-value').textContent = Math.round(levelOutput);

        // Temperature control
        const tempOutput = this.tempPID.calculate(simulation.temperature, dt);
        simulation.setHeaterPower(tempOutput);

        // Update heater display
        document.getElementById('heater-control').value = tempOutput;
        document.getElementById('heater-value').textContent = Math.round(tempOutput);
    }

    /**
     * Handle state change from simulation
     * @param {number} newState - New process state
     * @param {number} oldState - Previous process state
     */
    handleStateChange(newState, oldState) {
        console.log('State changed:', oldState, '->', newState);

        // Update status indicator
        updateStatusIndicator(newState);

        // Update button states
        if (newState === ProcessState.ALARM) {
            document.getElementById('btn-start').disabled = true;
            document.getElementById('btn-stop').disabled = true;

            // Show alarm acknowledgment (optional)
            setTimeout(() => {
                if (simulation.state === ProcessState.ALARM) {
                    const acknowledge = confirm('Alarm condition detected! Click OK to acknowledge.');
                    if (acknowledge) {
                        simulation.acknowledgeAlarm();
                    }
                }
            }, 500);
        } else if (newState === ProcessState.RUNNING) {
            document.getElementById('btn-start').disabled = true;
            document.getElementById('btn-stop').disabled = false;
        } else if (newState === ProcessState.STOPPED) {
            document.getElementById('btn-start').disabled = false;
            document.getElementById('btn-stop').disabled = true;
        }

        // Notify C#
        commBridge.sendStateChange(newState, oldState);
    }

    /**
     * Handle alarm from simulation
     * @param {string} alarmType - Type of alarm
     * @param {string} message - Alarm message
     */
    handleAlarm(alarmType, message) {
        console.log('Alarm triggered:', alarmType, message);

        // Update alarm panel
        updateAlarmPanel(simulation.activeAlarms);

        // Notify C#
        commBridge.sendAlarm(alarmType, message);
    }

    /**
     * Handle update from simulation
     * @param {Object} state - Current simulation state
     */
    handleUpdate(state) {
        // Update visualization
        tankViz.update(state);

        // Update status panel
        updateStatusPanel(state);

        // Notify C# (throttled - already handled by chart update interval)
        if (this.chartUpdateCounter === 0) {
            commBridge.sendStatusUpdate(state);
        }
    }

    /**
     * Update UI elements
     * @param {Object} state - Current simulation state
     */
    updateUI(state) {
        tankViz.update(state);
        updateStatusPanel(state);
        updateAlarmPanel(state.activeAlarms);
        updateStatusIndicator(state.state);

        // Update setpoint displays
        document.getElementById('level-setpoint').value = state.levelSetpoint;
        document.getElementById('level-setpoint-value').textContent = state.levelSetpoint;
        document.getElementById('temp-setpoint').value = state.tempSetpoint;
        document.getElementById('temp-setpoint-value').textContent = state.tempSetpoint;

        // Update manual controls
        document.getElementById('inlet-valve-control').value = state.inletValve;
        document.getElementById('inlet-valve-value').textContent = Math.round(state.inletValve);
        document.getElementById('heater-control').value = state.heaterPower;
        document.getElementById('heater-value').textContent = Math.round(state.heaterPower);
    }
}

// Create global application instance when DOM is ready
let app;

document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing SCADA application...');
    app = new ScadaApplication();
});

// Handle window resize
window.addEventListener('resize', () => {
    // Charts will auto-resize due to responsive: true
    console.log('Window resized');
});

// Export for C# bridge
if (typeof window !== 'undefined') {
    window.app = app; // Will be set after DOMContentLoaded
}
