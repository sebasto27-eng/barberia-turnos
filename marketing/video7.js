// Video cómic "Dos barberías" con voz argentina (ElevenLabs) + efectos -> marketing/altoque/video-comic-dos-barberias.mp4
// Uso: node marketing/video7.js <carpeta con voz0..6.mp3 y sfx-*.mp3> <musica.wav>
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const A = process.argv[2], MUSIC = process.argv[3];
const TMP = __dirname + '/.video-tmp', OUT = __dirname + '/altoque/' + (process.env.OUTF || 'video-comic-dos-barberias.mp4');
const DUR = 30.5;
const VOZ = process.env.VOZ ? JSON.parse(process.env.VOZ) : [0.4, 2.8, 6.2, 12.4, 15.1, 19.9, 25.7];
const PREF = process.env.PREF || 'voz';
const OUTF = process.env.OUTF || 'video-comic-dos-barberias.mp4';
// [segundo, acción en la página, efecto de sonido, volumen]
const TL = [
  [0.0, `S.intro()`, 'whoosh', .5], [0.5, ``, 'boing', .55],
  [2.6, `S.a()`, 'whoosh', .5],
  [3.0, `S.snipA()`, 'tijera', .6],
  [3.8, `S.buzz(); S.msg("¿tenés turno hoy?", 470, 40, 1)`, 'buzz', .7],
  [4.5, `S.buzz(); S.msg("¿y a las 6?", 600, 150, 1)`, 'buzz', .6],
  [5.2, `S.msg("¿estás??", 640, 260, 1)`, 'pop', .6],
  [6.3, `S.grabPhone()`, 'pop', .4], [6.6, ``, 'tictac', .35],
  [7.2, `S.audio("0:47", 40, 60)`, 'pop', .55],
  [8.2, `S.audio("1:12", 60, 170)`, 'pop', .55],
  [9.0, `S.think()`, 'pop', .45],
  [10.3, `S.angry()`, 'puerta', .7],
  [10.9, `S.lost(1)`, 'fail', .55],
  [12.2, `S.b()`, 'whoosh', .5],
  [12.6, `S.snipB()`, 'tijera', .55],
  [15.6, `S.turno(0, "Turno nuevo · 15:30")`, 'ding', .55],
  [16.4, `S.turno(1, "Turno nuevo · 16:00")`, 'ding', .5],
  [17.2, `S.turno(2, "Turno nuevo · 17:30")`, 'ding', .5],
  [18.0, `S.turno(3, "Turno nuevo · 18:00")`, 'ding', .5],
  [18.8, `S.turno(4, "Turno nuevo · 19:00")`, 'ding', .5],
  [19.7, `S.compare()`, 'whoosh', .5],
  [20.4, `S.msgs(5)`, 'buzz', .45], [20.8, `S.msgs(12)`, null], [21.2, `S.msgs(21)`, null], [21.6, `S.msgs(30)`, null], [22.0, `S.msgs(36)`, null], [22.4, `S.msgs(40)`, 'fail', .35],
  [23.4, `S.full()`, 'caja', .7],
  [25.4, `S.end()`, 'whoosh', .5], [25.7, ``, 'boing', .55], [27.6, ``, 'ding', .5],
];
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  // ---- audio: voz + efectos + música bajita ----
  const ins = [], flt = []; let n = 0;
  const addIn = (file, at, vol) => { ins.push(`-i "${file}"`); const ms = Math.round(at * 1000); flt.push(`[${n}:a]aresample=44100,aformat=channel_layouts=mono,volume=${vol},adelay=${ms}:all=1[s${n}]`); n++; };
  VOZ.forEach((t, i) => addIn(`${A}/${PREF}${i}.mp3`, t, 1.0));
  TL.filter(e => e[2]).forEach(([t, , s, v]) => addIn(`${A}/sfx-${s}.mp3`, t, v));
  addIn(MUSIC, 0, 0.13);
  const mix = Array.from({ length: n }, (_, i) => `[s${i}]`).join('');
  const WAV = TMP + '-audio.wav';
  execSync(`ffmpeg -y -loglevel error ${ins.join(' ')} -filter_complex "${flt.join(';')};${mix}amix=inputs=${n}:normalize=0,apad,atrim=0:${DUR},loudnorm=I=-14:TP=-1.5:LRA=11[o]" -map "[o]" -ar 44100 "${WAV}"`);
  // ---- video ----
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto('http://localhost:8765/marketing/video7.html'); await p.evaluate(() => document.fonts.ready); await wait(900);
  const start = Date.now();
  for (const [t, js] of TL) { const ms = t * 1000 - (Date.now() - start); if (ms > 0) await wait(ms); if (js) await p.evaluate(js); }
  await wait(DUR * 1000 - (Date.now() - start) + 200);
  const ss = (start - t0) / 1000; const vp = await p.video().path(); await ctx.close(); await b.close();
  execSync(`ffmpeg -y -loglevel error -ss ${ss.toFixed(2)} -i "${vp}" -i "${WAV}" -t ${DUR} -map 0:v -map 1:a -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 24 -c:a aac -b:a 160k -movflags +faststart "${OUT}"`);
  fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(WAV, { force: true });
  console.log('ok', OUT, (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
})();
