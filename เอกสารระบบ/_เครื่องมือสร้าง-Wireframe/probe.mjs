import { spawn } from 'node:child_process';
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--disable-gpu','--remote-debugging-port=9334','--user-data-dir='+process.cwd()+'/prof2','about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let list;
for(let i=0;i<50;i++){try{list=await (await fetch('http://127.0.0.1:9334/json/list')).json();if(list.find(t=>t.type==='page'))break}catch{}await sleep(200)}
const ws=new WebSocket(list.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.addEventListener('open',r));
let id=0;const w=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&w.has(m.id)){w.get(m.id)(m);w.delete(m.id)}});
const cmd=(method,params={})=>new Promise(r=>{const i=++id;w.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
await cmd('Emulation.setDeviceMetricsOverride',{width:1000,height:1200,deviceScaleFactor:1,mobile:false});
await cmd('Page.navigate',{url:'file:///'+process.cwd().split(String.fromCharCode(92)).join('/')+'/page.html'});await sleep(1500);
const r=await cmd('Runtime.evaluate',{returnByValue:true,expression:`(()=>{const f=document.querySelector('#frame');const b=f.getBoundingClientRect();const g=f.querySelector('.g:nth-of-type(2)')||f.firstElementChild;return {iw:innerWidth,dw:document.documentElement.scrollWidth,fl:b.left,fw:b.width,fsw:f.scrollWidth,fcw:f.clientWidth,kids:[...f.children].map(c=>[c.className,c.getBoundingClientRect().width,c.scrollWidth])}})()`});
console.log(JSON.stringify(r.result.result.value));ws.close();chrome.kill();
