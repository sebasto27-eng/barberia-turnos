const { chromium } = require('playwright');
const OUT = process.argv[2];
const BRAND = process.env.BRAND; // ej: BRAND=altoque -> reemplaza la marca en las capturas
const BRANDS = { altoque: { name: 'Altoque', url: 'altoqueturnos.click', icon: __dirname + '/logo-altoque/icon-64.png' } };
async function brandify(pg) {
  const B = BRANDS[BRAND]; if (!B) return;
  await pg.addInitScript(([name, url]) => {
    const fix = n => { if (n.nodeType === 3) { const t = n.nodeValue.replace(/Turnazo/g, name).replace(/turnazo\.click/g, url); if (t !== n.nodeValue) n.nodeValue = t; } else n.childNodes.forEach(fix); };
    new MutationObserver(ms => ms.forEach(m => { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(fix); }))
      .observe(document, { subtree: true, childList: true, characterData: true });
  }, [B.name, B.url]);
  await pg.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.tz-mini{color:#1f3a68!important}'; document.head.append(st); }));
  await pg.route('**/icon-64.png', r => r.fulfill({ status: 200, contentType: 'image/png', body: require('fs').readFileSync(B.icon) }));
}
const SHOP = {id:'d1',slug:'barberia',name:'Barbería El Tano',open_days:[1,2,3,4,5,6],start_min:600,end_min:1200,step_min:30,days_ahead:14,active:true,is_default:true};
const J=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
(async()=>{
  const b = await chromium.launch();
  const p = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2, colorScheme:'light'});
  await brandify(p);
  const d = new Date(); d.setDate(d.getDate()+1); while(![1,2,3,4,5,6].includes(d.getDay())) d.setDate(d.getDate()+1);
  const ymd = x=>x.toISOString().slice(0,10);
  await p.route('https://fqxsiazauipnyjojflfs.supabase.co/**', r=>{
    const u=r.request().url();
    if(u.includes('/shops')) return J(r,[SHOP]);
    if(u.includes('/services')) return J(r,[{id:'s1',name:'Corte',price:8000},{id:'s2',name:'Corte + barba',price:11000},{id:'s3',name:'Barba',price:5000},{id:'s4',name:'Corte niño',price:6500}]);
    if(u.includes('/barbers')) return J(r,[{id:'b1',name:'Nicolás',whatsapp:'5490000000001'},{id:'b2',name:'Tomás',whatsapp:'5490000000002'}]);
    if(u.includes('shop_taken_slots')) return J(r,['10:00','11:30','14:30','17:00','18:30'].map(t=>({barber_id:'b1',date:ymd(d),time:t+':00'})));
    if(u.includes('book_slot')) return J(r,'x');
    return J(r,[]);
  });
  await p.goto('http://localhost:8765/app.html'); await p.waitForTimeout(1200);
  await p.screenshot({path:OUT+'/s0.png'});
  await p.click('#start'); await p.locator('#services .opt').nth(1).click(); await p.waitForTimeout(200);
  await p.screenshot({path:OUT+'/s1.png'});
  await p.click('#s-servicio [data-next]'); await p.locator('#barbers .opt').first().click();
  await p.click('#s-barbero [data-next]');
  await p.locator('#days .day').filter({hasText: String(d.getDate())}).first().click();
  await p.locator('#slots .slot:not([disabled])').nth(5).click(); await p.waitForTimeout(300);
  await p.screenshot({path:OUT+'/s3.png'});
  await p.click('#s-horario [data-next]');
  await p.fill('#name','Juan Pérez'); await p.fill('#phone','3465 123456');
  await p.click('#confirm'); await p.waitForTimeout(600);
  await p.screenshot({path:OUT+'/s5.png'});
  // Panel del dueño (turnos del día)
  const q = await b.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2, colorScheme:'light'});
  await brandify(q);
  await q.addInitScript(()=>sessionStorage.setItem('barberia-admin-session', JSON.stringify({access_token:'x',refresh_token:'y',expires_at:Date.now()+1e7,email:'dueno@demo.com'})));
  await q.route('https://fqxsiazauipnyjojflfs.supabase.co/**', r=>{
    const u=r.request().url();
    if(u.includes('is_superadmin')) return J(r,false);
    if(u.includes('is_admin')) return J(r,true);
    if(u.includes('my_shops')) return J(r,[SHOP]);
    if(u.includes('/barbers')) return J(r,[{id:'b1',name:'Nicolás',sort:1},{id:'b2',name:'Tomás',sort:2}]);
    if(u.includes('/services')) return J(r,[{id:'s1',name:'Corte',sort:1},{id:'s2',name:'Corte + barba',sort:2},{id:'s3',name:'Barba',sort:3}]);
    if(u.includes('/bookings')) { const t=ymd(d); return J(r,[
      ['10:00','Juan Pérez','s2','b1'],['10:30','Martín Gómez','s1','b2'],['11:30','Lucas Díaz','s1','b1'],
      ['13:00','Franco Ruiz','s3','b2'],['14:30','Diego Sosa','s2','b1'],['16:00','Matías López','s1','b2']
    ].map(([time,n,s,bb],i)=>({id:'x'+i,barber_id:bb,service_id:s,date:t,time:time+':00',customer_name:n,customer_phone:'3465 4'+(10000+i*7311)}))); }
    return J(r,[]);
  });
  await q.goto('http://localhost:8765/admin.html'); await q.waitForTimeout(1500);
  await q.screenshot({path:OUT+'/s-panel.png'});
  await b.close();
})();
