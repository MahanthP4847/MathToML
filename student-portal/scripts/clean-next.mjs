import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const portalRoot = path.resolve(scriptDir, '..');
const nextDir = path.join(portalRoot, '.next');

if (fs.existsSync(nextDir)) {
  try {
    fs.rmSync(nextDir, {
      recursive: true,
      force: true,
      maxRetries: 6,
      retryDelay: 250,
    });
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String(err.code)
        : 'UNKNOWN';
    if (
      code === 'EPERM' ||
      code === 'EBUSY' ||
      code === 'ENOTEMPTY' ||
      code === 'EACCES'
    ) {
      console.error(
        `[prebuild] Unable to clean ".next" (${code}). Stop any running Next.js dev/start server or wait for OneDrive sync to release file locks, then retry.`
      );
      process.exit(1);
    }
    throw err;
  }
}
