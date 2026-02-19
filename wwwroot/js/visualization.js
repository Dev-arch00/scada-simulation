/**
 * Tank Visualization Module
 * Handles SVG rendering and animation of the tank, liquid, gauges, and indicators
 */

class TankVisualization {
    constructor() {
        // SVG elements
        this.liquidFill = document.getElementById('liquid-fill');
        this.liquidSurface = document.getElementById('liquid-surface');
        this.levelValue = document.getElementById('level-value');
        this.tempValue = document.getElementById('temp-value');
        this.inletValveText = document.getElementById('inlet-valve-text');
        this.outletValveText = document.getElementById('outlet-valve-text');
        this.heaterElement = document.getElementById('heater-element');
        this.heaterLabel = document.getElementById('heater-label');

        // Tank dimensions (from SVG)
        this.tankTop = 80;
        this.tankBottom = 480;
        this.tankHeight = this.tankBottom - this.tankTop; // 400px
        this.maxLevel = 100; // cm

        // Animation state
        this.waveOffset = 0;
        this.bubbleParticles = [];
    }

    /**
     * Update tank visualization based on current state
     * @param {Object} state - Current simulation state
     */
    update(state) {
        this.updateLiquidLevel(state.level);
        this.updateTemperature(state.temperature);
        this.updateValveIndicators(state.inletValve);
        this.updateHeater(state.heaterPower, state.state);
    }

    /**
     * Update liquid level visualization
     * @param {number} level - Current level in cm (0-100)
     */
    updateLiquidLevel(level) {
        // Calculate pixel position
        const levelRatio = level / this.maxLevel;
        const liquidHeight = levelRatio * this.tankHeight;
        const liquidY = this.tankBottom - liquidHeight;

        // Update liquid fill rectangle
        this.liquidFill.setAttribute('y', liquidY);
        this.liquidFill.setAttribute('height', liquidHeight);

        // Update liquid surface line
        this.liquidSurface.setAttribute('y1', liquidY);
        this.liquidSurface.setAttribute('y2', liquidY);

        // Add wave animation to surface
        this.waveOffset += 0.05;
        const waveAmplitude = 2;
        const waveY1 = liquidY + Math.sin(this.waveOffset) * waveAmplitude;
        const waveY2 = liquidY + Math.sin(this.waveOffset + Math.PI) * waveAmplitude;
        this.liquidSurface.setAttribute('y1', waveY1);
        this.liquidSurface.setAttribute('y2', waveY2);

        // Update digital display
        this.levelValue.textContent = level.toFixed(1);

        // Change color based on level
        const hue = this.getLevelColor(level);
        this.levelValue.setAttribute('fill', hue);
    }

    /**
     * Update temperature display and heater
     * @param {number} temperature - Current temperature in °C
     */
    updateTemperature(temperature) {
        // Update digital display
        this.tempValue.textContent = temperature.toFixed(1);

        // Change color based on temperature
        const color = this.getTemperatureColor(temperature);
        this.tempValue.setAttribute('fill', color);
    }

    /**
     * Update valve position indicators
     * @param {number} inletPosition - Inlet valve position (0-100)
     */
    updateValveIndicators(inletPosition) {
        // Update inlet valve text
        this.inletValveText.textContent = Math.round(inletPosition) + '%';

        // Update outlet valve (assume always open when there's liquid)
        // In a real system, this might be controlled separately
        const outletPosition = simulation.level > 0 ? 100 : 0;
        this.outletValveText.textContent = Math.round(outletPosition) + '%';

        // Change valve color based on position
        const inletColor = this.getValveColor(inletPosition);
        this.inletValveText.setAttribute('fill', inletColor);

        const outletColor = this.getValveColor(outletPosition);
        this.outletValveText.setAttribute('fill', outletColor);
    }

    /**
     * Update heater element visualization
     * @param {number} power - Heater power (0-100)
     * @param {number} state - Process state
     */
    updateHeater(power, state) {
        if (power > 0 && state !== ProcessState.STOPPED && state !== ProcessState.ALARM) {
            // Heater is ON
            this.heaterElement.setAttribute('fill', '#ff4444');
            this.heaterElement.setAttribute('stroke', '#ff6666');
            this.heaterLabel.textContent = 'HEATER ON';
            this.heaterLabel.setAttribute('fill', '#ff4444');

            // Add glow effect based on power
            const glowIntensity = power / 100;
            this.heaterElement.style.filter = `drop-shadow(0 0 ${10 * glowIntensity}px rgba(255, 68, 68, ${glowIntensity}))`;
        } else {
            // Heater is OFF
            this.heaterElement.setAttribute('fill', '#333');
            this.heaterElement.setAttribute('stroke', '#666');
            this.heaterLabel.textContent = 'HEATER OFF';
            this.heaterLabel.setAttribute('fill', '#666');
            this.heaterElement.style.filter = 'none';
        }
    }

