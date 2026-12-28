import {read} from './book.js';

export const adventureKey='bukwosha_adventure_v1';
export const adventureGuests=['hare','pup','squirrel','penguin','owl'];
export function metOnMap(id,plan=read(adventureKey)){
  if(id==='hare')return plan?.stage===4;
  const index=adventureGuests.indexOf(id);
  return index>0&&Array.isArray(plan?.done)&&plan.done.includes(index+3);
}
