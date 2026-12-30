import { actors,locations,validBook,copyBook,cover } from './theatre-book-model.js';
import { storyPaths } from './theatre-story.js';

// A movie keeps only the numbered line of each illustrated page. No page text or voices.
export function adaptBook(book,music=false){
  if(!validBook(book))return null;
  const scenes=copyBook(book).pages.map(page=>({
    ...page,idea:0,effect:'stars',paths:storyPaths(page.phrase)
  }));
  return {scenes,title:cover(book).title,credits:'',transition:'fade',music,sfx:music};
}

export function asBook(scenes){
  const book={pages:scenes};
  if(!validBook(book))return null;
  return copyBook(book);
}

// Only the offline, two-file demo needs a bridge across separate file: origins.
// Keep the alphabet closed. The code cannot carry names, voice or artwork.
export function demoCode(book,music){
  if(!validBook(book))return '';
  const cast=Object.keys(actors), places=Object.keys(locations);
  return (music?'1':'0')+book.pages.map(p=>''+places.indexOf(p.scene)+cast.indexOf(p.actors[0])+cast.indexOf(p.actors[1])+p.phrase.toString(16)).join('');
}
export function fromDemoCode(code){
  if(typeof code!=='string'||!/^[01](?:[0-3][0-5][0-5][0-9ab]){1,6}$/.test(code))return null;
  const cast=Object.keys(actors), places=Object.keys(locations), pages=[];
  for(let i=1;i<code.length;i+=4)pages.push({scene:places[code[i]],actors:[cast[code[i+1]],cast[code[i+2]]],phrase:parseInt(code[i+3],16)});
  return validBook({pages})?{book:{pages},music:code[0]==='1'}:null;
}
function handoffKey(){
  const profile=localStorage.getItem('bukwosha_family');
  return 'bukwosha_film_draft_'+(/^[123]$/.test(profile)?profile:'0');
}
function offline(){
  return location.protocol==='file:'&&document.documentElement.hasAttribute('data-preview');
}
// One per-tab handoff. No book contents in the website URL or in analytics.
export function sendBook(target,book,music){
  if(!validBook(book))return false;
  const code=demoCode(book,music);
  if(offline()){
    location.assign(target+'#paper='+code);
    return true;
  }
  try{
    sessionStorage.setItem(handoffKey(),code);
    location.assign(target+'#paper');
    return true;
  }catch{return false;}
}
export function getBook(){
  if(offline()&&location.hash.startsWith('#paper='))return fromDemoCode(location.hash.slice(7));
  if(location.hash!=='#paper')return null;
  try{
    const key=handoffKey(), result=fromDemoCode(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    history.replaceState(history.state,'',location.pathname+location.search);
    return result;
  }catch{return null;}
}
