/**
 * Tank Physics Simulation Engine
 * Simulates tank level dynamics, temperature control, and alarm conditions
 */

// Process States
const ProcessState = {
    STOPPED: 0,
    STARTING: 1,
    RUNNING: 2,
    ALARM: 3
};

// Alarm Types
const AlarmType = {
    HIGH_LEVEL: 'HIGH_LEVEL',
    LOW_LEVEL: 'LOW_LEVEL',
    HIGH_TEMP: 'HIGH_TEMP',
    LOW_TEMP: 'LOW_TEMP'
};

// Physics Constants
const PHYSICS = {
    TANK_MAX_LEVEL: 100,        // cm (100% = 1 meter)
    TANK_DIAMETER: 200,         // cm
    TANK_AREA: Math.PI * Math.pow(200 / 2, 2), // cm²
    INFLOW_RATE: 30,            // cm³/s (pump capacity)
    OUTFLOW_COEFFICIENT: 0.8,   // Outflow coefficient
    GRAVITY: 981,               // cm/s²
    AMBIENT_TEMP: 25,           // °C
    MAX_HEATER_POWER: 2000,     // Watts
    HEAT_TRANSFER_COEFF: 0.5,   // Heat loss coefficient
    SPECIFIC_HEAT: 4.186,       // J/g·K (water)
    DENSITY: 1.0,               // g/cm³ (water)
    UPDATE_INTERVAL: 100        // ms (10 Hz)
};

// Alarm Thresholds
const ALARMS = {
    HIGH_LEVEL: { threshold: 90, hysteresis: 85, message: 'High Level Alarm' },
    LOW_LEVEL: { threshold: 10, hysteresis: 15, message: 'Low Level Alarm' },
    HIGH_TEMP: { threshold: 80, hysteresis: 75, message: 'High Temperature Alarm' },
    LOW_TEMP: { threshold: 40, hysteresis: 45, message: 'Low Temperature Alarm' }
};

class TankSimulation {
    constructor() {
        // Process state
        this.state = ProcessState.STOPPED;
        this.previousState = ProcessState.STOPPED;

        // Tank variables
        this.level = 0;              // cm
        this.temperature = 25;       // °C
        this.inflow = 0;             // cm³/s
        this.outflow = 0;            // cm³/s

        // Control variables
        this.inletValvePosition = 0; // %
        this.heaterPower = 0;        // %
        this.outletValveOpen = true; // Boolean

        // Setpoints
        this.levelSetpoint = 50;     // cm
        this.tempSetpoint = 60;      // °C

        // Control mode
        this.usePID = false;

        // Alarms
        this.activeAlarms = new Set();

        // Simulation timing
        this.lastUpdateTime = 0;
        this.simulationTime = 0;

        // Callbacks
        this.onStateChange = null;
        this.onAlarm = null;
        this.onUpdate = null;
    }

    /**
     * Start the simulation
     */
    start() {
        if (this.state === ProcessState.STOPPED) {
            this.state = ProcessState.STARTING;
            this.previousState = ProcessState.STOPPED;

            // Start simulation delay
            setTimeout(() => {
                if (this.state === ProcessState.STARTING) {
                    this.state = ProcessState.RUNNING;
                    this.notifyStateChange();
                }
            }, 2000); // 2 second startup sequence

            this.notifyStateChange();
        }
    }

    /**
     * Stop the simulation
     */
    stop() {
        if (this.state !== ProcessState.STOPPED) {
            this.state = ProcessState.STOPPED;
            this.inletValvePosition = 0;
            this.heaterPower = 0;
            this.inflow = 0;

            // Clear alarms but keep values
            this.activeAlarms.clear();

            this.notifyStateChange();
        }
    }

    /**
     * Reset the simulation to initial state
     */
    reset() {
        this.stop();
        this.level = 0;
        this.temperature = PHYSICS.AMBIENT_TEMP;
        this.outflow = 0;
        this.activeAlarms.clear();
        this.simulationTime = 0;

        this.notifyStateChange();
        this.notifyUpdate();
    }

    /**
     * Clear alarm and return to running state
     */
    acknowledgeAlarm() {
        if (this.state === ProcessState.ALARM) {
            this.activeAlarms.clear();

            // Check if conditions are safe to restart
            const safeToRestart = this.checkSafeConditions();

            if (safeToRestart) {
                this.state = ProcessState.RUNNING;
                this.notifyStateChange();
            }
        }
    }

