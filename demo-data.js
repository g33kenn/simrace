/**
 * Realistic Simrace Telemetry Demo Dataset Generator
 * Simulates 90 seconds of 50Hz telemetry (4,500 data points)
 */
window.generateDemoTelemetry = function() {
    const totalSeconds = 90;
    const sampleRateHz = 50;
    const totalSamples = totalSeconds * sampleRateHz;

    const timeData = [];
    const accData = [];
    const brakeData = [];
    const speedData = [];
    const gearData = [];
    const rpmData = [];
    const steeringData = [];

    let speed = 60; // kph
    let gear = 2;
    let rpm = 4500;

    for (let i = 0; i < totalSamples; i++) {
        const timeSec = i / sampleRateHz;
        const mm = String(Math.floor(timeSec / 60)).padStart(2, '0');
        const ss = String(Math.floor(timeSec % 60)).padStart(2, '0');
        const ms = String(Math.floor((timeSec % 1) * 100)).padStart(2, '0');
        timeData.push(`${mm}:${ss}.${ms}`);

        // Cornering / braking cycles every 15 seconds
        const cycle = (timeSec % 15) / 15;
        let acc = 0;
        let brake = 0;
        let steer = 0;

        if (cycle < 0.25) {
            // Heavy braking zone into corner
            acc = 0;
            brake = Math.min(100, Math.sin((cycle / 0.25) * Math.PI) * 95 + (Math.random() * 4 - 2));
            steer = Math.sin((cycle / 0.25) * Math.PI) * 45;
            speed = Math.max(50, speed - 1.2 + (Math.random() * 0.2));
            gear = Math.max(2, Math.floor(speed / 35) + 1);
            rpm = Math.max(3500, 3000 + (speed % 35) * 150);
        } else if (cycle < 0.4) {
            // Trail braking / apex transition
            brake = Math.max(0, (1 - (cycle - 0.25) / 0.15) * 40);
            acc = Math.min(100, ((cycle - 0.25) / 0.15) * 50);
            steer = 30 * (1 - (cycle - 0.25) / 0.15);
            speed = Math.min(260, speed + 0.3);
            rpm = 4000 + (speed % 40) * 120;
        } else {
            // Full throttle down straight
            brake = 0;
            acc = Math.min(100, 85 + Math.sin(timeSec * 5) * 10 + (Math.random() * 3));
            steer = (Math.random() - 0.5) * 2;
            speed = Math.min(270, speed + 0.85);
            gear = Math.min(6, Math.floor(speed / 42) + 1);
            rpm = 5000 + (speed % 42) * 100 + (Math.random() * 50);
        }

        accData.push(parseFloat(Math.max(0, Math.min(100, acc)).toFixed(1)));
        brakeData.push(parseFloat(Math.max(0, Math.min(100, brake)).toFixed(1)));
        speedData.push(parseFloat(speed.toFixed(1)));
        gearData.push(gear);
        rpmData.push(Math.round(rpm));
        steeringData.push(parseFloat(steer.toFixed(1)));
    }

    return {
        rowCount: totalSamples,
        timeData,
        seriesData: {
            "Acceleration (%)": accData,
            "Braking (%)": brakeData,
            "Speed (km/h)": speedData,
            "Gear": gearData,
            "RPM": rpmData,
            "Steering Angle (°)": steeringData
        },
        channels: ["Acceleration (%)", "Braking (%)", "Speed (km/h)", "Gear", "RPM", "Steering Angle (°)"],
        detectedKeys: {
            accKey: "Acceleration (%)",
            brakeKey: "Braking (%)",
            speedKey: "Speed (km/h)",
            gearKey: "Gear",
            rpmKey: "RPM",
            steeringKey: "Steering Angle (°)"
        }
    };
};
