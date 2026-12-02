// Volante A5 + tarjeta en PDF (vectorial, para imprenta) y PNG
const { chromium } = require('playwright');
const D = __dirname, LINK = process.argv[2] || '';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 4 });
  const url = 'http://localhost:8765/marketing/impresos/volante.html' + (LINK ? '?link=' + encodeURIComponent(LINK) : '');
  await p.goto(url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600);
  // PDF A5 (solo la primera página)
  await p.addStyleTag({ content: '#cf,#cb{display:none}' });
  await p.pdf({ path: D + '/volante-A5.pdf', width: '148mm', height: '210mm', printBackground: true });
  await p.addStyleTag({ content: '#a5{display:none} #cf,#cb{display:block}' });
  await p.pdf({ path: D + '/tarjeta-90x50.pdf', width: '90mm', height: '50mm', printBackground: true });
  await p.goto(url); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  for (const [id, f] of [['a5', 'volante-A5.png'], ['cf', 'tarjeta-frente.png'], ['cb', 'tarjeta-dorso.png']]) await p.locator('#' + id).screenshot({ path: D + '/' + f });
  await b.close(); console.log('ok');
})();