    /**
     * Check if current conditions are safe
     */
    checkSafeConditions() {
        const highLevelAlarm = ALARMS.HIGH_LEVEL;
        const lowLevelAlarm = ALARMS.LOW_LEVEL;
        const highTempAlarm = ALARMS.HIGH_TEMP;
        const lowTempAlarm = ALARMS.LOW_TEMP;

        // Check hysteresis conditions
        if (this.level > highLevelAlarm.threshold) return false;
        if (this.level < lowLevelAlarm.threshold) return false;
        if (this.temperature > highTempAlarm.threshold) return false;
        if (this.temperature < lowTempAlarm.threshold) return false;

        return true;
    }

    /**
     * Main physics update - called every frame
     * @param {number} dt - Time step in seconds
     */
    update(dt) {
        if (this.state === ProcessState.STOPPED) {
            // Only cooling when stopped
            this.updateTemperature(dt);
            this.outflow = 0;
            return;
        }

        if (this.state === ProcessState.ALARM) {
            // In alarm state, stop inflow but continue outflow
            this.inflow = 0;
            this.inletValvePosition = 0;
            this.heaterPower = 0;
        }

        // Update physics
        this.updateLevel(dt);
        this.updateTemperature(dt);
        this.checkAlarms();

        // Update simulation time
        this.simulationTime += dt;

        // Notify listeners
        this.notifyUpdate();
    }

    /**
     * Update tank level based on inflow and outflow
     * @param {number} dt - Time step in seconds
     */
    updateLevel(dt) {
        // Calculate inflow
        if (this.state === ProcessState.RUNNING || this.state === ProcessState.STARTING) {
            this.inflow = (this.inletValvePosition / 100) * PHYSICS.INFLOW_RATE;
        } else {
            this.inflow = 0;
        }

        // Calculate outflow (Torricelli's law: v = sqrt(2gh))
        if (this.level > 0 && this.outletValveOpen) {
            const velocity = Math.sqrt(2 * PHYSICS.GRAVITY * this.level); // cm/s
            const outletArea = 5; // cm² (assume 5 cm² outlet)
            this.outflow = PHYSICS.OUTFLOW_COEFFICIENT * outletArea * velocity;
        } else {
            this.outflow = 0;
        }

        // Net flow
        const netFlow = this.inflow - this.outflow;

        // Level change: dL = (Q_net / A) * dt
        const dLevel = (netFlow / PHYSICS.TANK_AREA) * dt;
        this.level = Math.max(0, Math.min(PHYSICS.TANK_MAX_LEVEL, this.level + dLevel));
    }

    /**
     * Update temperature based on heating and cooling
     * @param {number} dt - Time step in seconds
     */
    updateTemperature(dt) {
        // Calculate mass of liquid in tank (kg)
        const volume = this.level * PHYSICS.TANK_AREA; // cm³
        const mass = volume * PHYSICS.DENSITY / 1000; // kg

        if (mass <= 0.1) {
            // No liquid = ambient temperature
            this.temperature = PHYSICS.AMBIENT_TEMP;
            return;
        }

        // Heat input from heater
        const heatInput = (this.heaterPower / 100) * PHYSICS.MAX_HEATER_POWER * dt; // Joules

        // Heat loss to environment (Newton's law of cooling)
        const tempDiff = this.temperature - PHYSICS.AMBIENT_TEMP;
        const heatLoss = PHYSICS.HEAT_TRANSFER_COEFF * tempDiff * dt; // Simplified

        // Net heat change
        const netHeat = heatInput - heatLoss;

        // Temperature change: dT = Q / (m * c)
        const dTemp = netHeat / (mass * PHYSICS.SPECIFIC_HEAT);
        this.temperature += dTemp;

        // Clamp to reasonable bounds
        this.temperature = Math.max(PHYSICS.AMBIENT_TEMP, Math.min(100, this.temperature));
    }

