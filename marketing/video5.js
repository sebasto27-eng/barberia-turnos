// Video "modo difícil" (arcade, 20 s) con música 8-bit -> marketing/altoque/video-modo-dificil.mp4
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const TMP = __dirname + '/.video-tmp', OUT = __dirname + '/altoque/video-modo-dificil.mp4';
const AUDIO = process.argv[2];
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto('http://localhost:8765/marketing/video5.html'); await p.evaluate(() => document.fonts.ready); await wait(900);
  const start = (Date.now() - t0) / 1000;
  await p.evaluate(() => start());
  await wait(20200);
  const vp = await p.video().path(); await ctx.close(); await b.close();
  execSync(`ffmpeg -y -loglevel error -ss ${start.toFixed(2)} -i "${vp}" -i "${AUDIO}" -t 20 -map 0:v -map 1:a -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 24 -c:a aac -b:a 128k -movflags +faststart "${OUT}"`);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log('ok', OUT, (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
})();
