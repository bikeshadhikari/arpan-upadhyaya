// Local development without any cloud services: an in-memory store and `next dev`.
//   ADMIN_PASSWORD=secret npm run dev:local
import { spawn } from 'node:child_process';
import { startFakeKv } from './fake-kv.js';

const KV_PORT = Number(process.env.KV_PORT || 8079);
await startFakeKv(KV_PORT);
const child = spawn('npx', ['next', 'dev', '-p', process.env.PORT || '3000'], {
  stdio: 'inherit',
  env: { ...process.env, KV_REST_API_URL: `http://localhost:${KV_PORT}`, KV_REST_API_TOKEN: 'dev', SESSION_SECRET: process.env.SESSION_SECRET || 'local-dev-secret' }
});
child.on('exit', (code) => process.exit(code ?? 0));
