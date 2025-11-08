const os = require('os');
const { exec } = require('child_process');

function cpuUsagePercent(delay = 500) {
  const cpus1 = os.cpus();
  return new Promise((resolve) => {
    setTimeout(() => {
      const cpus2 = os.cpus();
      let idleDiff = 0;
      let totalDiff = 0;
      for (let i = 0; i < cpus1.length; i++) {
        const t1 = cpus1[i].times;
        const t2 = cpus2[i].times;
        const idle = t2.idle - t1.idle;
        const total = Object.keys(t2).reduce((acc, k) => acc + (t2[k] - t1[k]), 0);
        idleDiff += idle;
        totalDiff += total;
      }
      const usage = 100 - (idleDiff / totalDiff) * 100;
      resolve(usage.toFixed(2));
    }, delay);
  });
}

async function checkLoop() {
  try {
    const usage = await cpuUsagePercent(500);
    console.log(`🖥️ CPU Usage: ${usage}%`);
    if (parseFloat(usage) > 70) {
      console.log('⚠️ CPU usage high! Attempting restart...');
      exec('pm2 restart all', (err) => {
        if (err) {
          console.log('pm2 restart failed or pm2 not installed — fallback to npm start.');
          exec('npm run dev', (e) => {
            if (e) console.log('Fallback restart error:', e.message);
            else console.log('Fallback restart attempted.');
          });
        } else {
          console.log('✅ pm2 restart successful.');
        }
      });
    }
  } catch (err) {
    console.error('CPU monitor error:', err.message);
  }
}

setInterval(checkLoop, 5000);

module.exports = { cpuUsagePercent };
