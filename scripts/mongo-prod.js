const fs = require('fs');
const net = require('net');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');
const prodConfigPath = path.join(rootDir, 'backend', 'config', 'mongod.production.conf');
const prodEnvPath = path.join(rootDir, 'backend', '.env.production');
const prodDbPath = path.join(rootDir, 'backend', 'data-prod');
const prodLogPath = '/tmp/meenakshi-mongod-prod-27018.log';

const PROD_HOST = '127.0.0.1';
const PROD_PORT = 27018;
const DEV_URI = 'mongodb://127.0.0.1:27017/mern-ecommerce-ai';
const DB_NAME = 'mern-ecommerce-ai';

const LOCAL_ONLY_ENV_KEYS = new Set([
  'PROD_MONGO_USER',
  'PROD_MONGO_PASS',
  'MONGO_TUNNEL_MODE',
  'MONGO_TUNNEL_SSH_TARGET',
  'MONGO_TUNNEL_REMOTE_PORT',
]);

const hasTemplatePlaceholder = (value) =>
  /<(?:username|password|cluster|dbuser|dbpass|tunnel-host|tunnel-port|replace-with-[^>]+)>/.test(value);

const isPlaceholder = (value) => !value || hasTemplatePlaceholder(value.trim());

/**
 * Parse key=value pairs from backend/.env.production without modifying process.env.
 */
const loadProdEnvFile = () => {
  if (!fs.existsSync(prodEnvPath)) return {};
  const parsed = {};
  const lines = fs.readFileSync(prodEnvPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const cleaned = line.startsWith('export ') ? line.slice(7).trim() : line;
    const eqIndex = cleaned.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = cleaned.slice(0, eqIndex).trim();
    let value = cleaned.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }
  return parsed;
};

const getProdSetting = (key, envFromFile) => process.env[key] || envFromFile[key] || '';

const isPortOpen = (host, port, timeoutMs = 500) =>
  new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;
    const finish = (open) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(open);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const requireBinary = (binary) => {
  const probe = spawnSync('which', [binary], { stdio: 'ignore' });
  if (probe.status !== 0) {
    throw new Error(`Required binary "${binary}" was not found in PATH.`);
  }
};

const runChecked = (binary, args, options = {}) => {
  const result = spawnSync(binary, args, { stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${binary} exited with code ${result.status}`);
  }
};

const startProdMongo = async () => {
  requireBinary('mongod');
  if (!fs.existsSync(prodConfigPath)) {
    throw new Error(`Missing config file: ${prodConfigPath}`);
  }

  if (await isPortOpen(PROD_HOST, PROD_PORT)) {
    console.log(`Production MongoDB is already running on ${PROD_HOST}:${PROD_PORT}.`);
    return;
  }

  fs.mkdirSync(prodDbPath, { recursive: true });
  const child = spawn(
    'mongod',
    ['--config', prodConfigPath, '--dbpath', prodDbPath],
    { cwd: rootDir, detached: true, stdio: 'ignore' }
  );

  let earlyExit = null;
  child.once('error', (error) => { earlyExit = error.message; });
  child.once('exit', (code, signal) => { earlyExit = `exit ${code ?? signal}`; });
  child.unref();

  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    if (await isPortOpen(PROD_HOST, PROD_PORT, 300)) {
      console.log(`Started auth-enabled production MongoDB on ${PROD_HOST}:${PROD_PORT} (dbpath: ${prodDbPath}).`);
      return;
    }
    if (earlyExit) {
      throw new Error(`Failed to start production MongoDB (${earlyExit}). Check ${prodLogPath}.`);
    }
    await sleep(150);
  }
  throw new Error(`Timed out waiting for production MongoDB on ${PROD_HOST}:${PROD_PORT}. Check ${prodLogPath}.`);
};

const stopProdMongo = async () => {
  if (!(await isPortOpen(PROD_HOST, PROD_PORT))) {
    console.log(`Production MongoDB on ${PROD_HOST}:${PROD_PORT} is not running.`);
    return;
  }

  const lockFile = path.join(prodDbPath, 'mongod.lock');
  const pidText = fs.existsSync(lockFile) ? fs.readFileSync(lockFile, 'utf8').trim() : '';
  const pid = Number(pidText);
  if (!pid || Number.isNaN(pid)) {
    throw new Error(`Cannot determine PID from ${lockFile}.`);
  }

  process.kill(pid, 'SIGTERM');
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (!(await isPortOpen(PROD_HOST, PROD_PORT, 200))) {
      console.log(`Stopped production MongoDB (PID ${pid}).`);
      return;
    }
    await sleep(150);
  }
  throw new Error(`Timed out stopping production MongoDB (PID ${pid}).`);
};

const initProdUser = async () => {
  requireBinary('mongosh');
  if (!(await isPortOpen(PROD_HOST, PROD_PORT))) {
    throw new Error(`Production MongoDB is not running on ${PROD_HOST}:${PROD_PORT}. Run "npm run mongo:prod:start" first.`);
  }

  const envFile = loadProdEnvFile();
  const user = getProdSetting('PROD_MONGO_USER', envFile);
  const pass = getProdSetting('PROD_MONGO_PASS', envFile);
  if (isPlaceholder(user) || isPlaceholder(pass)) {
    throw new Error('Set PROD_MONGO_USER and PROD_MONGO_PASS in backend/.env.production (or environment) before creating the user.');
  }

  // Localhost exception allows creating an admin-scoped user first; authenticate before granting app-DB roles.
  const evalScript = `
    const user = process.env.PROD_MONGO_USER;
    const pwd = process.env.PROD_MONGO_PASS;
    const adminDb = db.getSiblingDB('admin');
    const appRoles = [
      { role: 'readWrite', db: '${DB_NAME}' },
      { role: 'dbAdmin', db: '${DB_NAME}' },
    ];
    let created = false;
    try {
      adminDb.createUser({
        user,
        pwd,
        roles: [{ role: 'userAdminAnyDatabase', db: 'admin' }],
      });
      created = true;
    } catch (err) {
      if (err && err.codeName !== 'Location51003' && err.codeName !== 'Unauthorized') {
        throw err;
      }
    }
    if (!adminDb.auth(user, pwd)) {
      throw new Error('Failed to authenticate as ' + user + ' after createUser/lookup.');
    }
    if (created) {
      adminDb.grantRolesToUser(user, appRoles);
      print('Created production MongoDB user: ' + user);
    } else {
      adminDb.updateUser(user, {
        pwd,
        roles: [{ role: 'userAdminAnyDatabase', db: 'admin' }, ...appRoles],
      });
      print('Updated existing production MongoDB user: ' + user);
    }
  `;

  runChecked('mongosh', ['--quiet', `mongodb://${PROD_HOST}:${PROD_PORT}/admin`, '--eval', evalScript], {
    env: { ...process.env, PROD_MONGO_USER: user, PROD_MONGO_PASS: pass },
  });
};

