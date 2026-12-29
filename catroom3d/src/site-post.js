// Only the portal and its room see this parcel. Game receipts stay in mailstore.
import {read,write,currentProfile,profile} from './book.js';
import {cardFor as gameCard,playUrl as gameUrl} from './post.js';
import * as gamePost from './mailstore.js';
import {gardenKeepsakes,gardenUrl} from './garden-keepsakes.js';

export const gardenCard=Object.freeze({
  id:'garden-quest',section:-1,zone:'hall',model:'firefly',
  title:'Сад слов',name:'Светлячок Пуши',
  task:'Выполни пять поручений Пуши в Саду слов.',
  effect:'Из фонарика вылетит светлячок. Проследи за ним вместе с котёнком!',
  say:'Смотри, светлячок из сада!'
});

export const cardFor=id=>id===gardenCard.id?gardenCard:gameCard(id);
export const playUrl=id=>id===gardenCard.id?gardenUrl:gameUrl(id);
export function deliveries(){
  const ids=gamePost.deliveries();
  if(gardenKeepsakes().parcel)ids.push(gardenCard.id);
  return ids;
}
export function unopened(){
  const ids=gamePost.unopened();
  if(gardenKeepsakes().parcel&&read('gardenParcelSeen',false)!==true)ids.push(gardenCard.id);
  return ids;
}
// A kitten may point to a delivery once. Only openMail actually unpacks it.
export function newParcelWaiting(){
  const shown=read('metParcels',[]);
  return currentProfile()===profile&&unopened().some(id=>!Array.isArray(shown)||!shown.includes(id));
}
export function rememberParcels(){
  if(currentProfile()===profile)write('metParcels',unopened());
}
export function openMail(id){
  if(currentProfile()!==profile)return false;
  if(id!==gardenCard.id)return gamePost.openMail(id);
  if(!gardenKeepsakes().parcel)return false;
  write('gardenParcelSeen',true);
  return read('gardenParcelSeen',false)===true;
}
