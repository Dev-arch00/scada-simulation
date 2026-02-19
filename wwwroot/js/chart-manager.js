/**
 * Chart Manager Module
 * Handles real-time charting using Chart.js
 */

class ChartManager {
    constructor() {
        this.levelChart = null;
        this.tempChart = null;

        // Chart configuration
        this.maxDataPoints = 60; // Keep last 60 data points (60 seconds)
        this.updateInterval = 1000; // Update every 1 second

        // Data storage
        this.labels = [];
        this.levelData = [];
        this.levelSetpointData = [];
        this.tempData = [];
        this.tempSetpointData = [];
    }

    /**
     * Initialize charts
     */
    init() {
        this.initLevelChart();
        this.initTempChart();
    }

    /**
     * Initialize level chart
     */
    initLevelChart() {
        const ctx = document.getElementById('level-chart').getContext('2d');

        this.levelChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [...this.labels],
                datasets: [
                    {
                        label: 'Level (cm)',
                        data: [...this.levelData],
                        borderColor: '#00d4ff',
                        backgroundColor: 'rgba(0, 212, 255, 0.1)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0,
                        borderWidth: 2
                    },
                    {
                        label: 'Setpoint',
                        data: [...this.levelSetpointData],
                        borderColor: '#00ff88',
                        backgroundColor: 'transparent',
                        borderDash: [5, 5],
                        fill: false,
                        tension: 0,
                        pointRadius: 0,
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 },
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: '#e0e0e0',
                            font: { size: 11 },
                            boxWidth: 12,
                            padding: 8
                        }
                    },
                    tooltip: {
                        enabled: true,
                        backgroundColor: 'rgba(26, 26, 46, 0.9)',
                        titleColor: '#00d4ff',
                        bodyColor: '#e0e0e0',
                        borderColor: '#00d4ff',
                        borderWidth: 1
                    }
                },
                scales: {
                    x: {
                        display: false,
                        grid: { display: false }
                    },
                    y: {
                        min: 0,
                        max: 100,
                        grid: {
                            color: 'rgba(15, 52, 96, 0.5)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#a0a0a0',
                            font: { size: 10 },
                            stepSize: 20
                        },
                        title: {
                            display: true,
                            text: 'Level (cm)',
                            color: '#00d4ff',
                            font: { size: 11, weight: 'bold' }
                        }
                    }
                }
            }
        });
    }

    /**
     * Initialize temperature chart
     */
    initTempChart() {
        const ctx = document.getElementById('temp-chart').getContext('2d');

        this.tempChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [...this.labels],
                datasets: [
                    {
                        label: 'Temperature (°C)',
                        data: [...this.tempData],
                        borderColor: '#ff4444',
                        backgroundColor: 'rgba(255, 68, 68, 0.1)',
                        fill: true,
                        tension: 0.4,
                        pointRadius: 0,
                        borderWidth: 2
                    },
                    {
                        label: 'Setpoint',
                        data: [...this.tempSetpointData],
                        borderColor: '#00ff88',
                        backgroundColor: 'transparent',
                        borderDash: [5, 5],
                        fill: false,
                        tension: 0,
                        pointRadius: 0,
                        borderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 0 },
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
                plugins: {
                    legend: {
                        display: true,
                        position: 'top',
                        labels: {
                            color: '#e0e0e0',
                            font: { size: 11 },
                            boxWidth: 12,
                            padding: 8
                        }
                    },
                    tooltip: {
                        enabled: true,
                        backgroundColor: 'rgba(26, 26, 46, 0.9)',
                        titleColor: '#ff4444',
                        bodyColor: '#e0e0e0',
                        borderColor: '#ff4444',
                        borderWidth: 1
                    }
                },
                scales: {
                    x: {
                        display: false,
                        grid: { display: false }
                    },
                    y: {
                        min: 20,
                        max: 100,
                        grid: {
                            color: 'rgba(15, 52, 96, 0.5)',
                            drawBorder: false
                        },
                        ticks: {
                            color: '#a0a0a0',
                            font: { size: 10 },
                            stepSize: 10
                        },
                        title: {
                            display: true,
                            text: 'Temperature (°C)',
                            color: '#ff4444',
                            font: { size: 11, weight: 'bold' }
                        }
                    }
                }
            }
        });
    }

    /**
     * Update charts with new data
     * @param {Object} state - Current simulation state
     */
    update(state) {
        const now = new Date();
        const timeLabel = now.toLocaleTimeString();

        // Add new data
        this.labels.push(timeLabel);
        this.levelData.push(state.level);
        this.levelSetpointData.push(state.levelSetpoint);
        this.tempData.push(state.temperature);
        this.tempSetpointData.push(state.tempSetpoint);

        // Remove old data if we exceed max points
        if (this.labels.length > this.maxDataPoints) {
            this.labels.shift();
            this.levelData.shift();
            this.levelSetpointData.shift();
            this.tempData.shift();
            this.tempSetpointData.shift();
        }

        // Update charts
        if (this.levelChart) {
            this.levelChart.data.labels = [...this.labels];
            this.levelChart.data.datasets[0].data = [...this.levelData];
            this.levelChart.data.datasets[1].data = [...this.levelSetpointData];
            this.levelChart.update('none'); // Update without animation
        }

        if (this.tempChart) {
            this.tempChart.data.labels = [...this.labels];
            this.tempChart.data.datasets[0].data = [...this.tempData];
            this.tempChart.data.datasets[1].data = [...this.tempSetpointData];
            this.tempChart.update('none'); // Update without animation
        }
    }

    /**
     * Reset charts
     */
    reset() {
        this.labels = [];
        this.levelData = [];
        this.levelSetpointData = [];
        this.tempData = [];
        this.tempSetpointData = [];

        if (this.levelChart) {
            this.levelChart.data.labels = [];
            this.levelChart.data.datasets[0].data = [];
            this.levelChart.data.datasets[1].data = [];
            this.levelChart.update();
        }

        if (this.tempChart) {
            this.tempChart.data.labels = [];
            this.tempChart.data.datasets[0].data = [];
            this.tempChart.data.datasets[1].data = [];
            this.tempChart.update();
        }
    }

    /**
     * Update setpoints on charts
     * @param {number} levelSetpoint - New level setpoint
     * @param {number} tempSetpoint - New temperature setpoint
     */
    updateSetpoints(levelSetpoint, tempSetpoint) {
        // Update all existing setpoint data points to show new setpoint
        this.levelSetpointData = this.levelSetpointData.map(() => levelSetpoint);
        this.tempSetpointData = this.tempSetpointData.map(() => tempSetpoint);

        if (this.levelChart) {
            this.levelChart.data.datasets[1].data = [...this.levelSetpointData];
            this.levelChart.update('none');
        }

        if (this.tempChart) {
            this.tempChart.data.datasets[1].data = [...this.tempSetpointData];
            this.tempChart.update('none');
        }
    }
}

// Create global chart manager instance
const chartManager = new ChartManager();
