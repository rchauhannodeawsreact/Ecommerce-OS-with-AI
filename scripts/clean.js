const fs = require('fs');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const directories = [
  path.join(projectRoot, 'node_modules'),
  path.join(projectRoot, 'backend', 'node_modules'),
  path.join(projectRoot, 'frontend', 'node_modules'),
];

for (const directory of directories) {
  fs.rmSync(directory, { recursive: true, force: true });
  console.log(`Removed ${path.relative(projectRoot, directory) || '.'}`);
}

console.log('Node modules cleanup complete.');
