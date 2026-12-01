// Video "texto + timbre" (≈18 s): textos animados con campanita suave -> marketing/altoque/video-timbre.mp4
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const TMP = __dirname + '/.video-tmp', OUT = __dirname + '/altoque/video-sonido-suave.mp4', WAV = __dirname + '/.video-tmp-bells.wav';
const DUR = 18;
// [segundo, acción, sonido]  b = timbre, s = timbre chico, t = toque, end = cierre
const TL = [
  [0.3, `notif(true)`, 'n'],
  [1.1, `step(1); say("Estás cortando…", 880)`, 'b'],
  [2.4, `say("Y el celu [[no para.]]", 880)`, 'b'],
  [2.9, `badge(2)`, null], [3.3, `badge(3)`, null], [3.7, `badge(4)`, null],
  [4.5, `step(2); notif(false); chip("¿hoy a las 7?", 520, 1300, -3)`, 's'],
  [4.9, `chip("¿cuánto el corte?", 90, 1420, 2)`, 's'],
  [5.3, `chip("¿estás?", 680, 1530, 4)`, 's'],
  [5.7, `chip("¿y con Tomi?", 200, 1610, -2)`, 's'],
  [6.0, `say("Cada mensaje sin {{respuesta}}…", 760)`, 'b'],
  [7.6, `say("es un cliente que [[se va a otra silla.]]", 760)`, 'b'],
  [9.7, `step(3); chipsOut(); clearText(); say("Con Altoque [[reserva solo,]] al toque.", 300)`, 'b'],
  [10.4, `card(true)`, 's'],
  [11.8, `tapPick()`, 't'],
  [12.3, `ok()`, 'ok'],
  [13.0, `wa()`, 'n'],
  [14.6, `step(4); end()`, 'end'],
];
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  execSync(`python3 "${__dirname}/sonidos.py" "${WAV}" ${DUR} '${JSON.stringify(TL.filter(e => e[2]).map(e => [e[0], e[2]]))}'`);
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto('http://localhost:8765/marketing/video6.html'); await p.evaluate(() => document.fonts.ready); await wait(900);
  const start = Date.now();
  for (const [t, js] of TL) { const ms = t * 1000 - (Date.now() - start); if (ms > 0) await wait(ms); await p.evaluate(js); }
  await wait(DUR * 1000 - (Date.now() - start) + 200);
  const ss = (start - t0) / 1000;
  const vp = await p.video().path(); await ctx.close(); await b.close();
  execSync(`ffmpeg -y -loglevel error -ss ${ss.toFixed(2)} -i "${vp}" -i "${WAV}" -t ${DUR} -map 0:v -map 1:a -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 25 -c:a aac -b:a 128k -movflags +faststart "${OUT}"`);
  fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(WAV, { force: true });
  console.log('ok', OUT, (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
})();
