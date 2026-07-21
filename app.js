// Main Simrace Telemetry Application Controller

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const chartDom = document.getElementById('chart');
    const fileInput = document.getElementById('csvFileInput');
    const demoBtn = document.getElementById('demoBtn');
    const emptyDemoBtn = document.getElementById('emptyDemoBtn');
    const loadingOverlay = document.getElementById('loadingOverlay');
    const loadingText = document.getElementById('loadingText');
    const emptyState = document.getElementById('emptyState');
    const controlBar = document.getElementById('controlBar');
    const channelPills = document.getElementById('channelPills');
    const smoothToggle = document.getElementById('smoothToggle');
    const lttbToggle = document.getElementById('lttbToggle');
    const resetZoomBtn = document.getElementById('resetZoomBtn');
    const statsBar = document.getElementById('statsBar');
    const statRows = document.getElementById('statRows');
    const statDuration = document.getElementById('statDuration');
    const statMaxSpeed = document.getElementById('statMaxSpeed');
    const statRenderMode = document.getElementById('statRenderMode');

    // Detect mobile device
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) 
        || window.innerWidth <= 768;

    // State Variables
    let myChart = null;
    let telemetryWorker = null;
    let currentData = null; // { timeData, seriesData, channels, rowCount }
    let visibleChannels = new Set();
    let isSmooth = !isMobile; // Line smoothing off by default on mobile for performance
    let isLTTB = true;

    // Preset color palette for telemetry channels
    const channelColors = {
        "Acceleration (%)": "#10b981", // Emerald
        "Acceleration": "#10b981",
        "Braking (%)": "#ef4444",    // Red
        "Braking": "#ef4444",
        "Speed (km/h)": "#06b6d4",   // Cyan
        "Speed": "#06b6d4",
        "Gear": "#f59e0b",           // Amber
        "RPM": "#8b5cf6",            // Purple
        "Steering Angle (°)": "#3b82f6" // Blue
    };

    const fallbackColors = ["#10b981", "#ef4444", "#06b6d4", "#f59e0b", "#8b5cf6", "#ec4899", "#84cc16", "#3b82f6"];

    function getChannelColor(channelName, index) {
        if (channelColors[channelName]) return channelColors[channelName];
        const clean = Object.keys(channelColors).find(k => channelName.toLowerCase().includes(k.toLowerCase()));
        if (clean) return channelColors[clean];
        return fallbackColors[index % fallbackColors.length];
    }

    // Initialize ECharts
    function initChart() {
        if (myChart) return;
        myChart = echarts.init(chartDom, 'dark', {
            renderer: 'canvas',
            devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2) // Cap pixel ratio to 2 for mobile performance
        });

        window.addEventListener('resize', () => {
            if (myChart) myChart.resize();
        });
    }

    // Initialize Web Worker
    function initWorker() {
        if (telemetryWorker) return;
        
        try {
            telemetryWorker = new Worker('csv-worker.js');
            telemetryWorker.onmessage = function(e) {
                const res = e.data;
                hideLoading();

                if (res.error) {
                    alert(res.error);
                    return;
                }

                if (res.success) {
                    handleDataLoaded(res);
                }
            };
            telemetryWorker.onerror = function(err) {
                hideLoading();
                alert("Worker error during processing: " + err.message);
            };
        } catch(err) {
            console.warn("Web Worker fallback: ", err);
        }
    }

    // Set UI Loading State
    function showLoading(msg = "Processing Telemetry Data...") {
        loadingText.textContent = msg;
        loadingOverlay.classList.add('active');
    }
    function hideLoading() {
        loadingOverlay.classList.remove('active');
    }

    // Process & Store Telemetry Data
    function handleDataLoaded(data) {
        currentData = data;
        emptyState.style.display = 'none';
        controlBar.style.display = 'flex';
        statsBar.style.display = 'flex';

        // Select initial channels
        visibleChannels.clear();
        if (data.channels && data.channels.length > 0) {
            // Default to Acceleration, Braking, and Speed if available
            const defaultTargets = ['acc', 'brake', 'speed', 'acceleration', 'braking'];
            data.channels.forEach(ch => {
                const lower = ch.toLowerCase();
                if (defaultTargets.some(t => lower.includes(t)) || visibleChannels.size < 3) {
                    visibleChannels.add(ch);
                }
            });
        }

        buildChannelPills();
        updateStats();
        initChart();
        renderChart();
    }

    // Build Channel Selection Pills
    function buildChannelPills() {
        channelPills.innerHTML = '';
        currentData.channels.forEach((ch, idx) => {
            const color = getChannelColor(ch, idx);
            const pill = document.createElement('button');
            pill.className = `pill ${visibleChannels.has(ch) ? 'active' : ''}`;
            if (visibleChannels.has(ch)) {
                pill.style.backgroundColor = color;
                pill.style.borderColor = color;
            }

            pill.innerHTML = `
                <span class="pill-dot" style="background-color: ${visibleChannels.has(ch) ? '#ffffff' : color}"></span>
                ${ch}
            `;

            pill.addEventListener('click', () => {
                if (visibleChannels.has(ch)) {
                    if (visibleChannels.size > 1) visibleChannels.delete(ch);
                } else {
                    visibleChannels.add(ch);
                }
                buildChannelPills();
                renderChart();
            });

            channelPills.appendChild(pill);
        });
    }

    // Update Telemetry Summary Stats Bar
    function updateStats() {
        if (!currentData) return;
        statRows.textContent = currentData.rowCount.toLocaleString();
        
        // Est Duration
        const durationSec = (currentData.rowCount / 50).toFixed(1);
        statDuration.textContent = `${durationSec}s`;

        // Find Max Speed if speed channel exists
        const speedCh = currentData.channels.find(c => c.toLowerCase().includes('speed') || c.toLowerCase().includes('kph'));
        if (speedCh && currentData.seriesData[speedCh]) {
            const maxSpd = Math.max(...currentData.seriesData[speedCh]);
            statMaxSpeed.textContent = `${Math.round(maxSpd)} km/h`;
        } else {
            statMaxSpeed.textContent = "N/A";
        }

        statRenderMode.textContent = isLTTB ? "LTTB (Optimized 60fps)" : "Raw Full";
    }

    // Render Telemetry Chart with ECharts
    function renderChart() {
        if (!currentData || !myChart) return;

        const activeChannels = Array.from(visibleChannels);
        const yAxes = [];
        const series = [];

        // Build Multi-Y Axis for different telemetry metrics
        activeChannels.forEach((ch, idx) => {
            const color = getChannelColor(ch, idx);
            const isPercentage = ch.toLowerCase().includes('%') || ch.toLowerCase().includes('acc') || ch.toLowerCase().includes('brake');
            const isSpeed = ch.toLowerCase().includes('speed') || ch.toLowerCase().includes('kph') || ch.toLowerCase().includes('mph');

            let yAxisIndex = 0;
            if (idx === 0) yAxisIndex = 0;
            else if (isPercentage) yAxisIndex = 0; // Share 0-100% axis
            else yAxisIndex = yAxes.length;

            if (yAxisIndex >= yAxes.length) {
                yAxes.push({
                    type: 'value',
                    name: ch,
                    show: yAxes.length <= 1, // Only show main axis labels on mobile to save space
                    position: yAxes.length === 0 ? 'left' : 'right',
                    min: isPercentage ? 0 : null,
                    max: isPercentage ? 100 : null,
                    axisLine: { lineStyle: { color: color } },
                    splitLine: { show: yAxes.length === 0, lineStyle: { color: '#262b3e', type: 'dashed' } },
                    axisLabel: { color: '#94a3b8' }
                });
            }

            series.push({
                name: ch,
                type: 'line',
                yAxisIndex: yAxisIndex,
                data: currentData.seriesData[ch],
                smooth: isSmooth,
                sampling: isLTTB ? 'lttb' : null,
                symbol: 'none',
                progressive: 2000,
                lineStyle: { width: 2, color: color },
                itemStyle: { color: color },
                areaStyle: (activeChannels.length <= 2 && !isMobile) ? {
                    color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: color + '44' },
                        { offset: 1, color: color + '00' }
                    ])
                } : null
            });
        });

        const option = {
            animation: false, // Turn off animation for instant pan/zoom on mobile
            tooltip: {
                trigger: 'axis',
                axisPointer: { type: 'cross', label: { backgroundColor: '#1b1f2e' } },
                backgroundColor: 'rgba(20, 23, 34, 0.95)',
                borderColor: '#262b3e',
                textStyle: { color: '#f1f5f9', fontSize: 12 },
                confine: true
            },
            legend: {
                show: false // Handled by interactive pills UI
            },
            grid: {
                top: 25,
                left: isMobile ? 35 : 55,
                right: isMobile ? 20 : 35,
                bottom: 60
            },
            dataZoom: [
                {
                    type: 'inside',
                    start: 0,
                    end: 100,
                    zoomOnMouseWheel: true,
                    moveOnMouseMove: true,
                    moveOnTouch: true,
                    zoomOnTouch: true
                },
                {
                    type: 'slider',
                    start: 0,
                    end: 100,
                    height: 24,
                    bottom: 10,
                    borderColor: '#262b3e',
                    backgroundColor: '#141722',
                    fillerColor: 'rgba(59, 130, 246, 0.25)',
                    handleStyle: { color: '#3b82f6', borderColor: '#60a5fa' },
                    textStyle: { color: '#94a3b8' }
                }
            ],
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: currentData.timeData,
                axisLine: { lineStyle: { color: '#262b3e' } },
                axisLabel: { color: '#94a3b8', fontSize: 11 }
            },
            yAxis: yAxes.length > 0 ? yAxes : [{ type: 'value' }],
            series: series
        };

        myChart.setOption(option, true);
    }

    // Load Demo Data
    function loadDemo() {
        showLoading("Generating Sample Simrace Telemetry...");
        setTimeout(() => {
            const demo = window.generateDemoTelemetry();
            hideLoading();
            handleDataLoaded(demo);
        }, 100);
    }

    // Event Listeners
    demoBtn.addEventListener('click', loadDemo);
    emptyDemoBtn.addEventListener('click', loadDemo);

    smoothToggle.checked = isSmooth;
    smoothToggle.addEventListener('change', (e) => {
        isSmooth = e.target.checked;
        renderChart();
    });

    lttbToggle.checked = isLTTB;
    lttbToggle.addEventListener('change', (e) => {
        isLTTB = e.target.checked;
        updateStats();
        renderChart();
    });

    resetZoomBtn.addEventListener('click', () => {
        if (myChart) {
            myChart.dispatchAction({
                type: 'dataZoom',
                start: 0,
                end: 100
            });
        }
    });

    // File Upload Handler via Web Worker
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        showLoading("Parsing CSV file off-thread...");
        initWorker();

        if (telemetryWorker) {
            telemetryWorker.postMessage({ file: file });
        } else {
            // Fallback for environment without Web Worker
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: (results) => {
                    hideLoading();
                    // Process locally
                    alert("Parsed " + results.data.length + " rows.");
                }
            });
        }
    });

    // Auto-load demo data on first open if empty state
    initWorker();
});
