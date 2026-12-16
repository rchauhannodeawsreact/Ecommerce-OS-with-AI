const { execFileSync } = require('child_process');

const port = Number(process.argv[2]);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('Usage: node scripts/stop-port.js <port>');
  process.exit(1);
}

const findPids = () => {
  if (process.platform === 'win32') {
    const output = execFileSync('netstat', ['-ano', '-p', 'tcp'], { encoding: 'utf8' });
    return output
      .split(/\r?\n/)
      .filter((line) => new RegExp(`LISTENING\\s+${port}$`).test(line.trim()))
      .map((line) => Number(line.trim().split(/\s+/).pop()))
      .filter((pid) => Number.isInteger(pid) && pid > 1);
  }

  try {
    return execFileSync('lsof', ['-t', `-iTCP:${port}`, '-sTCP:LISTEN'], { encoding: 'utf8' })
      .split(/\s+/)
      .map(Number)
      .filter((pid) => Number.isInteger(pid) && pid > 1);
  } catch {
    return [];
  }
};

const pids = [...new Set(findPids())];
if (pids.length === 0) {
  console.log(`No process is listening on port ${port}.`);
  process.exit(0);
}

for (const pid of pids) {
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(pid, 'SIGTERM');
    }
    console.log(`Stopped process ${pid} on port ${port}.`);
  } catch (error) {
    console.error(`Could not stop process ${pid}: ${error.message}`);
  }
}
