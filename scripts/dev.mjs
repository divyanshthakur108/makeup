// Runs the API and the website together: `npm run dev`. Ctrl+C stops both.
import { spawn } from 'node:child_process';

const jobs = [
  ['api', 'npm run dev -w backend', '\x1b[36m'],
  ['web', 'npm run dev -w frontend', '\x1b[35m'],
];
const children = jobs.map(([name, cmd, color]) => {
  const child = spawn(cmd, { shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const tag = `${color}[${name}]\x1b[0m `;
  for (const stream of [child.stdout, child.stderr]) {
    let buf = '';
    stream.on('data', (d) => {
      buf += d;
      const lines = buf.split(/\r?\n/);
      buf = lines.pop();
      for (const l of lines) if (l.trim()) console.log(tag + l);
    });
  }
  child.on('exit', (code) => { console.log(`${tag}exited (${code})`); stop(code ?? 0); });
  return child;
});

let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) {
    if (c.exitCode !== null) continue;
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' });
    else c.kill('SIGTERM');
  }
  setTimeout(() => process.exit(code), 500);
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
