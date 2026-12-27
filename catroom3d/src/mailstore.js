import {cardFor,cards,localSite,roomUrl} from './post.js';
import {read,write,suffix} from './book.js';

const key='petPost_v1';
const cookieKey=()=>'bukwosha_post'+suffix;
export function isGame(){
  return typeof location!=='undefined'&&(location.hostname==='game.bukwosha.ru'||localSite());
}
const valid=ids=>Array.isArray(ids)?ids.filter(id=>!!cardFor(id)):[];
function transferred(){
  try{
    const c=document.cookie.split(/; */).find(pair=>pair.startsWith(cookieKey()+'='));
    return valid(c?.slice(cookieKey().length+1).split('.'));
  }catch{return []}
}
// The cookie contains only allow-listed route keys. It never contains artwork or names.
export function deliveries(){
  const local=valid(read(key,[])),remote=localSite()?[]:transferred();
  const ids=[...new Set([...local,...remote])];
  if(ids.length!==local.length)write(key,ids);
  return ids;
}
export function unopened(){
  const seen=new Set(valid(read('petPostSeen',[])));
  return deliveries().filter(id=>!seen.has(id));
}
export function openMail(id){
  if(!deliveries().includes(id))return false;
  write('petPostSeen',[...new Set([...valid(read('petPostSeen',[])),id])]);
  return true;
}
export function deliver(id){
  if(!cardFor(id)||!isGame())return false;
  const ids=deliveries(),fresh=!ids.includes(id);
  if(fresh){ids.push(id);write(key,ids)}
  if(localSite())return fresh;
  try{
    document.cookie=cookieKey()+'='+ids.join('.')+'; Max-Age=31536000; Path=/; SameSite=Lax'+(localSite()?'':'; Domain=bukwosha.ru; Secure');
  }catch{}
  return fresh;
}
export function deliverPath(count){
  return [10,20,33].filter(n=>count>=n&&deliver('path'+n)).map(n=>'path'+n);
}
export function mailboxProgress(){
  const ids=new Set(deliveries());
  return {count:cards.filter(c=>c.section!==4&&ids.has(c.id)).length,pending:unopened().length};
}
export function visitRoom(id){
  if(isGame()&&typeof window!=='undefined'&&window.top===window)location.assign(roomUrl(id));
}
