import { ports,mapUrl,kitUrl,routes } from './trip-content.mjs';
import { BUKVY_ZADANIYA } from '../src/data/bukvyZadaniya.mjs';
import { AVTO_SOUNDS } from '../src/data/avtomatizatsiya.mjs';

export const tales=[
  ['pond','/poleznoe/rybka-ishchet-mamu/','Как рыбка искала маму','Помогите рыбке найти дорогу домой. Читайте сказку вместе, слушайте слова и выбирайте картинки. В конце соберите слово из двух слогов.',
    [['Маленькая рыбка играла в прятки. Она так ловко спряталась в траве, что даже мама её не заметила.','Найди рыбку','ryba',['flower','fish','sun'],[1]],
     ['Пуша увидел на воде золотой хвостик. «Плыви за мной!» Но на чём зайчонок догонит рыбку?','Выбери лодку','lodka',['boat','sun','flower'],[0]],
     ['На другом берегу кто-то тихонько плеснул хвостом. Кого позовёт малышка?','Собери слово МАМА','mama',['МА','МО','МА'],[0,2]],
     ['Из-под листа кувшинки выплыла мама. Теперь две рыбки пускают пузыри. Один большой, другой маленький!','Рыбка дома','mama']],
    'Покажите ладошками, как плывут маленькая и большая рыбки. Что могла сказать мама при встрече?','syllables'],
  ['seed','/poleznoe/pusha-i-semechko/','Пуша и маленькое семечко','Сказка с игрой о том, как Пуша вырастил цветок. Слушайте слова и подбирайте картинки. Вспомните вместе, что нужно ростку.',
    [['Из щели в старом горшке выглянул зелёный носик. «Мне бы капельку воды», — прошептал он.','Кто принесёт дождь?','oblako',['sun','boat','cloud'],[2]],
     ['Дождь умыл листочки. Теперь росток дрожал от холода. Пуша попросил небо согреть малыша.','Найди солнце','solnce',['fish','sun','cloud'],[1]],
     ['Наутро Пуша увидел бутон. Ветерок шепнул ему доброе слово, и лепестки раскрылись.','Что выросло?','cvetok',['flower','boat','fish'],[0]],
     ['На цветок опустилась бабочка. Пуша совсем тихо сел рядом. Так у маленького ростка появилось сразу два друга.','Бабочка прилетела!','babochka']],
    'Сложите ладони бутоном и медленно раскройте пальчики. Придумайте, что ветерок сказал цветку.','circles']
];
export const shelf=`<section class="section-card"><h2>Сказки с заданиями</h2><nav class="ap-links"><a href="/poleznoe/zvezda-dlya-pushi/">Звезда для Пуши</a>${tales.map(([,path,name])=>`<a href="${path}">${name}</a>`).join('')}</nav></section>`;
export function talePages(paths){
  return tales.map(([key,url,name,description,chapters,after,id])=>[url,name,description,
    `<section class="section-card" id="star-story" data-tale="${key}" aria-label="${name}">
       <h2>Читаем по очереди</h2>${chapters.map(([text])=>`<p>${text}</p>`).join('')}
     </section><script type="application/json" data-chapters>${JSON.stringify(chapters)}</script>
     <section class="section-card"><h2>После сказки</h2><p>${after}</p><nav class="ap-links"><a href="${paths[id]}#adventure">К игре на острове</a><a href="${kitUrl}#sheet-${id}">Задание на бумаге</a></nav></section>`]);
}
export const report=`<section class="section-card" id="family"><h2>Для родителей · дневник занятий</h2>
  <p>Здесь видны игры этого профиля на устройстве с момента появления дневника. Задания с подсказкой или ошибкой можно повторить. Это история занятий, а не оценка произношения.</p>
  <div data-ws-report></div><nav class="ap-links"><a href="${kitUrl}#sheet-passport">Паспорт путешественника</a><a href="${kitUrl}#sheet-stamps">Наклейки островов</a></nav></section>`;
export function workshopData(activities){
  const paths=routes(activities);
  const routesById=Object.fromEntries(ports.map(([id,name])=>[id,[name,paths[id]]]));
  return `<script type="application/json" data-workshop>${JSON.stringify(routesById)}</script>`;
}
const slugs=new Set(BUKVY_ZADANIYA.map(x=>x.slug));
const sounds=new Set(AVTO_SOUNDS.map(x=>x.slug));
export function practice(id,url){
  const sound=url.match(/\/(zvuk-[a-z]+)\//)?.[1];
  const letter=id==='letters'?url.split('/').at(-2):sound?.slice(5);
  const links=[];
  if(slugs.has(letter)){
    links.push(['/raskraski/bukva-'+letter+'/','Раскраска'],['/pechat/propisi/bukva-'+letter+'/','Пропись']);
    if(id!=='letters')links.push(['/pechat/logopediya/bukvy/'+letter+'/#adventure','Собрать букву']);
    if(id!=='voice'&&sounds.has('zvuk-'+letter))links.push(['/pechat/avtomatizatsiya-zvukov/zvuk-'+letter+'/vypusk-1/#adventure','Поезд звуков']);
    if(id!=='circles'&&['r','l','sh','s'].includes(letter))links.push(['/pechat/kruzhochki/zvuk-'+letter+'/#adventure','Повторить слоги']);
  }else links.push(['/pechat/propisi/','Прописи'],['/raskraski/','Раскраски']);
  const tale=tales[(['circles','magic','houses','mosaic','letters'].includes(id)?1:0)];
  links.push([tale[1],tale[2]],[kitUrl+'#sheet-diploma-'+id,'Диплом острова'],[mapUrl+'#family','Дневник занятий']);
  return links;
}
export function related(url,html){
  const slug=url.match(/^\/(?:raskraski|pechat\/propisi)\/bukva-([a-z]+)\/$/)?.[1];
  if(slugs.has(slug)){
    const letter=BUKVY_ZADANIYA.find(b=>b.slug===slug).letter;
    return html.replace('</main>',`<p class="section-card"><a href="/pechat/logopediya/bukvy/${slug}/#adventure">Собрать букву ${letter} в мастерской Буквоши</a></p></main>`);
  }
  if(url==='/skazki/')return html.replace('</main>',shelf+'</main>');
  return html;
}
