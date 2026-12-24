import fs from 'fs';
import net from 'net';
import os from 'os';
import path from 'path';
import { spawn, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '../..');
const defaultDbPath = path.join(backendDir, 'data');

const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);

/**
 * Parse a local `mongodb://` URI into its host and port, or return null for remote/SRV URIs.
 */
export const parseLocalMongoTarget = (uri) => {
  if (!uri || !uri.startsWith('mongodb://')) {
    return null;
  }
  try {
    const parsed = new URL(uri);
    const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
    if (!LOCAL_HOSTS.has(hostname)) {
      return null;
    }
    return {
      host: hostname === '::1' ? '127.0.0.1' : hostname,
      port: Number(parsed.port) || 27017,
    };
  } catch {
    return null;
  }
};

const isPortOpen = (host, port, timeoutMs = 500) =>
  new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const readLogTail = (logPath, lines = 15) => {
  try {
    const content = fs.readFileSync(logPath, 'utf8').trim();
    if (!content) return '';
    return content.split(/\r?\n/).slice(-lines).join('\n');
  } catch {
    return '';
  }
};

const hasMongodBinary = () => {
  const probe = spawnSync('mongod', ['--version'], { stdio: 'ignore' });
  return !probe.error && probe.status === 0;
};

/**
 * Ensure a local `mongod` instance is accepting connections in non-production
 * when `MONGODB_URI` targets localhost/127.0.0.1 and the port is closed.
 */
const ensureLocalMongo = async ({
  uri = process.env.MONGODB_URI,
  dbPath = process.env.LOCAL_MONGO_DBPATH || defaultDbPath,
} = {}) => {
  if (process.env.NODE_ENV === 'production' || process.env.AUTO_START_LOCAL_MONGO === 'false') {
    return { started: false, reason: 'disabled' };
  }

  const target = parseLocalMongoTarget(uri);
  if (!target) {
    return { started: false, reason: 'non-local-uri' };
  }

  const alreadyListening =
    (await isPortOpen(target.host, target.port)) ||
    (target.host !== '127.0.0.1' && (await isPortOpen('127.0.0.1', target.port)));
  if (alreadyListening) {
    return { started: false, reason: 'already-running' };
  }

  if (!hasMongodBinary()) {
    console.warn(`Local MongoDB is not running on ${target.host}:${target.port} and "mongod" was not found in PATH.`);
    return { started: false, reason: 'mongod-missing' };
  }

  fs.mkdirSync(dbPath, { recursive: true });
  const logPath = path.join(os.tmpdir(), `meenakshi-mongod-${target.port}.log`);
  const mongodArgs = [
    '--dbpath',
    dbPath,
    '--bind_ip',
    '127.0.0.1',
    '--port',
    String(target.port),
    '--logpath',
    logPath,
    '--logappend',
  ];
  if (process.platform !== 'win32') {
    mongodArgs.push('--nounixsocket');
  }

  const child = spawn('mongod', mongodArgs, { detached: true, stdio: 'ignore' });

  let earlyExit = null;
  const onError = (error) => {
    earlyExit = { error };
  };
  const onExit = (code, signal) => {
    earlyExit = { code, signal };
  };
  child.once('error', onError);
  child.once('exit', onExit);
  child.unref();

  const deadline = Date.now() + 10000;
  try {
    while (Date.now() < deadline) {
      if (await isPortOpen('127.0.0.1', target.port, 300)) {
        console.log(`Started local MongoDB on 127.0.0.1:${target.port} (dbpath: ${dbPath})`);
        return { started: true, pid: child.pid, dbPath };
      }
      if (earlyExit) {
        if (await isPortOpen('127.0.0.1', target.port, 300)) {
          return { started: false, reason: 'already-running' };
        }
        const reason = earlyExit.error ? earlyExit.error.message : `exit ${earlyExit.code ?? earlyExit.signal}`;
        console.error(`Failed to start local MongoDB (${reason}).`);
        const tail = readLogTail(logPath, 30);
        if (tail) console.error(tail);
        return { started: false, reason: 'start-failed' };
      }
      await sleep(150);
    }
  } finally {
    child.removeListener('error', onError);
    child.removeListener('exit', onExit);
  }

  console.error(`Timed out waiting for local MongoDB on 127.0.0.1:${target.port}. Check ${logPath}.`);
  return { started: false, reason: 'timeout' };
};

export default ensureLocalMongo;
