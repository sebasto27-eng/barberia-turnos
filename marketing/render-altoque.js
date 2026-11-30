// Flyers + kit de Instagram con la marca Altoque -> marketing/altoque/
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = __dirname + '/altoque';
const ig = [['02-carrusel-1','c1',1350],['02-carrusel-2','c2',1350],['02-carrusel-3','c3',1350],['02-carrusel-4','c4',1350],['02-carrusel-5','c5',1350],
  ['03-audios','p3',1350],['04-panel','p4',1350],['05-tu-link','p5',1350],['06-numeros','p6',1350],['historia','story',1920],
  ['07-antes-despues','p7',1350],['08-preguntas-1','f1',1350],['08-preguntas-2','f2',1350],['08-preguntas-3','f3',1350],['08-preguntas-4','f4',1350],['08-preguntas-5','f5',1350],['08-preguntas-6','f6',1350],
  ['09-mientras-dormis','p9',1350],['10-checklist','p10',1350],['11-chat','p11',1350],['historia-encuesta','story2',1920],['13-probala-gratis','g1',1350],['historia-probala-gratis','g2',1920],['14-precio','pr1',1350],['historia-precio','pr2',1920],
  ['12-panel-1','a1',1350],['12-panel-2','a2',1350],['12-panel-3','a3',1350],['12-panel-4','a4',1350],['12-panel-5','a5',1350],['12-panel-6','a6',1350],['12-panel-7','a7',1350],['12-panel-8','a8',1350]];
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const b = await chromium.launch();
  const shot = async (url, h, file) => { const p = await b.newPage({viewport:{width:1080,height:h},deviceScaleFactor:1});
    await p.goto(url); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(600); await p.screenshot({path:`${OUT}/${file}.png`}); await p.close(); };
  await shot('http://localhost:8765/marketing/flyer.html?brand=altoque', 1350, '01-lanzamiento');
  await shot('http://localhost:8765/marketing/flyer.html?brand=altoque#story', 1920, 'historia-2-flyer');
  for (const [name,id,h] of ig) await shot(`http://localhost:8765/marketing/instagram.html?brand=altoque#${id}`, h, name);
  await b.close();
})();
