// Rend une page HTML animée (window.setT(s)) en images PNG puis en MP4 (30 i/s, H.264, yuv420p).
// Usage : node outils/linkedin/render-video.mjs <page.html> <sortie.mp4> <durée_s> [images_de_contrôle_dir]
import path from 'path'; import fs from 'fs'; import os from 'os'; import { execFileSync } from 'child_process';
let pw; try { pw = await import('playwright'); } catch { pw = await import('/opt/node-tools/node_modules/playwright/index.mjs'); }
const [,, page, out, dur = '20', ctrl] = process.argv;
const fps = 30, n = Math.round(+dur * fps);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'frames-'));
const b = await pw.chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
await p.goto('file://' + path.resolve(page));
await p.evaluate(() => document.fonts.ready);
const el = await p.$('.slide');
for (let i = 0; i < n; i++) {
  await p.evaluate(t => window.setT(t), i / fps);
  await el.screenshot({ path: path.join(tmp, `f${String(i).padStart(4, '0')}.png`) });
}
await b.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(tmp, 'f%04d.png'),
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
if (ctrl) { fs.mkdirSync(ctrl, { recursive: true }); for (const s of [0, 3, 7, 10, 13.5, 18]) { const i = Math.min(n - 1, Math.round(s * fps)); fs.copyFileSync(path.join(tmp, `f${String(i).padStart(4, '0')}.png`), path.join(ctrl, `t${s}.png`)); } }
fs.rmSync(tmp, { recursive: true, force: true });
console.log('ok', out, n, 'images');
