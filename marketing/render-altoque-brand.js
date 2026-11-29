// Exporta el logo "Firma" de Altoque en PNG (transparente) + íconos
const { chromium } = require('playwright');
const OUT = __dirname + '/logo-altoque';
(async()=>{ require('fs').mkdirSync(OUT,{recursive:true});
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1400,height:1200},deviceScaleFactor:1});
 await p.goto('http://localhost:8765/marketing/altoque-firma.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(600);
 for (const [id,name] of [['light','altoque-logo'],['dark','altoque-logo-blanco'],['icon','altoque-icono'],['round','altoque-perfil']])
   await p.locator('#'+id).screenshot({path:`${OUT}/${name}.png`, omitBackground:true});
 await b.close(); })();
