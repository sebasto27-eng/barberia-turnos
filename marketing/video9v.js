// Reels meme con narración cómica (voz "Agus", ElevenLabs) sincronizada -> marketing/altoque/meme-*-voz.mp4
// Uso: node marketing/video9v.js <carpeta con <meme>-v<i>.mp3, duraciones.json y sfx-*.mp3>
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const A = process.argv[2], TMP = __dirname + '/.video-tmp';
const DUR = JSON.parse(fs.readFileSync(A + '/duraciones.json', 'utf8'));
const PL = t => `punch(\`${t}\`)`;
// por cada frase de la voz: eventos [desplazamiento, js, sfx, volumen]; gap = pausa después de la frase
const MEMES = {
  'meme-1-medianoche': [
    { ev: [[0, `cap("POV: son las 23:58<br>y estás por dormir 😴"); clock("23:58", "viernes")`]] },
    { ev: [[0, `notif("Mensajes · Juan", "¿mañana tenés lugar? 🙏", 1000)`, 'vibra', .5]] },
    { ev: [[0, `notif("Mensajes · Juan", "¿estás? 👀", 1190)`, 'vibra', .5]], gap: .5 },
    { ev: [[0, `cap("tu cara:"); emo("🫠")`, 'boom', .55]], gap: .7 },
    { ev: [[0, PL(`<div class="lg">Altoque</div><h2>Que reserven <em>solos</em>.<br>Vos dormí.</h2><span class="u">1er mes gratis · altoqueturnos.click</span>`), 'swoosh', .4]], after: [['alivio', .45, .15]] },
  ],
  'meme-2-audio': [
    { ev: [[0, `cap("POV: un cliente te pide<br>turno con un audio de…")`], [1.0, `aud("4:12")`, 'notif', .4]] },
    { ev: [[0, `play(); cap("…4 minutos y 12 segundos 💀")`, 'tic', .35]], gap: .4 },
    { ev: [[0, `emo("💀")`, 'scratch', .5]], gap: .5 },
    { ev: [[0, PL(`<h2>Con Altoque:<br><em>4 toques</em> y listo.</h2><div class="ph"><img src="capturas/normal/app-6-reservado.png"></div><span class="u">altoqueturnos.click</span>`), 'success', .4]] },
  ],
  'meme-3-sabado': [
    { ev: [[0, `cap("Nadie:<br>El cliente un sábado a las 7 AM:")`]] },
    { ev: [[0, `m("estás?", "07:01")`, 'vibra', .35], [.65, `m("estás??", "07:01")`, 'vibra', .35], [1.3, `m("hola??", "07:02")`, 'vibra', .35], [1.95, `m("abrís hoy?", "07:02")`, 'vibra', .35], [2.5, `m("me cortás a las 9?", "07:03")`, 'vibra', .35]], gap: .4 },
    { ev: [[0, `cap("vos, durmiendo:"); emo("😴")`, 'sting', .45]], gap: .4 },
    { ev: [[0, PL(`<div class="lg">Altoque</div><h2>Mientras dormías:</h2><div class="list"><div>09:00 · Juan</div><div>09:30 · Lucas</div><div>10:00 · Franco</div><div>11:00 · Diego</div></div><span class="u">1er mes gratis · altoqueturnos.click</span>`), 'swoosh', .4], [.6, `li(0)`, 'success', .35], [1.0, `li(1)`], [1.4, `li(2)`], [1.8, `li(3)`, 'success', .35]] },
  ],
};
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  for (const [name, scenes] of Object.entries(MEMES)) {
    fs.rmSync(TMP, { recursive: true, force: true });
    // línea de tiempo según la duración real de cada frase
    let t = 0.25; const tl = [], audio = [];
    scenes.forEach((sc, i) => {
      const d = DUR[name][i]; audio.push([`${A}/${name}-v${i}.mp3`, t, 1.0]);
      sc.ev.forEach(([o, js, s, v]) => tl.push([t + o, js, s, v]));
      (sc.after || []).forEach(([s, v, o]) => tl.push([t + d + o, '', s, v]));
      t += d + (sc.gap ?? .3);
    });
    const dur = +(t + 1.6).toFixed(2);
    tl.sort((x, y) => x[0] - y[0]);
    tl.filter(e => e[2]).forEach(([tt, , s, v]) => audio.push([`${A}/sfx-${s}.mp3`, tt, v]));
    const ins = audio.map(a => `-i "${a[0]}"`).join(' ');
    const flt = audio.map((a, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${a[2]},adelay=${Math.round(a[1] * 1000)}:all=1[s${i}]`).join(';');
    const WAV = TMP + '-a.wav';
    execSync(`ffmpeg -y -loglevel error ${ins} -filter_complex "${flt};${audio.map((_, i) => `[s${i}]`).join('')}amix=inputs=${audio.length}:normalize=0,apad,atrim=0:${dur},loudnorm=I=-14:TP=-1.5[o]" -map "[o]" -ar 44100 "${WAV}"`);
    const ctx = await b.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: TMP, size: { width: 1080, height: 1920 } } });
    const p = await ctx.newPage(); const t0 = Date.now();
    await p.goto('http://localhost:8765/marketing/video9.html'); await p.evaluate(() => document.fonts.ready); await wait(900);
    const start = Date.now();
    for (const [tt, js] of tl) { const ms = tt * 1000 - (Date.now() - start); if (ms > 0) await wait(ms); if (js) await p.evaluate(js); }
    await wait(dur * 1000 - (Date.now() - start) + 200);
    const ss = (start - t0) / 1000; const vp = await p.video().path(); await ctx.close();
    const OUT = `${__dirname}/altoque/${name}-voz.mp4`;
    execSync(`ffmpeg -y -loglevel error -ss ${ss.toFixed(2)} -i "${vp}" -i "${WAV}" -t ${dur} -map 0:v -map 1:a -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 23 -c:a aac -b:a 160k -movflags +faststart "${OUT}"`);
    fs.rmSync(WAV, { force: true }); console.log('ok', name, dur + 's', (fs.statSync(OUT).size / 1e6).toFixed(2) + ' MB');
  }
  fs.rmSync(TMP, { recursive: true, force: true }); await b.close();
})();
