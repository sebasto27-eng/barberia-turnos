const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch();
 for (const [name,h,hash] of [['flyer-post',1350,''],['flyer-historia',1920,'#story']]) {
  const p=await b.newPage({viewport:{width:1080,height:h},deviceScaleFactor:1});
  await p.goto('http://localhost:8765/marketing/flyer.html'+hash); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(800);
  await p.screenshot({path:`${name}.png`}); await p.close(); }
 await b.close(); })();
