const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const projectRoot = path.join(__dirname, '..');
const pidFile = path.join(projectRoot, '.dev-pids.json');

if (!fs.existsSync(pidFile)) {
  console.log('No tracked development processes found.');
  process.exit(0);
}

const { pids = [] } = JSON.parse(fs.readFileSync(pidFile, 'utf8'));
for (const pid of pids) {
  if (!Number.isInteger(pid) || pid <= 1) continue;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(-pid, 'SIGTERM');
    }
    console.log(`Stopped development process group ${pid}.`);
  } catch {
    console.log(`Development process group ${pid} was already stopped.`);
  }
}

fs.unlinkSync(pidFile);
console.log('Development processes stopped.');
