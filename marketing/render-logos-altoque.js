const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:800},deviceScaleFactor:1});
 await p.goto('http://localhost:8765/marketing/altoque-logos.html'); await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(800);
 await p.screenshot({path:__dirname+'/altoque-logos.png',fullPage:true}); await b.close(); })();
