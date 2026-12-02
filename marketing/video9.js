// 3 reels cortos tipo meme / POV -> marketing/altoque/meme-*.mp4   Uso: node marketing/video9.js <carpeta sfx>
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const A = process.argv[2], TMP = __dirname + '/.video-tmp';
const PL = (t) => `punch(\`${t}\`)`;
const MEMES = {
  'meme-1-medianoche': { dur: 8.5, tl: [
    [0.0, `cap("POV: son las 23:58<br>y estás por dormir 😴"); clock("23:58", "viernes")`, null],
    [1.6, `notif("Mensajes · Juan", "¿mañana tenés lugar? 🙏", 1000)`, 'vibra', .8],
    [2.6, `notif("Mensajes · Juan", "¿estás? 👀", 1190)`, 'vibra', .8],
    [3.4, `cap("tu cara:"); emo("🫠")`, 'boom', .8],
    [5.0, PL(`<div class="lg">Altoque</div><h2>Que reserven <em>solos</em>.<br>Vos dormí.</h2><span class="u">1er mes gratis · altoqueturnos.click</span>`), 'swoosh', .6],
    [5.3, ``, 'alivio', .7]] },
  'meme-2-audio': { dur: 9, tl: [
    [0.0, `cap("POV: un cliente te pide<br>turno con un audio de…")`, null],
    [1.2, `aud("4:12")`, 'notif', .7],
    [2.2, `play(); cap("…4 minutos y 12 segundos 💀")`, 'tic', .6],
    [4.5, `emo("💀")`, 'scratch', .8],
    [5.6, PL(`<h2>Con Altoque:<br><em>4 toques</em> y listo.</h2><div class="ph"><img src="capturas/normal/app-6-reservado.png"></div><span class="u">altoqueturnos.click</span>`), 'success', .7]] },
  'meme-3-sabado': { dur: 9, tl: [
    [0.0, `cap("Nadie:<br>El cliente un sábado a las 7 AM:")`, null],
    [1.4, `m("estás?", "07:01")`, 'vibra', .7], [1.9, `m("estás??", "07:01")`, 'vibra', .7], [2.4, `m("hola??", "07:02")`, 'vibra', .7],
    [2.9, `m("abrís hoy?", "07:02")`, 'vibra', .7], [3.4, `m("me cortás a las 9?", "07:03")`, 'vibra', .7],
    [4.2, `cap("vos, durmiendo:"); emo("😴")`, 'sting', .7],
    [5.2, PL(`<div class="lg">Altoque</div><h2>Mientras dormías:</h2><div class="list"><div>09:00 · Juan</div><div>09:30 · Lucas</div><div>10:00 · Franco</div><div>11:00 · Diego</div></div><span class="u">1er mes gratis · altoqueturnos.click</span>`), 'swoosh', .6],
    [5.7, `li(0)`, 'success', .55], [6.0, `li(1)`, null], [6.3, `li(2)`, null], [6.6, `li(3)`, 'success', .5]] },
};
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  for (const [name, { dur, tl }] of Object.entries(MEMES)) {
    fs.rmSync(TMP, { recursive: true, force: true });
    const ins = [], flt = []; let n = 0;
    tl.filter(e => e[2]).forEach(([t, , s, v]) => { ins.push(`-i "${A}/sfx-${s}.mp3"`); flt.push(`[${n}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${v},adelay=${Math.round(t * 1000)}:all=1[s${n}]`); n++; });
    const WAV = TMP + '-a.wav';
    execSync(`ffmpeg -y -loglevel error ${ins.join(' ')} -filter_complex "${flt.join(';')};${Array.from({ length: n }, (_, i) => `[s${i}]`).join('')}amix=inputs=${n}:normalize=0,apad,atrim=0:${dur},loudnorm=I=-14:TP=-1.5[o]" -map "[o]" -ar 44100 "${WAV}"`);
    const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
    const p = await ctx.newPage(); const t0 = Date.now();
    await p.goto('http://localhost:8765/marketing/video9.html'); await p.evaluate(() => document.fonts.ready); await wait(900);
    const start = Date.now();
    for (const [t, js] of tl) { const ms = t * 1000 - (Date.now() - start); if (ms > 0) await wait(ms); if (js) await p.evaluate(js); }
    await wait(dur * 1000 - (Date.now() - start) + 200);
    const ss = (start - t0) / 1000; const vp = await p.video().path(); await ctx.close();
    const OUT = `${__dirname}/altoque/${name}.mp4`;
    execSync(`ffmpeg -y -loglevel error -ss ${ss.toFixed(2)} -i "${vp}" -i "${WAV}" -t ${dur} -map 0:v -map 1:a -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 23 -c:a aac -b:a 160k -movflags +faststart "${OUT}"`);
    fs.rmSync(WAV, { force: true }); console.log('ok', name, (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
  }
  fs.rmSync(TMP, { recursive: true, force: true }); await b.close();
})();
