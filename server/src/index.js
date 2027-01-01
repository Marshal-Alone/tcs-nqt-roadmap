import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || '127.0.0.1';

async function start() {
  await connectDB();
  const app = createApp();
  app.listen(port, host, () => {
    console.log(`TCS Prep Tracker API listening on http://${host}:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
