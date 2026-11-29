// Renderiza el kit de Instagram: node marketing/render-ig.js (con el server local en :8765 desde la raíz)
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = __dirname + '/instagram';
const items = [
  ['02-carrusel-1','c1',1350],['02-carrusel-2','c2',1350],['02-carrusel-3','c3',1350],['02-carrusel-4','c4',1350],['02-carrusel-5','c5',1350],
  ['03-audios','p3',1350],['04-panel','p4',1350],['05-tu-link','p5',1350],['06-numeros','p6',1350],
  ['historia','story',1920],
  ['destacada-como-funciona','h-como',1920],['destacada-demo','h-demo',1920],['destacada-panel','h-panel',1920],['destacada-precios','h-precios',1920],['destacada-contacto','h-contacto',1920],
];
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const b = await chromium.launch();
  for (const [name,id,h] of items) {
    const p = await b.newPage({viewport:{width:1080,height:h},deviceScaleFactor:1});
    await p.goto('http://localhost:8765/marketing/instagram.html#'+id);
    await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500);
    await p.screenshot({path:`${OUT}/${name}.png`}); await p.close();
  }
  await b.close();
})();
