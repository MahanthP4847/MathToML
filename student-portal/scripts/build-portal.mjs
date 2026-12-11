import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const portalRoot = path.resolve(scriptDir, '..');
const backupRoot = path.join(portalRoot, '.static-export-backup');
const nextBin = path.join(portalRoot, 'node_modules', 'next', 'dist', 'bin', 'next');

const isStaticExport =
  process.argv.includes('--static') || process.env.STATIC_EXPORT === 'true';

const SERVER_ONLY_ENTRIES = [
  path.join('src', 'app', 'api'),
  path.join('src', 'middleware.ts'),
  path.join('src', 'proxy.ts'),
];

const movedEntries = [];

function restoreServerOnlyEntries() {
  while (movedEntries.length > 0) {
    const entry = movedEntries.pop();
    if (!entry || !fs.existsSync(entry.backupPath)) continue;
    fs.mkdirSync(path.dirname(entry.originalPath), { recursive: true });
    fs.renameSync(entry.backupPath, entry.originalPath);
  }
  if (fs.existsSync(backupRoot)) {
    fs.rmSync(backupRoot, { recursive: true, force: true });
  }
}

function stageServerOnlyEntriesForStaticExport() {
  if (fs.existsSync(backupRoot)) {
    fs.rmSync(backupRoot, { recursive: true, force: true });
  }
  for (const relPath of SERVER_ONLY_ENTRIES) {
    const originalPath = path.join(portalRoot, relPath);
    if (!fs.existsSync(originalPath)) continue;
    const backupPath = path.join(backupRoot, relPath);
    fs.mkdirSync(path.dirname(backupPath), { recursive: true });
    fs.renameSync(originalPath, backupPath);
    movedEntries.push({ originalPath, backupPath });
  }
}

if (!fs.existsSync(nextBin)) {
  console.error(`[build-portal] Next.js CLI not found at ${nextBin}. Run npm ci first.`);
  process.exit(1);
}

const onSignal = (signal) => {
  restoreServerOnlyEntries();
  process.exit(signal === 'SIGINT' ? 130 : 143);
};

process.on('SIGINT', () => onSignal('SIGINT'));
process.on('SIGTERM', () => onSignal('SIGTERM'));

let exitCode = 1;
try {
  if (isStaticExport) {
    stageServerOnlyEntriesForStaticExport();
  }

  const result = spawnSync(process.execPath, [nextBin, 'build'], {
    cwd: portalRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      ...(isStaticExport ? { STATIC_EXPORT: 'true' } : {}),
    },
  });

  if (result.error) {
    console.error('[build-portal] Failed to run next build:', result.error);
    exitCode = 1;
  } else {
    exitCode = result.status ?? 1;
  }
} finally {
  if (isStaticExport) {
    restoreServerOnlyEntries();
  }
}

process.exit(exitCode);