    /**
     * Check alarm conditions
     */
    checkAlarms() {
        const wasInAlarm = this.activeAlarms.size > 0;

        // Check high level
        const hl = ALARMS.HIGH_LEVEL;
        if (this.level > hl.threshold && !this.activeAlarms.has(AlarmType.HIGH_LEVEL)) {
            this.triggerAlarm(AlarmType.HIGH_LEVEL, hl.message);
        } else if (this.level < hl.hysteresis && this.activeAlarms.has(AlarmType.HIGH_LEVEL)) {
            this.clearAlarm(AlarmType.HIGH_LEVEL);
        }

        // Check low level
        const ll = ALARMS.LOW_LEVEL;
        if (this.level < ll.threshold && !this.activeAlarms.has(AlarmType.LOW_LEVEL)) {
            this.triggerAlarm(AlarmType.LOW_LEVEL, ll.message);
        } else if (this.level > ll.hysteresis && this.activeAlarms.has(AlarmType.LOW_LEVEL)) {
            this.clearAlarm(AlarmType.LOW_LEVEL);
        }

        // Check high temperature
        const ht = ALARMS.HIGH_TEMP;
        if (this.temperature > ht.threshold && !this.activeAlarms.has(AlarmType.HIGH_TEMP)) {
            this.triggerAlarm(AlarmType.HIGH_TEMP, ht.message);
        } else if (this.temperature < ht.hysteresis && this.activeAlarms.has(AlarmType.HIGH_TEMP)) {
            this.clearAlarm(AlarmType.HIGH_TEMP);
        }

        // Check low temperature (only when running)
        const lt = ALARMS.LOW_TEMP;
        if ((this.state === ProcessState.RUNNING || this.state === ProcessState.STARTING) &&
            this.temperature < lt.threshold && !this.activeAlarms.has(AlarmType.LOW_TEMP)) {
            this.triggerAlarm(AlarmType.LOW_TEMP, lt.message);
        } else if (this.temperature > lt.hysteresis && this.activeAlarms.has(AlarmType.LOW_TEMP)) {
            this.clearAlarm(AlarmType.LOW_TEMP);
        }

        // Update process state if alarms changed
        const nowInAlarm = this.activeAlarms.size > 0;
        if (!wasInAlarm && nowInAlarm && (this.state === ProcessState.RUNNING || this.state === ProcessState.STARTING)) {
            this.previousState = this.state;
            this.state = ProcessState.ALARM;
            this.notifyStateChange();
        }
    }

    /**
     * Trigger an alarm
     */
    triggerAlarm(type, message) {
        this.activeAlarms.add(type);
        this.notifyAlarm(type, message);
    }

    /**
     * Clear an alarm
     */
    clearAlarm(type) {
        this.activeAlarms.delete(type);
    }

    /**
     * Set inlet valve position (manual control)
     */
    setInletValve(position) {
        this.inletValvePosition = Math.max(0, Math.min(100, position));
    }

    /**
     * Set heater power (manual control)
     */
    setHeaterPower(power) {
        this.heaterPower = Math.max(0, Math.min(100, power));
    }

    /**
     * Set level setpoint
     */
    setLevelSetpoint(setpoint) {
        this.levelSetpoint = Math.max(0, Math.min(100, setpoint));
    }

    /**
     * Set temperature setpoint
     */
    setTempSetpoint(setpoint) {
        this.tempSetpoint = Math.max(30, Math.min(90, setpoint));
    }

    /**
     * Set control mode (manual/PID)
     */
    setControlMode(usePID) {
        this.usePID = usePID;
    }

    /**
     * Get current state as object
     */
    getState() {
        return {
            state: this.state,
            level: this.level,
            temperature: this.temperature,
            inflow: this.inflow,
            outflow: this.outflow,
            inletValve: this.inletValvePosition,
            heaterPower: this.heaterPower,
            levelSetpoint: this.levelSetpoint,
            tempSetpoint: this.tempSetpoint,
            activeAlarms: Array.from(this.activeAlarms)
        };
    }

    /**
     * Notify state change listeners
     */
    notifyStateChange() {
        if (this.onStateChange) {
            this.onStateChange(this.state, this.previousState);
        }
    }

    /**
     * Notify alarm listeners
     */
    notifyAlarm(type, message) {
        if (this.onAlarm) {
            this.onAlarm(type, message, true);
        }
    }

    /**
     * Notify update listeners
     */
    notifyUpdate() {
        if (this.onUpdate) {
            this.onUpdate(this.getState());
        }
    }
}

// Create global simulation instance
const simulation = new TankSimulation();
