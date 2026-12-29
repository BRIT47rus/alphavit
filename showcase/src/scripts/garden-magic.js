import {magicWords} from './adventure-plan.js';
import {audioOf} from './reading-plan.js';
import {gardenScene} from './word-garden.js';
import {practiceTarget} from './lesson-practice.js';

// Each word has its own bookmark. Showing the magic never advances the six
// garden stages, changes the selected flower or writes to the room's climate.
export function beginMagic(plan,requested,quiet,ui){
  const {node,row,button,link,open,save,say,shuffle,today,home,still}=ui;
  const {magic}=plan;
  const pending=w=>magic[w.id]?.part||magic[w.id]?.helped;
  const first=requested||magicWords.find(pending)||magicWords.find(w=>!magic[w.id]?.first)||magicWords[0];
  function round(word,silent=false){
    const {id,parts,message}=word;
    const effect=id.slice('chudo-'.length),name=parts.join('');
    const state=magic[id]||{first:'',date:'',part:0,helped:false};
    const scene=gardenScene({...plan.garden,night:false},'',null,['luna','oblako']);
    scene.classList.add('mg-scene');
    scene.setAttribute('aria-label','Поляна у домика Пуши');
    const cat=node('span','mg-cat'),wing=node('span','mg-wing',node('span','aj-wings'));
    const rain=node('span','mg-rain'),sparks=node('span','mg-sparks');
    for(let i=0;i<12;i++){
      const spark=node('i','',i%3?'✦':'✧');
      const a=i/6*Math.PI;
      spark.style.setProperty('--dx',(Math.sin(a)*31)+'%');
      spark.style.setProperty('--dy',(Math.cos(a)*39)+'%');
      sparks.append(spark);
    }
    for(const layer of [cat,rain,sparks,wing]){
      layer.setAttribute('aria-hidden','true');scene.append(layer);
    }
    const field=node('div','mg-field'),sample=node('strong','mg-sample',name);
    const slots=row(...parts.map((part,i)=>node('b','aj-slot'+(i<state.part?' aj-filled':''),i<state.part?part:'·')));
    slots.setAttribute('aria-hidden','true');
    const choices=row(),actions=row(),prompt=node('p','mg-prompt');
    prompt.setAttribute('role','status');
    const list=row();
    list.setAttribute('role','group');
    list.setAttribute('aria-label','Выбери другое слово');
    list.classList.add('mg-list');
    for(const item of magicWords){
      const title=item.parts.join('');
      const tab=button(item.icon,()=>round(item));
      tab.setAttribute('aria-label','Собрать слово '+title);
      tab.title=title;
      tab.setAttribute('aria-pressed',String(item===word));
      if(magic[item.id]?.first)tab.classList.add('mg-earned');
      list.append(tab);
    }
    function listen(){
      if(scene.dataset.effect)say('words/'+effect);
      else say('actions/soberislovo','words/'+effect);
    }
    const store=()=>{magic[id]=state;save()};
    function hint(){
      const target=parts[state.part];
      state.helped=true;
      practiceTarget(target,true,id);store();
      for(const b of choices.children)b.classList.toggle('aj-hint',!b.disabled&&b.textContent===target);
      prompt.textContent='Найди «'+target+'».';
      say(audioOf(target));
    }
    function animate(){
      if(still()||matchMedia('(prefers-reduced-motion: reduce)').matches||!scene.animate)return;
      // Use current rectangles after layout, including after a phone rotation.
      scene.classList.remove('mg-moving');
      const rect=scene.getBoundingClientRect();
      scene.classList.add('mg-moving');
      for(const [i,tile] of Array.from(slots.children).entries()){
        const start=tile.getBoundingClientRect();
        const dx=rect.left+rect.width*.43-start.left-start.width/2;
        const dy=rect.top+rect.height*.62-start.top-start.height/2;
        const letter=tile.cloneNode(true);
        letter.className='mg-flight';
        letter.style.left=start.left-rect.left+'px';
        letter.style.top=start.top-rect.top+'px';
        scene.append(letter);
        const flight=letter.animate([
          {transform:'translate(0,0)',opacity:0},
          {transform:'translate('+dx*.45+'px,'+dy*.6+'px)',opacity:1,offset:.46},
          {transform:'translate('+dx+'px,'+dy+'px) scale(.5)',opacity:0}
        ],{duration:570,delay:i*55,fill:'both'});
        flight.onfinish=flight.oncancel=()=>letter.remove();
      }
    }
    function finish(){
      if(!state.helped)practiceTarget(parts[0],false,id);
      if(!state.first){
        state.first=state.helped?'helped':'solo';
        state.date=today();
      }
      state.part=0;state.helped=false;store();
      scene.dataset.effect=effect;
      scene.classList.toggle('is-night',effect==='luna');
      scene.setAttribute('aria-label',message);
      prompt.textContent=message;
      sample.hidden=true;
      choices.remove();
      list.querySelector('[aria-pressed=true]').classList.add('mg-earned');
      const next=magicWords.find(w=>!magic[w.id]?.first);
      const again=button('Оживить ещё',()=>{animate();listen()});
      const go=next?button('Дальше →',()=>round(next),'aj-go'):link('Моя книга','/kniga-na-pamyat/');
      if(!next)go.classList.add('aj-go');
      actions.replaceChildren(again,go);
      if(effect==='kot')actions.append(link('К котёнку','/kot/'));
      else if(!next)actions.append(button('В сад',home));
      go.focus({preventScroll:true});
      animate();say('words/'+effect,'frazy/verno');
    }
    const order=shuffle(parts.map((_,i)=>i));
    if(order.every((index,i)=>parts[index]===parts[i]))order.reverse();
    for(const index of order){
      const part=parts[index];
      const tile=button(part,()=>{
        if(tile.disabled||scene.dataset.effect)return;
        if(part!==parts[state.part])return hint();
        const slot=slots.children[state.part++];
        slot.textContent=part;slot.classList.add('aj-filled');
        tile.disabled=true;
        prompt.textContent='';
        for(const b of choices.children)b.classList.remove('aj-hint');
        if(state.part===parts.length)return finish();
        store();say(audioOf(part));
      },'aj-letter');
      tile.disabled=index<state.part;
      choices.append(tile);
    }
    actions.append(button(silent?'▶ Слушать':'Повторить',listen),button('💡 Подсказка',hint));
    field.append(sample,slots,choices,prompt,actions);
    const view=node('div','mg-view',scene,field,list);
    open('Оживи слово',listen,silent,view);
  }
  round(first,quiet);
}
