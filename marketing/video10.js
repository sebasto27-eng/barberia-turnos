// Reel "Todos los rubros" con voz de Sol (ElevenLabs) -> marketing/altoque/todos-los-rubros/reel-todos-los-rubros.mp4
// Uso: node marketing/video10.js <carpeta con voz-<locutor>.mp3, starts-<locutor>.json, musica.mp3 y sfx-*.mp3> <locutor>
// La voz es una sola toma; starts-<locutor>.json = inicio de cada frase (segundos) + final.
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const A = process.argv[2], TMP = __dirname + '/.video-tmp';
const VOZ = process.argv[3] || 'carlos';
const ST = JSON.parse(fs.readFileSync(`${A}/starts-${VOZ}.json`, 'utf8'));
const R = 'capturas/rubros/';
const ph = (k, n) => `${R}${k}/celu-app-${n}.png`;
const SC = [
  { ev: [[-.3, `bg("barberia"); title("¿Barbería?"); phone("${ph('barberia', '1-inicio')}")`, 'pluck', .35], [0, `cap("¿Tenés una barbería?")`]], gap: .15 },
  { ev: [[-.15, `bg("peluqueria"); title("¿Peluquería?"); phone("${ph('peluqueria', '1-inicio')}")`, 'pluck', .35], [0, `cap("¿Una peluquería?")`]], gap: .15 },
  { ev: [[-.1, `bg("unas"); title("¿Uñas?"); phone("${ph('unas', '1-inicio')}")`, 'pluck', .3], [0, `cap("¿Hacés uñas, estética o masajes?")`],
         [.95, `bg("estetica"); title("¿Estética?"); phone("${ph('estetica', '1-inicio')}")`, 'pluck', .3],
         [1.75, `bg("masajes"); title("¿Masajes?"); phone("${ph('masajes', '1-inicio')}")`, 'pluck', .3]], gap: .35 },
  { ev: [[-.2, `bg("unas"); title("<small>Tus clientes reservan solos</small>en <em>4 toques</em>"); phone("${ph('unas', '2-servicio')}"); steps(0)`, 'pluck2', .4],
         [0, `cap("Con Altoque, tus clientes sacan turno solos, en cuatro toques.")`],
         [1.6, `swap("${ph('unas', '3-profesional')}"); steps(1)`, 'notif', .18], [2.3, `swap("${ph('unas', '4-dia-y-horario')}"); steps(2)`, 'notif', .18],
         [3.0, `swap("${ph('unas', '6-reservado')}"); steps(3)`, 'success', .3]], gap: .25 },
  { ev: [[0, `title("Te llega por<br><em>WhatsApp</em>"); cap("Y a vos te llega cada turno por WhatsApp."); document.getElementById('steps').style.opacity=0`], [.55, `wa()`, 'notif', .5]], gap: .4 },
  { ev: [[-.25, `end()`, 'pluck', .35], [0, `cap("Probalo gratis el primer mes · altoqueturnos.click")`]], after: [['success', .3, .1]] },
];
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  fs.rmSync(TMP, { recursive: true, force: true });
  const T0 = 0.5, tl = [], audio = [[`${A}/voz-${VOZ}.mp3`, T0, 1.0]];
  SC.forEach((sc, i) => {
    const t = T0 + ST[i];
    sc.ev.forEach(([o, js, s, v]) => tl.push([Math.max(0, t + o), js, s, v]));
    (sc.after || []).forEach(([s, v, o]) => tl.push([T0 + ST[i + 1] + o, '', s, v]));
  });
  const t = T0 + ST[ST.length - 1];
  const dur = +(t + 1.8).toFixed(2);
  tl.sort((x, y) => x[0] - y[0]);
  tl.filter(e => e[2]).forEach(([tt, , s, v]) => audio.push([`${A}/sfx-${s}.mp3`, tt, v]));
  const ins = audio.map(a => `-i "${a[0]}"`).join(' ') + ` -stream_loop -1 -i "${A}/musica.mp3"`;
  const M = audio.length;
  const flt = audio.map((a, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${a[2]},adelay=${Math.round(a[1] * 1000)}:all=1[s${i}]`).join(';');
  const voices = audio.map((a, i) => a[0].includes('/voz-') ? i : -1).filter(i => i >= 0);
  const WAV = TMP + '-a.wav';
  const fg = `${flt};${voices.map(i => `[s${i}]`).join('')}amix=inputs=${voices.length}:normalize=0,asplit=2[vo][sc];` +
    `[${M}:a]aresample=44100,aformat=channel_layouts=stereo,volume=0.22,atrim=0:${dur},afade=t=out:st=${dur - 1.5}:d=1.5[mu];[mu][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[md];` +
    `[vo][md]${audio.map((_, i) => voices.includes(i) ? '' : `[s${i}]`).join('')}amix=inputs=${2 + M - voices.length}:normalize=0,apad,atrim=0:${dur},loudnorm=I=-14:TP=-1.5[o]`;
  execSync(`ffmpeg -y -loglevel error ${ins} -filter_complex "${fg}" -map "[o]" -ar 44100 "${WAV}"`);
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto('http://localhost:8765/marketing/video10.html'); await p.evaluate(() => document.fonts.ready); await wait(1500);
  const start = Date.now();
  for (const [tt, js] of tl) { const ms = tt * 1000 - (Date.now() - start); if (ms > 0) await wait(ms); if (js) await p.evaluate(js); }
  await wait(dur * 1000 - (Date.now() - start) + 200);
  const ss = (start - t0) / 1000; const vp = await p.video().path(); await ctx.close();
  const DIR = `${__dirname}/altoque/todos-los-rubros`; fs.mkdirSync(DIR, { recursive: true });
  const OUT = `${DIR}/reel-todos-los-rubros-${VOZ}.mp4`;
  execSync(`ffmpeg -y -loglevel error -ss ${ss.toFixed(2)} -i "${vp}" -i "${WAV}" -t ${dur} -map 0:v -map 1:a -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 22 -c:a aac -b:a 160k -movflags +faststart "${OUT}"`);
  fs.rmSync(WAV, { force: true }); fs.rmSync(TMP, { recursive: true, force: true });
  console.log('ok', dur + 's', (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
  await b.close();
})();
