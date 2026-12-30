// Coordinates are in the same XZ plane as the floor and the furniture.
// Rectangles include clearance for the kitten's shoulders.
const extent=3.51;
export function bounds(x,z,rx,rz=rx){return {l:x-rx,r:x+rx,b:z-rz,t:z+rz}}
const clamp=n=>Math.min(extent,Math.max(-extent,n));
const point=(x,z)=>({x:clamp(x),z:clamp(z)});
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const inside=(p,r)=>p.x>r.l&&p.x<r.r&&p.z>r.b&&p.z<r.t;
function corners(r){
 return [point(r.l,r.b),point(r.r,r.b),point(r.l,r.t),point(r.r,r.t)]
}
export function nearest(p,obstacles){
 const q=point(p.x,p.z);
 if(!obstacles.some(r=>inside(q,r)))return q;
 let best=Infinity,at=null;
 function test(x,z){
   const v=point(x,z),d=distance(v,q);
   if(d<best&&!obstacles.some(r=>inside(v,r))){best=d;at=v}
 }
 for(const r of obstacles){
   test(q.x,r.b);test(q.x,r.t);test(r.l,q.z);test(r.r,q.z);
   for(const c of corners(r))test(c.x,c.z)
 }
 if(!at)for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)test(i,j);
 return at||q
}
// Slab test. Travelling along a boundary is safe. A scripted animation
// (e.g. getting out of the bath) may leave the kitten inside a rectangle.
export function clear(a,b,walls){
 for(const r of walls){
   if(inside(a,r))continue;
   let lo=0,hi=1;
   for(const [key,min,max] of [['x',r.l,r.r],['z',r.b,r.t]]){
     const u=a[key],v=b[key]-u;
     if(Math.abs(v)<1e-7){
       if(u<=min||u>=max){hi=-1;break}
     }else{
       const p=(min-u)/v,q=(max-u)/v;
       lo=Math.max(lo,Math.min(p,q));hi=Math.min(hi,Math.max(p,q))
     }
   }
   if(hi-lo>1e-6)return false
 }
 return true
}
export function route(from,to,walls){
 const start={x:from.x,z:from.z},end=nearest(to,walls);
 if(clear(start,end,walls))return [end];
 const nodes=[start,end,...walls.flatMap(corners).filter(p=>!walls.some(r=>inside(p,r)))];
 const dist=nodes.map(()=>Infinity),prev=[],used=new Set();
 dist[0]=0;
 for(;;){
   let i=-1;
   for(let j=0;j<nodes.length;j++)if(!used.has(j)&&Number.isFinite(dist[j])&&(i<0||dist[j]<dist[i]))i=j;
   if(i<0||i===1)break;
   used.add(i);
   for(let j=1;j<nodes.length;j++){
     if(used.has(j))continue;
     const d=dist[i]+distance(nodes[i],nodes[j]);
     if(d<dist[j]&&clear(nodes[i],nodes[j],walls)){prev[j]=i;dist[j]=d}
   }
 }
 if(!Number.isFinite(dist[1]))return [];
 const path=[];
 for(let i=1;i>0;i=prev[i])path.unshift(nodes[i]);
 return path
}
export function furniture(zone){
 const fixed=[
   [-3.35,-2.62,.65,.68]
 ];
 if(zone==='garden')return [[-2.52,-.61,1.02,1],[2.46,-.85,.89,1.68],[-3.23,2.52,.62,.65],[.24,-2.38,.96,.75],[1.56,-2.85,.55,.55]].map(a=>bounds(...a));
 const rooms={
   // Кошачий комплекс, шкафчик у левой стены, сундук под окном.
   hall:[[3.26,-3.14,.91,.93],[-3.34,3.04,.91,1.08],[.2,-3.30,1.1,.78]],
   kitchen:[[1.37,-3.19,2.07,.95],[-3.1,.45,.95,1.04]],
   bath:[[.86,-2.8,2.11,1.15],[-3.53,.42,.71,.95]],
   bedroom:[[1.35,-2.6,2.17,1.27]],
   games:[[-2.86,0,1,.95],[1.37,-2.78,1.59,.66]],
   attic:[[1.44,-3.05,2.33,.81]]
 };
 if(zone==='hall'||zone==='kitchen')fixed.push([2.88,1.72,1.02,.92]);
 return fixed.concat(rooms[zone]||[]).map(a=>bounds(...a))
}

