// Graba el video vertical "cómo se usa" (1080x1920) -> marketing/altoque/video-como-se-usa.mp4
// Requiere el server local: python3 -m http.server 8765 (desde la raíz) y ffmpeg.
const { chromium } = require('playwright');
const fs = require('fs'), { execSync } = require('child_process');
const TMP = __dirname + '/.video-tmp', OUT = __dirname + '/altoque/video-chau-mensajes.mp4';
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
  await p.goto('http://localhost:8765/marketing/video3.html');
  await p.evaluate(()=>document.fonts.ready);
  const app = p.frameLocator('#app');
  const f = () => p.frames().find(x => x.url().includes('/index.html'));
  await wait(1500);
  // Indicador de toque dentro de la app
  await f().addStyleTag({content:'.tap{position:fixed;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(194,42,51,.35);border:3px solid rgba(194,42,51,.85);pointer-events:none;z-index:99;animation:tp .5s ease-out forwards}@keyframes tp{from{transform:scale(.4);opacity:1}to{transform:scale(1.3);opacity:0}}'});
  const tap = async (loc, pause=650) => {
    const bb = await loc.boundingBox(); // coordenadas en el viewport del padre
    const fr = await p.locator('#app').boundingBox();
    const k = 1.4256;
    await f().evaluate(([x,y])=>{ const t=document.createElement('div'); t.className='tap'; t.style.left=x+'px'; t.style.top=y+'px'; document.body.append(t); setTimeout(()=>t.remove(),600); },
      [(bb.x - fr.x + bb.width/2)/k, (bb.y - fr.y + bb.height/2)/k]);
    await wait(180); await loc.click(); await wait(pause);
  };
  // Intro
  await p.evaluate(()=>intro(words('¿Seguís dando', .3)+'<br>'+words('turnos por', .6)+'<br>'+words('<em>WhatsApp?</em>', .9)));
  const startMs = Date.now() - t0;
  await wait(2400);
  // ANTES: el chat eterno
  await p.evaluate(()=>{ show('intro',false); bad(true); setCap('Antes','Así se da un <em>turno</em> 😩'); meter(true,'💬 0 mensajes','⏱ 0 min'); });
  await wait(700);
  const A=[['in','Hola! tenés turno para mañana?','22:41'],['out','Hola! a qué hora te queda?','23:05'],['in','a la tarde','23:06'],['out','tengo 15, 16:30 o 18','23:20'],['in','y a las 17?','23:21'],['out','no, a las 17 ya tengo 😅','23:35'],['in','y el jueves?','23:36'],['out','jueves 10 u 11','23:52'],['in','a la mañana no puedo','23:53'],['in','bueno dejá, después te aviso','00:19']];
  const mins=[0,24,25,39,40,54,55,71,72,98];
  for (let i=0;i<A.length;i++){ const [side,t,h]=A[i];
    if (side==='in') { await p.evaluate(()=>typing(true)); await wait(260); }
    await p.evaluate(([side,t,h,n,m])=>{ msg('msgsA',side,t,h); meter(true,`💬 ${n} mensajes`,`⏱ ${m>=60?Math.floor(m/60)+' h '+(m%60)+' min':m+' min'}`); },[side,t,h,i+1,mins[i]]);
    await wait(i<3?520:380); }
  await p.evaluate(()=>{ stamp(true); setCap('Resultado','10 mensajes y <em>sin turno</em>'); });
  await wait(1900);
  // CON ALTOQUE
  await p.evaluate(()=>{ stamp(false); bad(false); meter(false); layer('lA','off-l'); layer('lB',''); setCap('Con Altoque','El cliente <em>reserva solo</em>'); });
  await wait(1200);
  await p.evaluate(()=>meter(true,'💬 0 mensajes','⏱ 0:00',true));
  const t1=Date.now(); const clock=setInterval(()=>{ const s=Math.floor((Date.now()-t1)/1000); p.evaluate(s=>meter(true,null,`⏱ 0:${String(s).padStart(2,'0')}`,true),s).catch(()=>{}); },500);
  await tap(app.locator('#start'), 250);
  await tap(app.locator('#services .opt').nth(1), 450);
  await tap(app.locator('#s-servicio [data-next]'), 250);
  await tap(app.locator('#barbers .opt').first(), 450);
  await tap(app.locator('#s-barbero [data-next]'), 250);
  await tap(app.locator('#days .day').filter({hasText:String(d.getDate())}).first(), 400);
  await tap(app.locator('#slots .slot:not([disabled])').nth(5), 450);
  await tap(app.locator('#s-horario [data-next]'), 250);
  await tap(app.locator('#name'), 120);
  await app.locator('#name').pressSequentially('Juan Pérez', {delay:40});
  await tap(app.locator('#phone'), 120);
  await app.locator('#phone').pressSequentially('3465 123456', {delay:35});
  await wait(250);
  await tap(app.locator('#confirm'), 300);
  clearInterval(clock);
  await p.evaluate(()=>setCap('En segundos','¡Turno <em>reservado</em>!'));
  await wait(1300);
  // El mensaje sale directo al WhatsApp del barbero
  const href = await app.locator('#waLink').getAttribute('href');
  const text = decodeURIComponent(href.split('text=')[1] || '');
  await p.evaluate(()=>setCap('Un toque más','Le llega directo al <em>WhatsApp</em>'));
  await f().evaluate(()=>{ const a=document.getElementById('waLink'); a.removeAttribute('target'); a.addEventListener('click',e=>e.preventDefault()); });
  await tap(app.locator('#waLink'), 150).catch(()=>{});
  await p.evaluate((t)=>{ layer('lB','off-l'); layer('lC',''); compose(t); },text);
  await wait(1500);
  await p.evaluate(()=>sendTap()); await wait(250);
  const h=new Date(); const hh=`${String(h.getHours()).padStart(2,'0')}:${String(h.getMinutes()).padStart(2,'0')}`;
  await p.evaluate(([t,hh])=>{ compose(''); msg('msgsC','out',t,hh,true); meter(true,'💬 1 mensaje','✅ turno confirmado',true); },[text,hh]);
  await wait(2600);
  await p.evaluate(()=>{ meter(false); show('outro',true); });
  await wait(3800);
  const endMs = Date.now() - t0;
  const vp = await p.video().path();
  await ctx.close(); await b.close();
  const ss = Math.max(0, startMs/1000 + 0.3).toFixed(2), dur = ((endMs - startMs)/1000).toFixed(2);
  execSync(`ffmpeg -y -loglevel error -ss ${ss} -i "${vp}" -t ${dur} -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 20 -movflags +faststart "${OUT}"`);
  fs.rmSync(TMP,{recursive:true,force:true});
  console.log('ok', OUT, 'dur', dur);
})();
