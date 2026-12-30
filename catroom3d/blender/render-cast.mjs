// node catroom3d/blender/render-cast.mjs [cards,theatre,maze,mazeHome,reader,trail,home,faces,guide,photo,stickers,wardrobe]
// A clean, temporary profile. Only the local Three modules and the six GLBs
// are served. No running copy of the site, Blender install or API key needed.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {mkdtempSync, readFileSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';

const root=fileURLToPath(new URL('../',import.meta.url));
const names=['Bukwosha','Pusha','Bublik','Ryzhulya','Lyodik','Umka'];
const server=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname.slice(1);
  if(!path){
    res.setHeader('content-type','text/html');
    return res.end('<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/vendor/three.module.js"}}</script>');
  }
  if(!(/^vendor\/[\w/.-]+\.js$/.test(path)&&!path.includes('..'))&&
      path!=='blender/cast-studio.js'&&!names.some(n=>path==='assets/models/cast/'+n+'.glb')){
    res.writeHead(404);return res.end();
  }
  res.setHeader('content-type',path.endsWith('.glb')?'model/gltf-binary':'text/javascript');
  res.end(readFileSync(join(root,path)));
});
server.listen(0,'127.0.0.1');
await once(server,'listening');
const profile=mkdtempSync(join(tmpdir(),'cast-render-'));
const chrome=process.env.CHROME||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'google-chrome');
const browser=spawn(chrome,['--headless=new','--remote-debugging-pipe','--no-default-browser-check','--no-first-run',
  '--disable-sync','--disable-background-networking','--enable-unsafe-swiftshader','--user-data-dir='+profile,'about:blank'],
  {stdio:['ignore','ignore','pipe','pipe','pipe'],windowsHide:true});
browser.stderr.on('data',msg=>{if(/FATAL/.test(msg))console.error(String(msg))});
let serial=0,buf='',sessionId;
const pending=new Map();
browser.stdio[4].setEncoding('utf8');
browser.stdio[4].on('data',chunk=>{
  buf+=chunk;
  let end;
  while((end=buf.indexOf('\0'))>=0){
    const packet=JSON.parse(buf.slice(0,end));
    buf=buf.slice(end+1);
    const task=pending.get(packet.id);
    if(task){
      pending.delete(packet.id);
      if(packet.error)task.reject(new Error(packet.error.message));else task.ok(packet.result);
    }
  }
});
function send(method,params={},session=sessionId){
  return new Promise((ok,reject)=>{
    const id=++serial;
    pending.set(id,{ok,reject});
    browser.stdio[3].write(JSON.stringify({id,method,params,sessionId:session||undefined})+'\0');
  });
}
browser.once('exit',code=>{for(const task of pending.values())task.reject(new Error('Chrome exited: '+code))});
const timer=setTimeout(()=>browser.kill(),180000);
async function run(expression){
  const ans=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(ans.exceptionDetails)throw new Error(ans.exceptionDetails.exception?.description||ans.exceptionDetails.text);
  return ans.result.value;
}
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});
  sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
  while(!await run('location.protocol==="http:" && document.readyState==="complete"'))await new Promise(r=>setTimeout(r,40));
  const jobs=await run('import("/blender/cast-studio.js").then(m=>{window.studio=m;return m.jobs})');
  for(const [name,files] of Object.entries(jobs)){
    if(process.argv[2]&&!process.argv[2].split(',').includes(name))continue;
    for(const [file,settings] of Object.entries(files)){
      const data=await run('studio.render('+JSON.stringify(settings)+')');
      const target=resolve(root,file);
      if(!data.startsWith('data:image/webp;base64,'))throw Error(file);
      const body=Buffer.from(data.split(',')[1],'base64');
      mkdirSync(dirname(target),{recursive:true});
      writeFileSync(target,body);
      console.log(file,body.length);
    }
  }
}finally{
  clearTimeout(timer);
  server.close();
  if(browser.exitCode===null){
    const done=once(browser,'exit');
    const stop=setTimeout(()=>browser.kill(),3500);
    await send('Browser.close',{},null).catch(()=>{});
    await done;
    clearTimeout(stop);
  }
  rmSync(profile,{recursive:true,force:true,maxRetries:4});
}
