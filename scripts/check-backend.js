const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const rootDir = path.join(__dirname, '..');
const targets = [
  path.join(rootDir, 'backend', 'src'),
  path.join(rootDir, 'api'),
];

const filesIn = (directory) => {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return filesIn(filePath);
    return filePath.endsWith('.js') || filePath.endsWith('.mjs') ? [filePath] : [];
  });
};

const files = targets.flatMap(filesIn);
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}

console.log(`Backend syntax check passed (${files.length} files).`);