const buildProdLocalUri = (envFile) => {
  const user = getProdSetting('PROD_MONGO_USER', envFile);
  const pass = getProdSetting('PROD_MONGO_PASS', envFile);
  if (isPlaceholder(user) || isPlaceholder(pass)) {
    throw new Error('Set PROD_MONGO_USER and PROD_MONGO_PASS in backend/.env.production, or pass --target <mongodb-uri>.');
  }
  return `mongodb://${encodeURIComponent(user)}:${encodeURIComponent(pass)}@${PROD_HOST}:${PROD_PORT}/${DB_NAME}?authSource=admin`;
};

const syncLocalToTarget = async (args) => {
  requireBinary('mongodump');
  requireBinary('mongorestore');

  const envFile = loadProdEnvFile();
  const targetIdx = args.indexOf('--target');
  let targetUri = targetIdx !== -1 ? args[targetIdx + 1] : process.env.TARGET_MONGODB_URI;

  if (!targetUri) {
    if (args.includes('--atlas')) {
      targetUri = getProdSetting('MONGODB_URI', envFile);
      if (isPlaceholder(targetUri) || targetUri.includes('127.0.0.1') || targetUri.includes('localhost')) {
        throw new Error('Set a remote/Atlas MONGODB_URI in backend/.env.production before using --atlas.');
      }
    } else {
      if (!(await isPortOpen(PROD_HOST, PROD_PORT))) {
        throw new Error(`Production MongoDB is not running on ${PROD_HOST}:${PROD_PORT}. Run "npm run mongo:prod:start" first.`);
      }
      targetUri = buildProdLocalUri(envFile);
    }
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shopai-mongodump-'));
  const restoreConfigPath = path.join(tmpDir, 'restore.conf');
  const dumpDir = path.join(tmpDir, 'dump');
  try {
    console.log(`Dumping local dev database from ${DEV_URI}...`);
    runChecked('mongodump', [`--uri=${DEV_URI}`, `--out=${dumpDir}`]);

    // Write URI into a mode-0600 config file so credentials do not appear in process args.
    fs.writeFileSync(restoreConfigPath, `uri: ${JSON.stringify(targetUri)}\n`, { mode: 0o600 });
    const dbDumpDir = path.join(dumpDir, DB_NAME);
    if (!fs.existsSync(dbDumpDir)) {
      throw new Error(`No ${DB_NAME} database found in local dev MongoDB at ${DEV_URI}.`);
    }

    console.log(`Restoring ${DB_NAME} into production target...`);
    runChecked('mongorestore', [`--config=${restoreConfigPath}`, '--drop', `--db=${DB_NAME}`, dbDumpDir]);
    console.log('Database sync completed.');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
};

const assertProdAuthEnabled = () => {
  requireBinary('mongosh');
  const probe = spawnSync(
    'mongosh',
    ['--quiet', `mongodb://${PROD_HOST}:${PROD_PORT}/${DB_NAME}`, '--eval', 'db.products.estimatedDocumentCount()'],
    { encoding: 'utf8' }
  );
  if (probe.status === 0) {
    throw new Error(
      `Refusing to open tunnel: ${PROD_HOST}:${PROD_PORT} accepted an unauthenticated read. Ensure authorization is enabled and run "npm run mongo:prod:init-user".`
    );
  }
};

const startTunnel = async () => {
  if (!(await isPortOpen(PROD_HOST, PROD_PORT))) {
    throw new Error(`Production MongoDB is not running on ${PROD_HOST}:${PROD_PORT}. Start it first with "npm run mongo:prod:start".`);
  }
  assertProdAuthEnabled();

  const envFile = loadProdEnvFile();
  const mode = (getProdSetting('MONGO_TUNNEL_MODE', envFile) || 'ssh').toLowerCase();

  if (mode === 'ngrok') {
    requireBinary('ngrok');
    console.log(`Starting ngrok TCP tunnel to ${PROD_HOST}:${PROD_PORT}...`);
    runChecked('ngrok', ['tcp', String(PROD_PORT)]);
    return;
  }

  if (mode === 'ssh') {
    requireBinary('ssh');
    const sshTarget = getProdSetting('MONGO_TUNNEL_SSH_TARGET', envFile);
    const remotePort = Number(getProdSetting('MONGO_TUNNEL_REMOTE_PORT', envFile) || 27017);
    if (isPlaceholder(sshTarget)) {
      throw new Error('Set MONGO_TUNNEL_SSH_TARGET (e.g. ubuntu@your-vps-ip) in backend/.env.production.');
    }
    console.log(`Starting SSH reverse tunnel (${sshTarget}:${remotePort} -> ${PROD_HOST}:${PROD_PORT})...`);
    runChecked('ssh', [
      '-N',
      '-o',
      'ExitOnForwardFailure=yes',
      '-o',
      'ServerAliveInterval=30',
      '-R',
      `0.0.0.0:${remotePort}:${PROD_HOST}:${PROD_PORT}`,
      sshTarget,
    ]);
    return;
  }

  throw new Error(`Unsupported MONGO_TUNNEL_MODE "${mode}". Use "ssh" or "ngrok".`);
};

const syncVercelEnv = (args) => {
  if (!fs.existsSync(prodEnvPath)) {
    throw new Error(
      `Missing ${prodEnvPath}. Copy backend/.env.production.vercel.example to backend/.env.production and fill in production values first.`
    );
  }

  const dryRun = args.includes('--dry-run');
  const envFile = loadProdEnvFile();
  const entries = Object.entries(envFile).filter(
    ([key, value]) => !LOCAL_ONLY_ENV_KEYS.has(key) && !isPlaceholder(value)
  );

  if (entries.length === 0) {
    throw new Error('No non-empty production variables found in backend/.env.production.');
  }

  const placeholderKeys = Object.entries(envFile)
    .filter(([key, value]) => !LOCAL_ONLY_ENV_KEYS.has(key) && value && hasTemplatePlaceholder(value.trim()))
    .map(([key]) => key);
  if (placeholderKeys.length > 0) {
    throw new Error(`Replace placeholder values in backend/.env.production before syncing: ${placeholderKeys.join(', ')}`);
  }

  if (dryRun) {
    console.log(`Dry run: would sync ${entries.length} variable(s) from backend/.env.production to Vercel Production:`);
    entries.forEach(([key]) => console.log(`  - ${key}`));
    return;
  }

  for (const [key, value] of entries) {
    console.log(`Syncing ${key} to Vercel Production...`);
    const result = spawnSync('npx', ['vercel', 'env', 'add', key, 'production', '--force'], {
      cwd: rootDir,
      input: `${value}\n`,
      stdio: ['pipe', 'inherit', 'inherit'],
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`Failed to sync ${key} to Vercel (exit ${result.status}). Ensure you ran "npx vercel login" and "npx vercel link".`);
    }
  }
  console.log(`Synced ${entries.length} environment variable(s) to Vercel Production. Run "npx vercel --prod" to redeploy.`);
};

const printUsage = () => {
  console.log(`Usage: node scripts/mongo-prod.js <command> [options]

Commands:
  start                 Start auth-enabled production mongod (127.0.0.1:27018)
  stop                  Stop production mongod (127.0.0.1:27018)
  init-user             Create/update PROD_MONGO_USER on 127.0.0.1:27018
  sync-local [--atlas]  Copy local dev DB (27017) to prod DB (27018 or Atlas URI)
  tunnel                Start SSH or ngrok TCP tunnel to auth-enabled 27018
  sync-vercel [--dry-run]  Sync backend/.env.production keys to Vercel Production`);
};

const main = async () => {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case 'start':
      await startProdMongo();
      break;
    case 'stop':
      await stopProdMongo();
      break;
    case 'init-user':
      await initProdUser();
      break;
    case 'sync-local':
      await syncLocalToTarget(args);
      break;
    case 'tunnel':
      await startTunnel();
      break;
    case 'sync-vercel':
      syncVercelEnv(args);
      break;
    default:
      printUsage();
      process.exitCode = command ? 1 : 0;
  }
};

main().catch((error) => {
  console.error(`Error: ${error.message}`);
  process.exit(1);
});
