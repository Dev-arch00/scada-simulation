/**
 * Communication Module
 * Handles bidirectional communication between JavaScript and C# (via WebView2)
 * Gracefully degrades when running in a regular browser
 */

class CommunicationBridge {
    constructor() {
        // Detect if running in WebView2
        this.isWebView2 = this.detectWebView2();

        // Message queue for when WebView2 is not ready
        this.messageQueue = [];

        // Setup message listener if in WebView2
        if (this.isWebView2) {
            this.setupWebView2Listener();
        }

        console.log('CommunicationBridge initialized. WebView2:', this.isWebView2);
    }

    /**
     * Detect if running in WebView2 context
     * @returns {boolean} True if in WebView2
     */
    detectWebView2() {
        return typeof window.chrome !== 'undefined' &&
               typeof window.chrome.webview !== 'undefined';
    }

    /**
     * Setup message listener for WebView2
     */
    setupWebView2Listener() {
        try {
            window.chrome.webview.addEventListener('message', (event) => {
                this.handleMessageFromCSharp(event.data);
            });
            console.log('WebView2 message listener registered');
        } catch (error) {
            console.error('Failed to setup WebView2 listener:', error);
            this.isWebView2 = false;
        }
    }

    /**
     * Send message to C#
     * @param {Object} message - Message object to send
     */
    sendMessage(message) {
        const messageString = JSON.stringify(message);

        if (this.isWebView2) {
            try {
                window.chrome.webview.postMessage(messageString);
                console.log('Message sent to C#:', message);
            } catch (error) {
                console.error('Failed to send message to C#:', error);
            }
        } else {
            // Running in browser - log to console
            console.log('WebView2 not available. Message:', message);
            this.messageQueue.push(message);
        }
    }

    /**
     * Handle message received from C#
     * @param {string} messageString - JSON message from C#
     */
    handleMessageFromCSharp(messageString) {
        try {
            const message = JSON.parse(messageString);
            console.log('Message received from C#:', message);

            // Handle different message types
            switch (message.command) {
                case 'start':
                    if (typeof startProcess === 'function') {
                        startProcess();
                    }
                    break;

                case 'stop':
                    if (typeof stopProcess === 'function') {
                        stopProcess();
                    }
                    break;

                case 'reset':
                    if (typeof resetProcess === 'function') {
                        resetProcess();
                    }
                    break;

                case 'setControlMode':
                    if (typeof setControlMode === 'function') {
                        setControlMode(message.usePid);
                    }
                    break;

                default:
                    console.warn('Unknown command from C#:', message.command);
            }
        } catch (error) {
            console.error('Failed to parse message from C#:', error);
        }
    }

    /**
     * Send status update to C#
     * @param {Object} state - Current simulation state
     */
    sendStatusUpdate(state) {
        this.sendMessage({
            type: 'statusUpdate',
            state: state.state,
            level: state.level,
            temperature: state.temperature,
            inflow: state.inflow,
            outflow: state.outflow
        });
    }

    /**
     * Send alarm notification to C#
     * @param {string} alarmType - Type of alarm
     * @param {string} message - Alarm message
     */
    sendAlarm(alarmType, message) {
        this.sendMessage({
            type: 'alarm',
            alarmType: alarmType,
            message: message,
            state: ProcessState.ALARM
        });
    }

    /**
     * Send state change notification to C#
     * @param {number} newState - New process state
     * @param {number} oldState - Previous process state
     */
    sendStateChange(newState, oldState) {
        this.sendMessage({
            type: 'stateChange',
            newState: newState,
            oldState: oldState,
            stateName: getStateName(newState)
        });
    }

    /**
     * Get queued messages (for debugging)
     * @returns {Array} Array of queued messages
     */
    getQueuedMessages() {
        return [...this.messageQueue];
    }

    /**
     * Clear message queue
     */
    clearQueue() {
        this.messageQueue = [];
    }
}

// Global functions that C# can call via ExecuteScriptAsync
// These must be attached to the window object

/**
 * Start the process
 * Called from C# via ExecuteScriptAsync("startProcess()")
 */
window.startProcess = function() {
    console.log('startProcess() called from C#');
    if (typeof app !== 'undefined' && app.startProcess) {
        app.startProcess();
    }
};

/**
 * Stop the process
 * Called from C# via ExecuteScriptAsync("stopProcess()")
 */
window.stopProcess = function() {
    console.log('stopProcess() called from C#');
    if (typeof app !== 'undefined' && app.stopProcess) {
        app.stopProcess();
    }
};

/**
 * Reset the process
 * Called from C# via ExecuteScriptAsync("resetProcess()")
 */
window.resetProcess = function() {
    console.log('resetProcess() called from C#');
    if (typeof app !== 'undefined' && app.resetProcess) {
        app.resetProcess();
    }
};

/**
 * Set control mode
 * Called from C# via ExecuteScriptAsync("setControlMode(true)")
 * @param {boolean} usePid - True for PID mode, false for manual
 */
window.setControlMode = function(usePid) {
    console.log('setControlMode() called from C# with usePid =', usePid);
    if (typeof app !== 'undefined' && app.setControlMode) {
        app.setControlMode(usePid);
    }
};

// Create global communication bridge instance
const commBridge = new CommunicationBridge();
