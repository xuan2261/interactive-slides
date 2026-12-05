#!/usr/bin/env node
/**
 * run_py.mjs — Cross-platform Python >=3.10 launcher (Windows / macOS / Linux).
 *
 * Discovery order:
 *   1. process.env.PYTHON
 *   2. Local virtual environment (.venv/Scripts/python.exe, .venv/bin/python)
 *   3. Windows: `py -3`, then `python`, then `python3` (skipping Microsoft Store WindowsApps stubs)
 *      POSIX:   `python3`, then `python`
 *
 * Usage:
 *   node scripts/run_py.mjs <python-args...>
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

const WINDOWS_APP_STUB_RE = /[\\/]WindowsApps[\\/]/i;

export function isWindowsStoreStub(cmdPath, platform = process.platform) {
  return platform === 'win32' && WINDOWS_APP_STUB_RE.test(String(cmdPath || ''));
}

function probePython(cmd, prefixArgs = [], platform = process.platform) {
  if (!cmd || isWindowsStoreStub(cmd, platform)) return null;
  try {
    const res = spawnSync(
      cmd,
      [
        ...prefixArgs,
        '-c',
        'import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}"); print(sys.executable)'
      ],
      {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
        timeout: 10_000
      }
    );
    if (res.error || res.status !== 0) return null;
    const lines = String(res.stdout || '').trim().split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (lines.length < 1) return null;
    const m = lines[0].match(/^(\d+)\.(\d+)$/);
    if (!m) return null;
    const major = parseInt(m[1], 10);
    const minor = parseInt(m[2], 10);
    if (major < 3 || (major === 3 && minor < 10)) return null;
    const exePath = lines[1] || cmd;
    if (isWindowsStoreStub(exePath, platform)) return null;
    return { cmd, prefixArgs, version: `${major}.${minor}`, executable: exePath };
  } catch {
    return null;
  }
}

/**
 * Locate a real Python >=3.10 interpreter across platforms.
 * @returns {{ cmd: string, prefixArgs: string[], version: string, executable: string } | null}
 */
export function findPython(options = {}) {
  const platform = options.platform || process.platform;
  const { env = process.env, cwd = process.cwd() } = options;
  const candidates = [];
  const seen = new Set();

  const add = (cmd, prefixArgs = [], mustExist = false) => {
    if (!cmd) return;
    if (mustExist && !fs.existsSync(cmd)) return;
    const key = `${cmd}\0${prefixArgs.join('\0')}`;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ cmd, prefixArgs });
  };

  // 1. Explicit environment override
  if (env.PYTHON && env.PYTHON.trim()) {
    add(env.PYTHON.trim(), []);
  }

  // 2. Local virtualenvs (project root + cwd)
  const roots = Array.from(new Set([PROJECT_ROOT, path.resolve(cwd)]));
  for (const root of roots) {
    if (platform === 'win32') {
      add(path.join(root, '.venv', 'Scripts', 'python.exe'), [], true);
      add(path.join(root, '.venv', 'bin', 'python'), [], true);
    } else {
      add(path.join(root, '.venv', 'bin', 'python'), [], true);
      add(path.join(root, '.venv', 'bin', 'python3'), [], true);
      add(path.join(root, '.venv', 'Scripts', 'python.exe'), [], true);
    }
  }

  // 3. System interpreters
  if (platform === 'win32') {
    add('py', ['-3']);
    add('python', []);
    add('python3', []);
  } else {
    add('python3', []);
    add('python', []);
  }

  for (const cand of candidates) {
    const found = probePython(cand.cmd, cand.prefixArgs, platform);
    if (found) return found;
  }
  return null;
}

function runCli() {
  const args = process.argv.slice(2);
  const py = findPython();
  if (!py) {
    console.error(
      'ERROR: Could not find a Python >=3.10 interpreter.\n' +
      '  - Install Python 3.10+ (or create .venv and run `pip install -r requirements.txt`),\n' +
      '  - Or set the PYTHON environment variable to your python executable.'
    );
    process.exit(1);
  }

  const res = spawnSync(py.cmd, [...py.prefixArgs, ...args], {
    stdio: 'inherit'
  });

  if (res.error) {
    console.error(`ERROR: Failed to launch ${py.cmd}: ${res.error.message}`);
    process.exit(1);
  }
  if (res.signal) {
    process.exit(1);
  }
  process.exit(res.status ?? 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  runCli();
}
