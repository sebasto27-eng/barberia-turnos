// Video moderno "Dos barberías" con locutor argentino (ElevenLabs), subtítulos palabra por palabra, efectos y música.
// Uso: node marketing/video8.js <carpeta con voz.mp3, words.json, sfx-*.mp3, musica.mp3>
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const A = process.argv[2];
const TMP = __dirname + '/.video-tmp', OUT = __dirname + '/altoque/video-dos-barberias-locutor.mp4';
const DUR = 32.5;
const TL = [
  [0.0, `big(["Dos barberías.", "<span class='grad'>El mismo sábado.</span>"], 170, 130, 1300)`, null],
  [0.35, `phone("phA", null, true); phone("phB", null, true)`, 'swoosh', .5],
  [2.8, `bigOut(); mood("bad"); tag("Barbería A · contesta cuando puede"); phone("phA", "none"); phone("phB", "rotateY(-30deg) translateX(900px) scale(.8)", false)`, 'swoosh', .55],
  [3.4, `msg("¿tenés turno hoy?", false, "21:58")`, 'notif', .5],
  [5.1, `notif("bad", "Mensajes · Juan", "¿y a las 6?", "ahora"); $("chatSt").textContent = "escribiendo…"`, 'vibra', .7],
  [5.6, `notif("bad", "Mensajes · Lucas", "¿estás?", "ahora")`, 'vibra', .6],
  [6.1, `notif("bad", "Mensajes · Franco", "¿cuánto sale el corte?", "ahora")`, 'vibra', .6],
  [6.6, `notif("bad", "Mensajes", "+12 mensajes sin leer", "ahora")`, 'vibra', .6],
  [7.4, `clearNotifs(); msg("", true, "22:41", "0:47")`, 'swoosh', .35],
  [8.5, `msg("", false, "22:55", "1:12")`, 'notif', .45],
  [9.5, `msg("tengo 15, 16:30 o 18", true, "23:20")`, 'notif', .4],
  [11.0, `notif("bad", "Mensajes · Juan", "bueno, dejá. Me voy a otro lado 👋", "23:41"); $("chatSt").textContent = "en línea"`, 'error', .6],
  [13.7, `clearNotifs(); mood("good"); tag("Barbería B · con Altoque", true); phone("phA", "rotateY(30deg) translateX(-900px) scale(.8)", false); phone("phB", "none", true)`, 'swoosh', .55],
  [14.7, `shot(2)`, 'swoosh', .3], [15.5, `shot(3)`, 'swoosh', .3], [16.2, `shot(4)`, null],
  [16.4, `notif("good", "Altoque · Turno nuevo", "Juan · Corte + barba · 15:00", "ahora")`, 'success', .55],
  [17.4, `notif("good", "Altoque · Turno nuevo", "Lucas · Corte · 16:00", "ahora")`, 'success', .45],
  [18.4, `notif("good", "Altoque · Turno nuevo", "Franco · Corte · 17:30", "ahora")`, 'success', .45],
  [19.4, `notif("good", "Altoque · Turno nuevo", "Diego · Barba · 18:30", "ahora")`, 'success', .45],
  [20.4, `notif("good", "Altoque · Turno nuevo", "Matías · Corte · 19:30", "ahora")`, 'success', .45],
  [21.55, `clearNotifs(); phone("phB", "translateY(200px) scale(.7)", false); tag(""); mood("bad"); card("cA", true); countTo("cAn", 40, 2600)`, 'swoosh', .5],
  [24.9, `mood("good"); card("cB", true)`, 'swoosh', .45],
  [25.3, `fillSlot(0)`, null], [25.5, `fillSlot(1)`, null], [25.7, `fillSlot(2)`, 'success', .4], [25.9, `fillSlot(3)`, null], [26.1, `fillSlot(4)`, null],
  [25.4, ``, 'riser', .5],
  [26.8, `card("cA", false); card("cB", false); mood(""); end()`, 'impact', .75],
  [27.7, `endShow("eT")`, null],
  [29.7, `endShow("eP")`, 'success', .45],
  [30.4, `endShow("eU")`, null],
].sort((a, b) => a[0] - b[0]);
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  fs.rmSync(TMP, { recursive: true, force: true });
  // ---- audio: voz + efectos + música que baja cuando habla el locutor ----
  const ins = [`-i "${A}/voz.mp3"`, `-i "${A}/musica.mp3"`], flt = [], fx = [];
  flt.push(`[0:a]aresample=44100,aformat=channel_layouts=stereo,adelay=0:all=1,asplit=2[voz][key]`);
  flt.push(`[1:a]aresample=44100,aformat=channel_layouts=stereo,volume=0.32,afade=t=out:st=${DUR - 2}:d=2[mus0]`);
  flt.push(`[mus0][key]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[mus]`);
  let n = 2;
  TL.filter(e => e[2]).forEach(([t, , s, v]) => { ins.push(`-i "${A}/sfx-${s}.mp3"`); flt.push(`[${n}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${v},adelay=${Math.round(t * 1000)}:all=1[s${n}]`); fx.push(`[s${n}]`); n++; });
  const WAV = TMP + '-audio.wav';
  execSync(`ffmpeg -y -loglevel error ${ins.join(' ')} -filter_complex "${flt.join(';')};[voz][mus]${fx.join('')}amix=inputs=${2 + fx.length}:normalize=0,apad,atrim=0:${DUR},loudnorm=I=-14:TP=-1.5:LRA=11[o]" -map "[o]" -ar 44100 "${WAV}"`);
  // ---- video ----
  const words = JSON.parse(fs.readFileSync(`${A}/words.json`, 'utf8'));
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
  const p = await ctx.newPage(); const t0 = Date.now();
  await p.goto('http://localhost:8765/marketing/video8.html'); await p.evaluate(() => document.fonts.ready); await wait(1200);
  await p.evaluate(w => startClock(w), words);
  const start = Date.now();
  for (const [t, js] of TL) { const ms = t * 1000 - (Date.now() - start); if (ms > 0) await wait(ms); if (js) await p.evaluate(js); }
  await wait(DUR * 1000 - (Date.now() - start) + 200);
  const ss = (start - t0) / 1000; const vp = await p.video().path(); await ctx.close(); await b.close();
  execSync(`ffmpeg -y -loglevel error -ss ${ss.toFixed(2)} -i "${vp}" -i "${WAV}" -t ${DUR} -map 0:v -map 1:a -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 22 -c:a aac -b:a 192k -movflags +faststart "${OUT}"`);
  fs.rmSync(TMP, { recursive: true, force: true }); fs.rmSync(WAV, { force: true });
  console.log('ok', OUT, (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
})();
