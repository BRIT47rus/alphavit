import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {gzipSync} from 'node:zlib';

// Local entry scripts and their static ESM imports. No inline code, dynamic
// imports, service worker, analytics or browser cache assumptions.
export function scriptWeight(dist,page='index.html'){
  const files=new Map();
  function visit(src,base){
    const url=new URL(src,base);
    if(url.origin!=='https://local.test'||files.has(url.pathname))return;
    const code=readFileSync(join(dist,url.pathname),'utf8');
    files.set(url.pathname,gzipSync(code).length);
    for(const [,dep] of code.matchAll(/^\s*(?:import|export)\s*(?:(?:[\w$*,\s]+)?(?:\{[^}]*\})?\s*from\s*)?['"]([./][^'"]+)['"]/gm))visit(dep,url);
  }
  const html=readFileSync(join(dist,page),'utf8');
  for(const [,src] of html.matchAll(/<script\b[^>]*?\ssrc=["']([^"']+)["']/gi))visit(src,new URL(page,'https://local.test/'));
  return {gzipBytes:[...files.values()].reduce((a,b)=>a+b,0),files:Object.fromEntries(files)};
}
