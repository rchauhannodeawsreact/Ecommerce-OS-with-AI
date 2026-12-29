import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '../..');

if (!process.env.VERCEL) {
  const prodEnvPath = path.join(backendDir, '.env.production');
  const devEnvPath = path.join(backendDir, '.env');
  const targetEnvPath =
    process.env.NODE_ENV === 'production' && fs.existsSync(prodEnvPath)
      ? prodEnvPath
      : process.env.NODE_ENV !== 'production'
        ? devEnvPath
        : null;

  if (targetEnvPath && fs.existsSync(targetEnvPath)) {
    dotenv.config({ path: targetEnvPath });
  }
}
