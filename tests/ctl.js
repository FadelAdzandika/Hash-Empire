// Uji kontrol mouse: node ctl.js  (halaman langsung, lalu di dalam iframe sandbox seperti panel T3)
const {run}=require('./cdp.js'),fs=require('fs'),p=require('path'),os=require('os'),{execFileSync}=require('child_process');
const T=path=>p.join(os.tmpdir(),path);
(async()=>{
 const src=fs.readFileSync(p.join(__dirname,'../src/game.js'),'utf8'),cut=src.lastIndexOf('})();');fs.writeFileSync(T('game.tmp.js'),src.slice(0,cut)+'\nwindow.__P=P;window.__pc=()=>pc;window.__S=S;window.__soft=()=>soft;console.log("SIAP");\n'+src.slice(cut));
 // penghubung supaya bisa dibaca dari luar iframe
 fs.writeFileSync(T('ctl-hook.js'),'window.HE_NOGATE=1;setInterval(()=>{if(window.__P)parent.postMessage({x:__P.x,z:__P.z,yaw:__P.yaw,pitch:__P.pitch,path:!!__P.path,pc:__pc(),soft:__soft(),hand:__S.hand.length,lock:!!document.pointerLockElement},"*")},30);addEventListener("message",e=>{if(e.data&&e.data.set)Object.assign(__P,e.data.set)});');
 execFileSync('node',[p.join(__dirname,'../build.js'),T('ctl.html'),T('ctl-hook.js')],{env:{...process.env,HE_GAME:T('game.tmp.js')}});
 fs.writeFileSync(T('ctl-f.html'),'<body style="margin:0"><script>addEventListener("message",e=>{if("yaw" in e.data)window.st=e.data})</script><iframe id=f sandbox="allow-scripts allow-forms allow-popups allow-downloads" style="position:absolute;left:100px;top:50px;width:750px;height:455px;border:0" src="ctl.html"></iframe>');
 for(const [nm,file,ox,oy,w,h] of [['LANGSUNG','ctl.html',0,0,1000,650],['PANEL','ctl-f.html',100,50,750,455]]){console.log('== '+nm);
 await run(T(file),{w:1000,h:650,until:/SIAP/,timeout:9000,script:async({send,ev,sleep,logs})=>{console.log("log:",logs.join(" | "));
  await send('Page.bringToFront');await send('Emulation.setFocusEmulationEnabled',{enabled:true});
  if(nm==='LANGSUNG')await ev('addEventListener("message",e=>{if("yaw" in e.data)window.st=e.data})');
  const st=async()=>{await sleep(120);return ev('window.st')},m=(type,x,y,o={})=>send('Input.dispatchMouseEvent',{type,x:ox+x,y:oy+y,button:o.b||'none',buttons:o.b?1:0,clickCount:o.b?1:0}),click=async(x,y)=>{await m('mousePressed',x,y,{b:'left'});await m('mouseReleased',x,y,{b:'left'})};
  const set=q=>ev(nm==='PANEL'?`document.getElementById("f").contentWindow.postMessage({set:${JSON.stringify(q)}},"*")`:`Object.assign(__P,${JSON.stringify(q)})`),ok=(n,c,x='')=>console.log((c?'OK ':'GAGAL ')+n,x),d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  await sleep(800);const a=await st();if(!a)return console.log("st kosong",logs,await ev("typeof __P+location.href"));await m('mouseMoved',w/2,h/2);await click(w/2,h/2);await sleep(1800);let b=await st();
  ok('klik pertama tidak jalan',d(a,b)<.02&&!b.path&&Math.abs(a.yaw-b.yaw)<.01,`soft=${b.soft} lock=${b.lock}`);
  for(let i=1;i<=20;i++)await m('mouseMoved',w/2+(w/2-4)*i/20,h/2);let c=await st();await sleep(1500);let e=await st();
  ok('mouse ke kanan menengok ke kanan',c.yaw<b.yaw-.3,'derajat='+((b.yaw-c.yaw)*57.3|0));ok('diam di tepi, kamera diam',Math.abs(e.yaw-c.yaw)<.001);
  if(!e.soft){const y0=(await st()).yaw;await ev('(()=>{const c=document.querySelector("#app>canvas");for(let i=0;i<100;i++)c.dispatchEvent(new PointerEvent("pointermove",{pointerType:"mouse",movementX:60,movementY:0,bubbles:true}))})()');const y1=(await st()).yaw;ok('putar terus saat terkunci',y0-y1>12,'derajat='+((y0-y1)*57.3|0));}
  if(e.soft){await m('mouseMoved',3,h/2);await sleep(60);const y0=(await st()).yaw;for(let i=1;i<=40;i++)await m('mouseMoved',3+(w-6)*i/40,h/2);const y1=(await st()).yaw;ok('kiri ke kanan = 360 lebih',y0-y1>6.2832,'derajat='+((y0-y1)*57.3|0));const e2=await st();await m('mouseMoved',w+40,h/2);await sleep(60);await m('mouseMoved',5,h/2);let g=await st();ok('masuk lagi tidak loncat',Math.abs(g.yaw-e2.yaw)<.05,'selisih='+Math.abs(g.yaw-e2.yaw).toFixed(3));const hx=w-20;await m('mouseMoved',hx,h/2);const k=await st();await m('mousePressed',hx,h/2,{b:'left'});await sleep(100);for(let i=1;i<=10;i++){await m('mouseMoved',hx+i*8,h/2,{b:'left'});await sleep(20);}await m('mouseReleased',hx+80,h/2,{b:'left'});const l=await st();await m('mouseMoved',w/2,h/2);}
  {const a0=await st();await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight'});await sleep(500);await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight'});const a1=await st();await sleep(400);const a2=await st();ok('panah kanan memutar lalu berhenti',a1.yaw<a0.yaw-.5&&Math.abs(a2.yaw-a1.yaw)<.01)}await set({pitch:-.8,yaw:0});const f=await st();await click(w/2,h/2);await sleep(1500);let g=await st();ok('klik lantai tidak jalan',d(f,g)<.02&&!g.path&&Math.abs(f.yaw-g.yaw)<.01);
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'b',code:'KeyB'});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'b',code:'KeyB'});await sleep(900);let q=await st();ok('B membuka komputer tanpa jalan',q.pc===2&&d(g,q)<.02,'pc='+q.pc);
 }});}
 for(const f of [T('game.tmp.js'),T('ctl-hook.js'),T('ctl.html'),T('ctl-f.html')])fs.rmSync(f,{force:true});process.exit(0);
})();
