import test from 'node:test';
import assert from 'node:assert/strict';
import {bookPages} from '../src/scripts/memory-paper.js';
import {makeBookPdf} from '../src/scripts/memory-pdf.js';

const fresh={letters:[],flowers:[],stories:[],words:[],drawings:[]};

test('Первая книга доступна без отметок и не приписывает достижений',()=>{
  const pages=bookPages(fresh,' ','mint',[]);
  assert.deepEqual(pages.map(p=>p.type),['cover','hello','home','draw']);
  assert.deepEqual(pages[0].items,[]);
  assert.equal(pages[0].color,'mint');
  assert.equal(pages.some(p=>p.items.some(s=>s.includes('undefined'))),false);
});

test('Имя видно на обложке и в сказке, рисунки попадают в книгу по выбору',()=>{
  const data={...fresh,letters:['А','Ё'],flowers:['МАК'],words:['МАК','МАМА'],stories:['Репка'],
    drawings:[{title:'Лист',image:'first'},{title:'Звезда',image:'second'}]};
  const pages=bookPages(data,' Саша  ','sky',[data.drawings[1]]);
  assert.equal(pages[0].items[0],'Саша');
  assert.ok(pages[1].items.includes('— Саша, смотри!'));
  assert.ok(pages.at(-2).items.includes('— Спасибо, Саша!'));
  assert.deepEqual(pages.map(p=>p.type),['cover','hello','letters','garden','words','stories','art','home','draw']);
  assert.equal(pages.find(p=>p.type==='art').image,'second');
  assert.equal(pages.some(p=>p.image==='first'),false);
});

test('В PDF ровно один лист А5 на страницу. Смещения учитывают все бинарные байты',async()=>{
  const jpg=new Blob([Uint8Array.of(255,216,195,169,0,10,255,217)],{type:'image/jpeg'});
  const pdf=makeBookPdf([jpg,jpg,jpg],1480,2100);
  assert.equal(pdf.type,'application/pdf');
  const bytes=Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  assert.equal(bytes.match(/\/Type \/Page /g).length,3);
  assert.equal(bytes.match(/\/MediaBox \[0 0 419.53 595.28\]/g).length,3);
  const xref=Number(bytes.match(/startxref\n(\d+)/)[1]);
  const table=bytes.slice(xref).split('\n');
  assert.deepEqual(table.slice(0,2),['xref','0 10']);
  for(let id=1;id<=9;id++){
    const offset=Number(table[2+id].slice(0,10));
    assert.ok(bytes.slice(offset).startsWith(id+' 0 obj\n'));
  }
});
