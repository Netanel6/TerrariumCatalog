// @vitest-environment node
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  access,
  cp,
  mkdir,
  mkdtemp,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const repoServer = fileURLToPath(
  new URL('../../scripts/server.mjs', import.meta.url),
);

// Stands in for node_modules/next/dist/bin/next. It logs its arguments, exits
// with STUB_BUILD_EXIT for `build`, and otherwise stays alive until SIGTERM.
const NEXT_STUB = `
const fs = require('node:fs');
const args = process.argv.slice(2);
fs.appendFileSync(process.env.STUB_LOG, JSON.stringify(args) + '\\n');
if (args[0] === 'build') process.exit(Number(process.env.STUB_BUILD_EXIT ?? 0));
setInterval(() => {}, 1000);
`;

let tmp;
let root;
let env;
let logFile;
let running = [];

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

// The server derives its socket path from the project root with a trailing slash.
function socketPath() {
  const id = createHash('sha256').update(`${root}/`).digest('hex').slice(0, 20);
  return path.join(tmp, `web-starter-${process.getuid()}`, `${id}.sock`);
}

function calls() {
  try {
    return readFileSync(logFile, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function waitFor(check, timeoutMs = 15_000) {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs)
      throw new Error('Timed out waiting for the server');
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
}

function runServer(args) {
  return execFileAsync(
    process.execPath,
    [path.join(root, 'scripts/server.mjs'), ...args],
    { env, timeout: 60_000 },
  ).then(
    ({ stdout, stderr }) => ({ code: 0, stdout, stderr }),
    (error) => ({
      code: error.code,
      stdout: error.stdout,
      stderr: error.stderr,
    }),
  );
}

// Starts a long-running server in the background and reports its exit code.
function startServer(mode) {
  const child = spawn(
    process.execPath,
    [path.join(root, 'scripts/server.mjs'), 'start', mode],
    { env, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  let stdout = '';
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', () => {});
  running.push(child);
  const exited = new Promise((resolve) => child.once('exit', resolve));
  return {
    exited,
    ready: () => waitFor(() => stdout.includes(`Starting ${mode}.`)),
  };
}

beforeEach(async () => {
  // Real path, because the server hashes the resolved root (macOS tmp is a symlink). A short
  // base keeps the Unix socket path under the macOS 104-byte limit.
  const base = await realpath(
    process.platform === 'darwin' ? '/tmp' : os.tmpdir(),
  );
  tmp = await mkdtemp(path.join(base, 'srv-'));
  root = path.join(tmp, 'app');
  await mkdir(path.join(root, 'scripts'), { recursive: true });
  await mkdir(path.join(root, 'node_modules/next/dist/bin'), {
    recursive: true,
  });
  await cp(repoServer, path.join(root, 'scripts/server.mjs'));
  await writeFile(
    path.join(root, 'node_modules/next/dist/bin/next'),
    NEXT_STUB,
  );
  logFile = path.join(tmp, 'next-calls.log');
  env = { ...process.env, TMPDIR: tmp, STUB_LOG: logFile };
  delete env.PORT;
  delete env.STUB_BUILD_EXIT;
  running = [];
});

afterEach(async () => {
  for (const child of running) {
    if (child.exitCode === null && child.signalCode === null)
      child.kill('SIGKILL');
  }
  await rm(tmp, { recursive: true, force: true });
});

describe.skipIf(process.platform === 'win32')('scripts/server.mjs', () => {
  it('rejects unknown commands with usage', async () => {
    const result = await runServer(['restart', 'dev']);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      'Usage: node scripts/server.mjs <start|stop> <dev|prod>',
    );
  });

  it('reports when no managed server is running', async () => {
    const result = await runServer(['stop', 'dev']);

    expect(result.code).toBe(0);
    expect(result.stdout.trim()).toBe(
      'No managed dev server is running for this project.',
    );
  });

  it('starts dev, refuses a second start, and stops through the socket', async () => {
    const server = startServer('dev');
    await server.ready();

    const second = await runServer(['start', 'dev']);
    expect(second.code).toBe(1);
    expect(second.stderr).toContain('A managed dev server is already running.');

    const stop = await runServer(['stop', 'dev']);
    expect(stop.code).toBe(0);
    expect(stop.stdout.trim()).toBe('Stopped dev server.');
    expect(await server.exited).toBe(0);
    expect(calls()).toEqual([['dev', '--port', '3000']]);
  });

  it('refuses to stop a server of the other mode', async () => {
    const server = startServer('dev');
    await server.ready();

    const wrong = await runServer(['stop', 'prod']);
    expect(wrong.code).toBe(1);
    expect(wrong.stdout.trim()).toBe(
      'Refused: the running server is dev. Use npm run stopDev.',
    );

    await runServer(['stop', 'dev']);
    expect(await server.exited).toBe(0);
  });

  it('runs the build before start in prod and honours PORT', async () => {
    env.PORT = '4321';
    const server = startServer('prod');
    await server.ready();
    await waitFor(() => calls().length === 2);
    expect(calls()).toEqual([['build'], ['start', '--port', '4321']]);

    const stop = await runServer(['stop', 'prod']);
    expect(stop.stdout.trim()).toBe('Stopped prod server.');
    expect(await server.exited).toBe(0);
  });

  it('does not start next when the prod build fails, and releases the control socket', async () => {
    env.STUB_BUILD_EXIT = '3';
    const server = startServer('prod');

    expect(await server.exited).toBe(3);
    expect(calls()).toEqual([['build']]);
    const after = await runServer(['stop', 'prod']);
    expect(after.code).toBe(0);
    expect(after.stdout.trim()).toBe(
      'No managed prod server is running for this project.',
    );
  });

  it('replaces a stale socket file left by a crashed server', async () => {
    await mkdir(path.dirname(socketPath()), { recursive: true, mode: 0o700 });
    await writeFile(socketPath(), '');

    const stop = await runServer(['stop', 'dev']);
    expect(stop.code).toBe(0);
    expect(stop.stdout.trim()).toBe(
      'No managed dev server is running for this project.',
    );
    expect(await exists(socketPath())).toBe(false);

    const server = startServer('dev');
    await server.ready();
    const stopAgain = await runServer(['stop', 'dev']);
    expect(stopAgain.stdout.trim()).toBe('Stopped dev server.');
    expect(await server.exited).toBe(0);
  });
});
