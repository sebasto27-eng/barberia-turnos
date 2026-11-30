// Graba el video vertical "cómo se usa" (1080x1920) -> marketing/altoque/video-como-se-usa.mp4
// Requiere el server local: python3 -m http.server 8765 (desde la raíz) y ffmpeg.
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const TMP = __dirname + '/.video-tmp', OUT = __dirname + '/altoque/video-como-se-usa-v2.mp4';
const SHOP = {id:'d1',slug:'barberia',name:'Barbería El Tano',open_days:[1,2,3,4,5,6],start_min:600,end_min:1200,step_min:30,days_ahead:14,active:true,is_default:true};
const J=(r,b)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(b)});
const wait = ms => new Promise(r => setTimeout(r, ms));
(async()=>{
  fs.rmSync(TMP,{recursive:true,force:true});
  const b = await chromium.launch();
  const ctx = await b.newContext({viewport:{width:1080,height:1920}, recordVideo:{dir:TMP,size:{width:1080,height:1920}}});
  const d = new Date(); d.setDate(d.getDate()+1); while(![1,2,3,4,5,6].includes(d.getDay())) d.setDate(d.getDate()+1);
  const ymd = x=>`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`;
  await ctx.route('https://fqxsiazauipnyjojflfs.supabase.co/**', r=>{
    const u=r.request().url();
    if(u.includes('/shops')) return J(r,[SHOP]);
    if(u.includes('/services')) return J(r,[{id:'s1',name:'Corte',price:8000},{id:'s2',name:'Corte + barba',price:11000},{id:'s3',name:'Barba',price:5000},{id:'s4',name:'Corte niño',price:6500}]);
    if(u.includes('/barbers')) return J(r,[{id:'b1',name:'Nicolás',whatsapp:'5490000000001'},{id:'b2',name:'Tomás',whatsapp:'5490000000002'}]);
    if(u.includes('shop_taken_slots')) return J(r,['10:00','11:30','14:30','17:00','18:30'].map(t=>({barber_id:'b1',date:ymd(d),time:t+':00'})));
    if(u.includes('book_slot')) return J(r,'x');
    return J(r,[]);
  });
  // Marca: Altoque en la app (el repo ya lo usa) y sin datos guardados del cliente
  await ctx.addInitScript(()=>{ try{ localStorage.clear(); }catch{} });
  const p = await ctx.newPage();
  const t0 = Date.now();
  await p.goto('http://localhost:8765/marketing/video2.html');
  await p.evaluate(()=>document.fonts.ready);
  const app = p.frameLocator('#app');
  const f = () => p.frames().find(x => x.url().includes('/index.html'));
  await wait(1500);
  // Indicador de toque dentro de la app
  await f().addStyleTag({content:'.tap{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(194,42,51,.35);border:3px solid rgba(194,42,51,.85);pointer-events:none;z-index:99;animation:tp .5s ease-out forwards}@keyframes tp{from{transform:scale(.4);opacity:1}to{transform:scale(1.3);opacity:0}}'});
  const tap = async (loc, pause=650) => {
    const bb = await loc.boundingBox(); // coordenadas en el viewport del padre
    const fr = await p.locator('#app').boundingBox();
    const k = 1.477;
    await f().evaluate(([x,y])=>{ const t=document.createElement('div'); t.className='tap'; t.style.left=x+'px'; t.style.top=y+'px'; document.body.append(t); setTimeout(()=>t.remove(),600); },
      [(bb.x - fr.x + bb.width/2)/k, (bb.y - fr.y + bb.height/2)/k]);
    await wait(180); await loc.click(); await wait(pause);
  };
  // Intro
  await p.evaluate(()=>{ intro(); const l=document.querySelector('#intro .logo'); l.classList.remove('zoomin'); void l.offsetWidth; l.classList.add('zoomin'); });
  const startMs = Date.now() - t0;
  await wait(2300);
  await p.evaluate(()=>{ show('intro',false); phone('in',true); setCap('Abrís el link','Reservá en <em>4 pasos</em>'); });
  await wait(1700);
  await tap(app.locator('#start'), 300);
  await p.evaluate(()=>setCap('Paso 1','Elegí el <em>servicio</em>',1));
  await wait(700);
  await tap(app.locator('#services .opt').nth(1), 600);
  await tap(app.locator('#s-servicio [data-next]'), 250);
  await p.evaluate(()=>setCap('Paso 2','Elegí tu <em>barbero</em>',2));
  await wait(700);
  await tap(app.locator('#barbers .opt').first(), 600);
  await tap(app.locator('#s-barbero [data-next]'), 250);
  await p.evaluate(()=>setCap('Paso 3','Día y <em>horario</em>',3));
  await wait(700);
  await tap(app.locator('#days .day').filter({hasText:String(d.getDate())}).first(), 600);
  await tap(app.locator('#slots .slot:not([disabled])').nth(5), 600);
  await tap(app.locator('#s-horario [data-next]'), 250);
  await p.evaluate(()=>setCap('Paso 4','Nombre y <em>teléfono</em>',4));
  await wait(500);
  await tap(app.locator('#name'), 150);
  await app.locator('#name').pressSequentially('Juan Pérez', {delay:55});
  await tap(app.locator('#phone'), 150);
  await app.locator('#phone').pressSequentially('3465 123456', {delay:50});
  await wait(350);
  await tap(app.locator('#confirm'), 200);
  await p.evaluate(()=>{ setCap('¡Listo!','Turno <em>reservado</em>',4); phone('zoom',true); });
  await wait(1500);
  const dia=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'][d.getDay()];
  await p.evaluate((dia)=>{ setCap('Al toque','Le llega al <em>barbero</em>',4); notif(true, `Corte + barba · ${dia} 13:30 · Juan`); }, dia);
  await wait(2600);
  await p.evaluate(()=>{ notif(false); show('outro',true); });
  await wait(3800);
  const endMs = Date.now() - t0;
  const vp = await p.video().path();
  await ctx.close(); await b.close();
  const ss = Math.max(0, startMs/1000 + 0.3).toFixed(2), dur = ((endMs - startMs)/1000).toFixed(2);
  execSync(`ffmpeg -y -loglevel error -ss ${ss} -i "${vp}" -t ${dur} -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 20 -movflags +faststart "${OUT}"`);
  fs.rmSync(TMP,{recursive:true,force:true});
  console.log('ok', OUT, 'dur', dur);
})();
