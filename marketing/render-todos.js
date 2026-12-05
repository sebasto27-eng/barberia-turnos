// Kit Instagram "todos los rubros" -> marketing/altoque/todos-los-rubros/
const { chromium } = require('playwright'); const fs = require('fs');
const OUT = __dirname + '/altoque/todos-los-rubros';
const L = [['post-1-que-es','p1',1350],['post-2-como-funciona','p2',1350],['post-3-precio','p3',1350],
 ['carrusel-1','c0',1350],['carrusel-2-barberia','c1',1350],['carrusel-3-peluqueria','c2',1350],['carrusel-4-unas','c3',1350],['carrusel-5-estetica','c4',1350],['carrusel-6-masajes','c5',1350],['carrusel-7-cierre','c6',1350],
 ['historia','st',1920]];
(async()=>{ fs.mkdirSync(OUT,{recursive:true}); const b=await chromium.launch();
 for (const [n,id,h] of L){ const p=await b.newPage({viewport:{width:1080,height:h}}); await p.goto(`http://localhost:8765/marketing/altoque-todos.html#${id}`);
  await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500); await p.screenshot({path:`${OUT}/${n}.png`}); await p.close(); }
 await b.close(); })();
