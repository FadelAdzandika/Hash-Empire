// run(file, {w,h,until,timeout,shot}) -> baris console; memakai Chrome lokal lewat DevTools
const {spawn}=require('child_process'),p=require('path'),os=require('os'),fs=require('fs');
// gate: show the page before the game, which the other tests skip.
// A real pointer lock, even in headless Chrome, moves the mouse of whoever sits at this computer. Tests only ever get this stand-in.
const LOCK=`(()=>{let L=null;const say=()=>setTimeout(()=>document.dispatchEvent(new Event('pointerlockchange')));Object.defineProperty(document,'pointerLockElement',{configurable:true,get:()=>L});Element.prototype.requestPointerLock=function(){if(window!==window.top)return Promise.reject(Error('sandboxed'));L=this;say();return Promise.resolve()};Document.prototype.exitPointerLock=function(){if(L){L=null;say()}}})()`;
exports.run=async(file,{w=1920,h=1080,until=/HASIL/,timeout=40000,shot,script,gate}={})=>{
 const prof=fs.mkdtempSync(p.join(os.tmpdir(),'heprof-')),c=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0','--no-first-run','--user-data-dir='+prof,`--window-size=${w},${h}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
 try{os.setPriority(c.pid,10)}catch{}
 try{
 const port=await new Promise((r,j)=>{let b='';c.stderr.on('data',d=>{b+=d;const m=b.match(/127\.0\.0\.1:(\d+)/);if(m)r(m[1])});setTimeout(()=>j(Error('chrome tidak siap')),15000)});
 const t=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page'),ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const wait={},logs=[];let hit;const done=new Promise(r=>hit=r);
 const send=(m,q={})=>new Promise(r=>{wait[++id]=r;ws.send(JSON.stringify({id,method:m,params:q}))});
 ws.onmessage=e=>{const d=JSON.parse(e.data);if(d.id){wait[d.id](d.result||d.error);return}let s=d.method==='Runtime.consoleAPICalled'?d.params.args.map(a=>a.value).join(' '):d.method==='Runtime.exceptionThrown'?'ERROR '+(d.params.exceptionDetails.exception?.description||d.params.exceptionDetails.text):null;if(s){logs.push(s);if(until&&until.test(s))hit()}};
 await send('Runtime.enable');await send('Page.enable');await send('Page.addScriptToEvaluateOnNewDocument',{source:LOCK+(gate?'':';window.HE_NOGATE=1')});await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await send('Page.navigate',{url:/^http/.test(file)?file:'file:///'+file.replace(/\\/g,'/')});
 await Promise.race([done,new Promise(r=>setTimeout(r,timeout))]);
 const ev=async x=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});return r.exceptionDetails?'ERR '+(r.exceptionDetails.exception?.description||r.exceptionDetails.text):r.result?.value};
 const pic=async f=>{const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(f,Buffer.from(r.data,'base64'))};
 if(script)await script({send,ev,pic,logs,sleep:n=>new Promise(r=>setTimeout(r,n))});if(shot)await pic(shot);ws.close();return logs;
 }finally{c.kill();setTimeout(()=>{try{fs.rmSync(prof,{recursive:true,force:true})}catch{}},1500)}
};
