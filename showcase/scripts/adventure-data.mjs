import fs from 'node:fs';
import { BUKVY_ZADANIYA, BZ_WORDS } from '../src/data/bukvyZadaniya.mjs';
import { AVTO_SOUNDS } from '../src/data/avtomatizatsiya.mjs';
import { PERVYE_BUKVY } from '../src/data/pervye-bukvy.mjs';
import { PAROLI } from '../src/data/paroli.mjs';
import { VB_SHEETS } from '../src/data/volshebnaya-bukva.mjs';
import { KRUGI, SYLLABLE_AUDIO } from '../src/data/kruzhochki.mjs';
import { GS_SHEETS, GS_AUDIO, gsKind } from '../src/data/glasnye-soglasnye.mjs';
import { PZ_SHEETS } from '../src/data/pervyj-zvuk.mjs';
import { TM_SHEETS } from '../src/data/tverdye-myagkie.mjs';
import { MZ_SHEETS, MZ_COLORS } from '../src/data/volshebnaya-mozaika.mjs';

export const alphabet = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
export const roomUrl = '/poleznoe/komnata-bukvoshi/';
export const paperUrl = '/pechat/logopedicheskie-igry/';
export const themes = {
  dz: ['Карта заданий','Пройдите маршрут вместе с Буквошей. Отмечайте выполненные задания в списке, чтобы котёнок добрался до сундука.','rug','Коврик','passport','voice','circles'],
  letters: ['Мастерская букв','Соберите букву по контуру сверху вниз. Когда все детали встанут на место, появится слово с этой буквой.','shelf','Книжный шкаф','abc','first','houses'],
  voice: ['Поезд звуков','Назовите картинку или прочитайте слог. Найдите такой же ответ внизу, чтобы прицепить вагон.','tank','Аквариум','train','circles','soft'],
  key: ['Сейф с секретом','Назовите картинки по порядку. Первые буквы образуют код, который откроет сейф.','lamp','Ночник','code','first','syllables'],
  syllables: ['Рыбалка со слогами','Ловите рыбок с последними слогами двух слов. Соедините слоги и прочитайте новое слово.','chair','Кресло','puzzles','key','magic'],
  magic: ['Лаборатория слов','Отправьте букву в котёл и посмотрите, как изменится слово. Для некоторых превращений подходит несколько букв.','plant','Растение','memory','syllables','key'],
  circles: ['Из гусеницы в бабочку','Повторите слог и найдите его в начале слова. С каждым ответом гусеница подрастает.','bear','Мишка','diploma','voice','first'],
  houses: ['Город букв','Отправляйте гласные буквы в красный дом, а согласные в синий. В домиках зажгутся окна.','frame','Картина','houses','letters','soft'],
  first: ['Буква под лупой','Назовите предмет. Прислушайтесь к первому звуку и выберите букву, с которой начинается слово.','books','Книжки','memory','key','soft'],
  soft: ['Камень или облако','Послушайте слово или слог. Твёрдый первый согласный отправьте к камню, мягкий к облаку.','ball','Мяч','board','first','houses'],
  mosaic: ['Живая мозаика','Найдите букву по цветному ключу. Соберите все слои картинки и посмотрите, как поднимутся кубики.','blocks','Кубики','stickers','letters','magic'],
};

const exists = file => fs.existsSync(new URL('../src/assets/'+file,import.meta.url));
const clip = name => name && exists('audio/'+name+'.mp3') ? '/audio/'+name+'.mp3' : '';
const word = (item, folder) => {
  const name = item.w || item.word || item.text;
  const meta = BZ_WORDS[name.toLowerCase()];
  const image = item.img || (item.folder || folder ? (item.folder || folder)+'/'+item.slug+'.webp'
    : ['pervye-bukvy','paroli','volshebnaya-bukva'].map(dir=>dir+'/'+item.slug+'.webp').find(exists));
  const audio = item.text || item.syllable ? 'slogi/'+SYLLABLE_AUDIO[name.toLowerCase()] :
    'words/'+(item.audio || meta?.audio || (item.slug==='uha'?'ukha':item.slug));
  return {name:name.toUpperCase(), img:image && exists(image) ? '/img/'+image : '', icon:item.emoji || meta?.emoji, audio:clip(audio)};
};

const exercises = {
  letters: BUKVY_ZADANIYA, key:PERVYE_BUKVY, syllables:PAROLI, magic:VB_SHEETS,
  circles:KRUGI,houses:GS_SHEETS,first:PZ_SHEETS,soft:TM_SHEETS,mosaic:MZ_SHEETS,
};
function trainStops(sound, issue) {
  const blocks = sound.issues ? sound.issues[issue-1].blocks.map(id=>sound.blocks.find(b=>b.id===id)) : sound.blocks;
  const stops = blocks.flatMap(b => {
    const game=b.games[0];
    const items = game.items || game.pairs?.map(x=>x.left) || game.questions.flatMap(q=>
      q.imgSay ? [{word:q.imgSay,img:q.img}] : q.options.filter(o=>!o.correct).map(o=>({word:o.text,img:o.img})));
    return items.filter(x=>x.target!==false && (x.img || x.emoji || x.syllable)).map(x=>
      word({...x, slug:x.img?.split('/').pop().split('.')[0]}));
  });
  return [...new Map(stops.map(x=>[x.name,x])).values()];
}

export function rounds(id, slug, issue) {
  if (id==='voice') {
    const sound=AVTO_SOUNDS.find(s=>s.slug===slug);
    const stops=trainStops(sound,issue);
    if(stops.length<2) throw Error('Нет заданий для поезда '+slug);
    return stops;
  }
  const sheet = exercises[id].find(s=>s.slug===slug);
  switch(id) {
    case 'letters': return [{name:sheet.letter,audio:clip(GS_AUDIO[sheet.letter]), example:sheet.keyword.toUpperCase()}];
    case 'key': return sheet.items.map(it=>({name:it.answer,clues:it.clues.map(c=>word(c))}));
    case 'syllables': return sheet.items.map(it=>({name:it.answer, clues:[it.a,it.b].map(c=>({...word(c,'paroli'),parts:c.syl.map(s=>s.toUpperCase())}))}));
    case 'magic': return sheet.items.map(it=>({
      ...word(it,'volshebnaya-bukva'),
      spells:[{add:it.add,word:it.answer,emoji:it.resultEmoji},...it.alts].map(spell=>{
        const img=BZ_WORDS[spell.word]?.img;
        return {add:spell.add,...word({...spell,img:img && img+'.webp'})};
      })
    }));
    case 'circles': return sheet.rows.map(it=>({...word(it,'kruzhochki'),answer:it.syllable.toUpperCase(),audio:clip('slogi/'+SYLLABLE_AUDIO[it.syllable])}));
    case 'houses': return sheet.letters.map(name=>({name,answer:gsKind(name),audio:clip(GS_AUDIO[name])}));
    case 'first': return sheet.items.map(it=>({...word(it),answer:it.letter}));
    case 'soft': return sheet.items.map(it=>({...word(it),answer:it.answer}));
    case 'mosaic': return sheet.legend.map(({letter,color})=>({
      name:letter.toUpperCase(),color,label:MZ_COLORS[color].name,rows:sheet.rows,word:sheet.word
    }));
  }
}
export function firstRoute(id,base) {
  return id==='voice' ? base+AVTO_SOUNDS[0].slug+'/vypusk-1/' : id==='dz' ? base : base+exercises[id][0].slug+'/';
}
