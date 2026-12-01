// Historia corta (≈14 s, estilo neón) -> marketing/altoque/historia-video-corto.mp4
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const TMP = __dirname + '/.video-tmp', OUT = __dirname + '/altoque/historia-video-corto.mp4';
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto('http://localhost:8765/marketing/video4.html'); await p.evaluate(() => document.fonts.ready); await wait(800);
  const start = (Date.now() - t0) / 1000;
  await p.evaluate(() => scene(1)); await wait(1500);
  await p.evaluate(() => strike()); await wait(1400);
  await p.evaluate(() => scene(2)); await wait(2800);
  await p.evaluate(() => scene(3)); await wait(4200);
  await p.evaluate(() => scene(4)); await wait(3800);
  const dur = (Date.now() - t0) / 1000 - start;
  const vp = await p.video().path(); await ctx.close(); await b.close();
  execSync(`ffmpeg -y -loglevel error -ss ${(start + 0.1).toFixed(2)} -i "${vp}" -t ${dur.toFixed(2)} -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 27 -movflags +faststart "${OUT}"`);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('ok', OUT, dur.toFixed(1) + 's', (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
})();
