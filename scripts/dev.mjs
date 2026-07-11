import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';

const processes = [
  {
    name: 'api',
    command: process.execPath,
    args: ['server/index.js'],
  },
  {
    name: 'web',
    command: isWindows ? 'cmd.exe' : 'npm',
    args: isWindows ? ['/d', '/s', '/c', 'npm run dev:frontend'] : ['run', 'dev:frontend'],
  },
];

const children = [];

for (const { name, command, args } of processes) {
  const child = spawn(command, args, {
    cwd: process.cwd(),
    env: process.env,
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout.on('data', (chunk) => process.stdout.write(`[${name}] ${chunk}`));
  child.stderr.on('data', (chunk) => process.stderr.write(`[${name}] ${chunk}`));
  child.on('exit', (code) => {
    if (code && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
      shutdown();
    }
  });
  child.on('error', (error) => {
    console.error(`[${name}] failed to start: ${error.message}`);
    shutdown();
  });

  children.push(child);
}

function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
}

process.on('SIGINT', () => {
  shutdown();
  process.exit(0);
});

process.on('SIGTERM', () => {
  shutdown();
  process.exit(0);
});
