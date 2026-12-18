#!/usr/bin/env node
/**
 * அறம் AI — one-command launcher
 *
 * Starts the Express backend (port 4000) and the Vite frontend (port 5173).
 * Spawns Node directly (no shell), so `npm start` works from a Windows Command
 * Prompt, PowerShell, Git Bash or any terminal without relying on cmd.exe or
 * the `concurrently` package.
 */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const frontendDir = path.join(root, 'frontend');
const backendDir = path.join(root, 'backend');
const isDev = process.argv.includes('--dev');

const children = [];
let shuttingDown = false;

function log(message) {
  console.log(`[அறம் AI] ${message}`);
}

function ensureFile(file, hint) {
  if (!fs.existsSync(file)) {
    console.error(`\n[அறம் AI] Missing ${path.relative(root, file)}.`);
    console.error(`[அறம் AI] ${hint}\n`);
    process.exit(1);
  }
}

function ensureBackendEnv() {
  const envFile = path.join(backendDir, '.env');
  const exampleFile = path.join(backendDir, '.env.example');
  if (!fs.existsSync(envFile) && fs.existsSync(exampleFile)) {
    fs.copyFileSync(exampleFile, envFile);
    log('Created backend/.env from .env.example — add your Supabase connection strings to it.');
  }
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32' && child.pid) {
    const taskkill = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
    spawnSync(taskkill, ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try { child.kill('SIGTERM'); } catch { /* already gone */ }
  }
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) killTree(child);
  process.exit(code);
}

function start(name, args, cwd) {
  log(`Starting ${name}...`);
  const child = spawn(process.execPath, args, {
    cwd,
    stdio: 'inherit',
    env: process.env,
  });

  child.on('error', (err) => {
    console.error(`[அறம் AI] Failed to start ${name}: ${err.message}`);
    shutdown(1);
  });

  child.on('exit', (code, signal) => {
    if (shuttingDown) return;
    log(`${name} stopped unexpectedly (${signal || `exit code ${code}`}).`);
    shutdown(code || 1);
  });

  children.push(child);
  return child;
}

process.on('SIGINT', () => {
  log('Shutting down...');
  shutdown(0);
});
process.on('SIGTERM', () => {
  log('Shutting down...');
  shutdown(0);
});

// ── Preflight checks ─────────────────────────────────────────────────────────
const viteBin = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js');
const nodemonBin = path.join(backendDir, 'node_modules', 'nodemon', 'bin', 'nodemon.js');

ensureFile(viteBin, 'Frontend dependencies are missing. Run: cd frontend && npm install');
ensureFile(path.join(backendDir, 'src', 'server.js'), 'Backend source files are missing.');
if (isDev) {
  ensureFile(nodemonBin, 'Backend dependencies are missing. Run: cd backend && npm install');
} else {
  ensureFile(
    path.join(backendDir, 'node_modules', 'express', 'index.js'),
    'Backend dependencies are missing. Run: cd backend && npm install'
  );
}
ensureBackendEnv();

// ── Launch both servers ──────────────────────────────────────────────────────
const backendArgs = isDev ? [nodemonBin, 'src/server.js'] : ['src/server.js'];
start(`backend (${isDev ? 'nodemon' : 'node'})`, backendArgs, backendDir);
start('frontend (vite)', [viteBin, '--port', '5173'], frontendDir);

log('Backend  → http://localhost:4000');
log('Frontend → http://localhost:5173');
log('Press Ctrl+C to stop both servers.');
