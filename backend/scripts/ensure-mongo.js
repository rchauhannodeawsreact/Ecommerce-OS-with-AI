import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import ensureLocalMongo from '../src/utils/ensureLocalMongo.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const result = await ensureLocalMongo();
if (result.reason === 'mongod-missing' || result.reason === 'start-failed' || result.reason === 'timeout') {
  console.warn('Continuing without auto-started local MongoDB; ensure MONGODB_URI is reachable.');
}
