// @vitest-environment node
import { execFile } from 'node:child_process';
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const execFileAsync = promisify(execFile);
const repoScript = fileURLToPath(
  new URL('../../scripts/copy-starter.mjs', import.meta.url),
);

let tmp;
let source;

async function write(file, content) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, content);
}

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

async function copyStarter(args) {
  try {
    const { stdout, stderr } = await execFileAsync(
      process.execPath,
      [path.join(source, 'scripts/copy-starter.mjs'), ...args],
      { cwd: tmp, timeout: 30_000 },
    );
    return { code: 0, stdout, stderr };
  } catch (error) {
    return { code: error.code, stdout: error.stdout, stderr: error.stderr };
  }
}

beforeEach(async () => {
  tmp = await mkdtemp(path.join(os.tmpdir(), 'copy-starter-'));
  source = path.join(tmp, 'starter');
  await write(
    path.join(source, 'scripts/copy-starter.mjs'),
    await readFile(repoScript, 'utf8'),
  );
  await write(
    path.join(source, 'src/core/config/product.ts'),
    "export const product = {\n  name: 'Web Starter',\n};\n",
  );
  await write(
    path.join(source, 'package.json'),
    `${JSON.stringify({ name: 'web-starter', version: '0.1.0' }, null, 2)}\n`,
  );
  await write(
    path.join(source, 'package-lock.json'),
    `${JSON.stringify({ name: 'web-starter', lockfileVersion: 3, packages: { '': { name: 'web-starter' } } }, null, 2)}\n`,
  );
  await write(path.join(source, 'README.md'), '# Starter\n');
  await write(path.join(source, 'docs/GUIDE.md'), '# Guide\n');
  await write(path.join(source, '.github/workflows/ci.yml'), 'name: ci\n');
  await write(path.join(source, '.env.example'), 'EXAMPLE=1\n');
  await write(path.join(source, '.env.local'), 'API_KEY=secret\n');
  await write(path.join(source, '.DS_Store'), '');
  await write(path.join(source, '.git/HEAD'), 'ref: refs/heads/main\n');
  await write(path.join(source, 'node_modules/left-pad/index.js'), '1;\n');
  await write(path.join(source, 'notes.txt'), 'not on the allowlist\n');
  await write(path.join(tmp, 'outside.txt'), 'outside\n');
  // An allowlisted name that is a symlink must be skipped, not followed.
  await symlink(path.join(tmp, 'outside.txt'), path.join(source, 'public'));
});

afterEach(async () => {
  await rm(tmp, { recursive: true, force: true });
});

describe('scripts/copy-starter.mjs', () => {
  it('copies the allowlisted files and renames the package', async () => {
    const dest = path.join(tmp, 'out', 'My App');

    const result = await copyStarter([dest]);

    expect(result.code).toBe(0);
    expect(result.stdout).toContain('package name my-app');
    const pkg = JSON.parse(
      await readFile(path.join(dest, 'package.json'), 'utf8'),
    );
    expect(pkg.name).toBe('my-app');
    const lock = JSON.parse(
      await readFile(path.join(dest, 'package-lock.json'), 'utf8'),
    );
    expect(lock.name).toBe('my-app');
    expect(lock.packages[''].name).toBe('my-app');
    expect(
      await readFile(path.join(dest, 'src/core/config/product.ts'), 'utf8'),
    ).toContain("name: 'My App'");
    expect(
      await readFile(path.join(dest, 'docs/PROJECT_CONTEXT.md'), 'utf8'),
    ).toMatch(/^# My App project context/);
    for (const file of [
      'README.md',
      'docs/GUIDE.md',
      '.github/workflows/ci.yml',
      '.env.example',
    ]) {
      expect(await exists(path.join(dest, file)), file).toBe(true);
    }
  });

  it('leaves out secrets, git data, dependencies, symlinks and unlisted files', async () => {
    const dest = path.join(tmp, 'out', 'clean-copy');

    const result = await copyStarter([dest]);

    expect(result.code).toBe(0);
    for (const file of [
      '.env.local',
      '.DS_Store',
      '.git',
      'node_modules',
      'notes.txt',
      'public',
    ]) {
      expect(await exists(path.join(dest, file)), file).toBe(false);
    }
  });

  it('uses the package name argument over the folder name', async () => {
    const dest = path.join(tmp, 'out', 'Ignored Folder');

    const result = await copyStarter([dest, 'custom-name']);

    expect(result.code).toBe(0);
    const pkg = JSON.parse(
      await readFile(path.join(dest, 'package.json'), 'utf8'),
    );
    expect(pkg.name).toBe('custom-name');
    expect(
      await readFile(path.join(dest, 'src/core/config/product.ts'), 'utf8'),
    ).toContain("name: 'Custom Name'");
  });

  it('prints usage and writes nothing when no destination is given', async () => {
    const result = await copyStarter([]);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('Usage: npm run starter:copy');
  });

  it('rejects a package name that is not lowercase letters, digits and hyphens', async () => {
    const dest = path.join(tmp, 'out', 'Bad.Name');

    const result = await copyStarter([dest]);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('Use a lowercase package name');
    expect(await exists(dest)).toBe(false);
  });

  it('rejects a package name that starts with a digit', async () => {
    const dest = path.join(tmp, 'out', 'app');

    const result = await copyStarter([dest, '1app']);

    expect(result.code).toBe(1);
    expect(await exists(dest)).toBe(false);
  });

  it('rejects a destination inside the starter folder', async () => {
    const dest = path.join(source, 'nested-copy');

    const result = await copyStarter([dest]);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      'Destination must be outside the starter folder.',
    );
    expect(await exists(dest)).toBe(false);
  });

  it('rejects the starter folder itself as destination', async () => {
    const result = await copyStarter([source]);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      'Destination must be outside the starter folder.',
    );
    expect(await exists(path.join(source, 'package.json'))).toBe(true);
  });

  it('refuses an existing destination and leaves its files unchanged', async () => {
    const dest = path.join(tmp, 'out', 'existing');
    await write(path.join(dest, 'keep.txt'), 'mine\n');

    const result = await copyStarter([dest]);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      'Destination already exists. Choose a new folder; no files were changed.',
    );
    expect(await readFile(path.join(dest, 'keep.txt'), 'utf8')).toBe('mine\n');
    expect(await exists(path.join(dest, 'package.json'))).toBe(false);
  });

  it('fails with a non-zero exit when the product config is missing', async () => {
    await rm(path.join(source, 'src/core/config/product.ts'));
    const dest = path.join(tmp, 'out', 'no-product');

    const result = await copyStarter([dest]);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('ENOENT');
  });
});