    /**
     * Get color for level display
     * @param {number} level - Current level
     * @returns {string} Color hex code
     */
    getLevelColor(level) {
        if (level > 90) return '#ff4444'; // Red - high
        if (level < 10) return '#ffaa00'; // Orange - low
        if (level > 75) return '#ffaa00'; // Orange - warning
        if (level < 25) return '#ffaa00'; // Orange - warning
        return '#00d4ff'; // Cyan - normal
    }

    /**
     * Get color for temperature display
     * @param {number} temp - Current temperature
     * @returns {string} Color hex code
     */
    getTemperatureColor(temp) {
        if (temp > 80) return '#ff4444'; // Red - high
        if (temp < 40 && temp > 25) return '#ffaa00'; // Orange - low
        if (temp > 70) return '#ffaa00'; // Orange - warning
        if (temp < 50 && temp > 25) return '#00ff88'; // Green - good
        return '#ff4444'; // Red - heater
    }

    /**
     * Get color for valve indicator
     * @param {number} position - Valve position (0-100)
     * @returns {string} Color hex code
     */
    getValveColor(position) {
        if (position > 75) return '#00ff88'; // Green - mostly open
        if (position > 25) return '#ffaa00'; // Orange - partially open
        return '#666'; // Gray - mostly closed
    }

    /**
     * Animate liquid surface (called every frame)
     */
    animate() {
        // Add wave motion to liquid surface
        this.waveOffset += 0.05;

        // Get current liquid Y position
        const currentY = parseFloat(this.liquidSurface.getAttribute('y1'));
        const waveAmplitude = 2;

        const waveY1 = currentY + Math.sin(this.waveOffset) * waveAmplitude;
        const waveY2 = currentY + Math.sin(this.waveOffset + Math.PI) * waveAmplitude;

        this.liquidSurface.setAttribute('y1', waveY1);
        this.liquidSurface.setAttribute('y2', waveY2);
    }

    /**
     * Reset visualization to initial state
     */
    reset() {
        this.updateLiquidLevel(0);
        this.updateTemperature(25);
        this.updateValveIndicators(0);
        this.updateHeater(0, ProcessState.STOPPED);
    }
}

// Update status indicator in header
function updateStatusIndicator(state) {
    const indicator = document.getElementById('state-indicator');
    const statusText = indicator.querySelector('.status-text');

    // Remove all state classes
    indicator.classList.remove('running', 'alarm');

    // Update text and add appropriate class
    switch (state) {
        case ProcessState.STOPPED:
            statusText.textContent = 'STOPPED';
            break;
        case ProcessState.STARTING:
            statusText.textContent = 'STARTING...';
            break;
        case ProcessState.RUNNING:
            statusText.textContent = 'RUNNING';
            indicator.classList.add('running');
            break;
        case ProcessState.ALARM:
            statusText.textContent = 'ALARM';
            indicator.classList.add('alarm');
            break;
    }
}

// Update alarm panel
function updateAlarmPanel(alarms) {
    // Clear all active alarms
    document.querySelectorAll('.alarm-item').forEach(item => {
        item.classList.remove('active');
    });

    // Activate current alarms
    alarms.forEach(alarmType => {
        const alarmElement = document.getElementById(`alarm-${alarmType.toLowerCase()}`);
        if (alarmElement) {
            alarmElement.classList.add('active');
        }
    });
}

// Update status panel
function updateStatusPanel(state) {
    document.getElementById('status-state').textContent = getStateName(state.state);
    document.getElementById('status-level').textContent = state.level.toFixed(1) + ' cm';
    document.getElementById('status-temp').textContent = state.temperature.toFixed(1) + ' °C';
    document.getElementById('status-inflow').textContent = state.inflow.toFixed(1) + ' cm³/s';
    document.getElementById('status-outflow').textContent = state.outflow.toFixed(1) + ' cm³/s';
}

function getStateName(state) {
    switch (state) {
        case ProcessState.STOPPED: return 'STOPPED';
        case ProcessState.STARTING: return 'STARTING';
        case ProcessState.RUNNING: return 'RUNNING';
        case ProcessState.ALARM: return 'ALARM';
        default: return 'UNKNOWN';
    }
}

// Create global visualization instance
const tankViz = new TankVisualization();
