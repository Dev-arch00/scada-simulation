/**
 * PID Controller Implementation
 * Implements a standard PID control algorithm with anti-windup
 *
 * Formula: output = Kp·e(t) + Ki·∫e(t)dt + Kd·de(t)/dt
 */

class PIDController {
    /**
     * Create a new PID controller
     * @param {number} kp - Proportional gain
     * @param {number} ki - Integral gain
     * @param {number} kd - Derivative gain
     * @param {number} setpoint - Desired setpoint value
     * @param {Object} options - Optional configuration
     */
    constructor(kp, ki, kd, setpoint, options = {}) {
        this.kp = kp;
        this.ki = ki;
        this.kd = kd;
        this.setpoint = setpoint;

        // Configuration options
        this.outputMin = options.outputMin ?? 0;
        this.outputMax = options.outputMax ?? 100;
        this.integralMin = options.integralMin ?? -50;
        this.integralMax = options.integralMax ?? 50;
        this.derivativeFilter = options.derivativeFilter ?? 0.1; // Low-pass filter for derivative

        // State variables
        this.integral = 0;
        this.lastError = 0;
        this.lastProcessVariable = 0;
        this.lastOutput = 0;

        // Performance tracking
        this.totalError = 0;
        this.updateCount = 0;
    }

    /**
     * Calculate PID output
     * @param {number} processVariable - Current measured value
     * @param {number} dt - Time step in seconds
     * @returns {number} Control output (clamped to outputMin-outputMax)
     */
    calculate(processVariable, dt) {
        // Calculate error
        const error = this.setpoint - processVariable;

        // Proportional term
        const P = this.kp * error;

        // Integral term with anti-windup
        this.integral += error * dt;
        this.integral = Math.max(this.integralMin, Math.min(this.integralMax, this.integral));
        const I = this.ki * this.integral;

        // Derivative term on process variable (avoids derivative kick on setpoint changes)
        const dPV = (processVariable - this.lastProcessVariable) / dt;
        const D = this.kd * dPV;

        // Store for next iteration
        this.lastError = error;
        this.lastProcessVariable = processVariable;

        // Calculate raw output
        let output = P + I - D;

        // Clamp output to limits
        output = Math.max(this.outputMin, Math.min(this.outputMax, output));

        // Back-calculate integral (anti-windup)
        if (output >= this.outputMax && I > 0) {
            this.integral -= (output - this.outputMax) / this.ki;
        } else if (output <= this.outputMin && I < 0) {
            this.integral -= (output - this.outputMin) / this.ki;
        }

        // Performance tracking
        this.totalError += Math.abs(error);
        this.updateCount++;

        this.lastOutput = output;
        return output;
    }

    /**
     * Update setpoint
     * @param {number} newSetpoint - New setpoint value
     */
    setSetpoint(newSetpoint) {
        this.setpoint = newSetpoint;
    }

    /**
     * Update PID gains
     * @param {number} kp - New proportional gain
     * @param {number} ki - New integral gain
     * @param {number} kd - New derivative gain
     */
    setGains(kp, ki, kd) {
        this.kp = kp;
        this.ki = ki;
        this.kd = kd;
    }

    /**
     * Reset controller state
     * Useful when switching modes or recovering from alarm
     */
    reset() {
        this.integral = 0;
        this.lastError = 0;
        this.lastProcessVariable = 0;
        this.lastOutput = 0;
        this.totalError = 0;
        this.updateCount = 0;
    }

    /**
     * Get average absolute error since last reset
     * @returns {number} Average error
     */
    getAverageError() {
        if (this.updateCount === 0) return 0;
        return this.totalError / this.updateCount;
    }

    /**
     * Check if the controller has settled (error is small and stable)
     * @param {number} threshold - Error threshold
     * @param {number} samples - Number of samples to check
     * @returns {boolean} True if settled
     */
    isSettled(threshold = 1.0, samples = 10) {
        if (this.updateCount < samples) return false;
        return this.getAverageError() < threshold;
    }
}

/**
 * Level PID Controller
 * Specialized for tank level control with valve position output
 */
class LevelPIDController extends PIDController {
    constructor() {
        // Default gains tuned for tank level control
        super(2.0, 0.1, 0.5, 50, {
            outputMin: 0,      // 0% valve (closed)
            outputMax: 100,    // 100% valve (fully open)
            integralMin: -20,  // Prevent excessive integral windup
            integralMax: 20
        });
    }
}

/**
 * Temperature PID Controller
 * Specialized for temperature control with heater power output
 */
class TemperaturePIDController extends PIDController {
    constructor() {
        // Default gains for temperature control
        super(1.5, 0.05, 0.3, 60, {
            outputMin: 0,      // 0% heater (off)
            outputMax: 100,    // 100% heater (full power)
            integralMin: -10,
            integralMax: 10
        });
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PIDController,
        LevelPIDController,
        TemperaturePIDController
    };
}
