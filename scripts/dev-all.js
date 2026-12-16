const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const pidFile = path.join(__dirname, '..', '.dev-pids.json');
const processes = [];

const start = async () => {
  const backendPort = 5000;
  const childEnv = {
    ...process.env,
    PORT: String(backendPort),
    BACKEND_PORT: String(backendPort),
    VITE_API_URL: `http://localhost:${backendPort}/api`,
  };

  const spawnOptions = {
    env: childEnv,
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  };
  processes.push(spawn(npmCommand, ['run', 'dev:backend'], spawnOptions));
  processes.push(spawn(npmCommand, ['run', 'dev:frontend'], spawnOptions));
  fs.writeFileSync(pidFile, JSON.stringify({ pids: processes.map((child) => child.pid) }, null, 2));
};

let shuttingDown = false;

const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  processes.forEach((child) => {
    if (process.platform === 'win32') child.kill(signal);
    else {
      try { process.kill(-child.pid, signal); } catch { /* already stopped */ }
    }
  });
  try { fs.unlinkSync(pidFile); } catch { /* no tracking file */ }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

const watch = (child) => {
  child.on('exit', (code, signal) => {
    if (!shuttingDown && (code !== 0 || signal)) {
      shutdown('SIGTERM');
      process.exitCode = code || 1;
    }
  });
};

start().then(() => processes.forEach(watch)).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
