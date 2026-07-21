// Web Worker for asynchronous, non-blocking CSV Parsing
importScripts('https://cdnjs.cloudflare.com/ajax/libs/PapaParse/5.4.1/papaparse.min.js');

self.onmessage = function(e) {
    const file = e.data.file;
    if (!file) return;

    Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        fastMode: false,
        chunkSize: 1024 * 1024 * 5, // 5MB chunks
        complete: function(results) {
            if (!results.data || results.data.length === 0) {
                self.postMessage({ error: "CSV file is empty or could not be parsed." });
                return;
            }
            processParsedData(results.data);
        },
        error: function(err) {
            self.postMessage({ error: "Failed to parse CSV: " + err.message });
        }
    });
};

function processParsedData(rows) {
    if (rows.length === 0) return;

    // Detect available keys/columns
    const sampleRow = rows[0];
    const keys = Object.keys(sampleRow);

    // Common column aliases for telemetry
    const aliasMap = {
        time: ['time', 'created_at', 'timestamp', 'date', 't', 'time_s', 'elapsed_time'],
        acceleration: ['acceleration', 'acc', 'throttle', 'accel', 'gas'],
        braking: ['braking', 'brake', 'brk'],
        speed: ['speed', 'velocity', 'spd', 'kph', 'mph'],
        steering: ['steering', 'steer', 'wheel_angle'],
        gear: ['gear', 'n_gear'],
        rpm: ['rpm', 'engine_rpm', 'revs']
    };

    // Helper to find matching key in row
    function findKey(aliases) {
        return keys.find(k => {
            const cleanK = k.trim().toLowerCase();
            return aliases.some(alias => cleanK === alias || cleanK.includes(alias));
        });
    }

    const timeKey = findKey(aliasMap.time);
    const accKey = findKey(aliasMap.acceleration);
    const brakeKey = findKey(aliasMap.braking);
    const speedKey = findKey(aliasMap.speed);
    const steeringKey = findKey(aliasMap.steering);
    const gearKey = findKey(aliasMap.gear);
    const rpmKey = findKey(aliasMap.rpm);

    const timeData = [];
    const seriesData = {};
    
    // Identify all numeric columns for potential metric channels
    const detectedChannels = [];
    keys.forEach(key => {
        if (key === timeKey) return;
        const testVal = sampleRow[key];
        if (testVal !== undefined && testVal !== null && testVal !== '') {
            detectedChannels.push(key);
            seriesData[key] = [];
        }
    });

    const len = rows.length;
    for (let i = 0; i < len; i++) {
        const row = rows[i];
        
        // Time value
        let tVal = timeKey && row[timeKey] ? row[timeKey] : `Sample ${i + 1}`;
        timeData.push(tVal);

        // Extract numbers
        for (let j = 0; j < detectedChannels.length; j++) {
            const ch = detectedChannels[j];
            let raw = row[ch];
            if (raw === undefined || raw === null) {
                seriesData[ch].push(0);
                continue;
            }

            if (typeof raw === 'string') {
                // Strip % sign or spaces
                raw = raw.replace('%', '').trim();
            }

            const num = parseFloat(raw);
            seriesData[ch].push(isNaN(num) ? 0 : num);
        }
    }

    // Send back processed typed data
    self.postMessage({
        success: true,
        rowCount: len,
        timeData: timeData,
        seriesData: seriesData,
        channels: detectedChannels,
        detectedKeys: {
            timeKey, accKey, brakeKey, speedKey, steeringKey, gearKey, rpmKey
        }
    });
}
