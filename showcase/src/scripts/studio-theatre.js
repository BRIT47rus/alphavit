(() => {
  const actors = {cat:'Буквоша',bunny:'Зайка',fox:'Лисёнок',owl:'Совёнок',panda:'Панда',bear:'Мишка'};
  const scenes = {forest:'Лес',sea:'Море',night:'Ночь',winter:'Зима'};
  const prompts = {forest:'Встреча в лесу',sea:'Привет с маяка',night:'Поймай звезду',winter:'Снежный танец'};
  const gifts = {none:'Без подарка',crown:'Корона',hat:'Цилиндр',bow:'Бант'};
  const bonuses={none:'Без бонуса',stage:'Сказочная сцена',friend:'Светлячок Искорка'};
  const tasks={default:'По сюжету',together:'Встреча в центре',surprise:'Сюрприз',chase:'Догонялки',mirror:'Повтори танец',jump:'Через лужу'};
  const features={name:'Мультик из имени',drawing:'Оживить рисунок',adapt:'Оживить книгу'};
  const works={savefilm:'Мультиков в альбом',savebook:'Книг в альбом',drawing:'Рисунков на сцену',namefilm:'Мультиков из имени'};
  const metrics={play:'Полные показы',video:'Экспорт видео',gif:'Экспорт GIF',book:'Книги в PDF'};
  const journey={guest:'Открытия без входа',login:'Нажатия «Войти»',registrations:'Регистрации на всём сайте',
    member:'Открытия после входа',cloud:'Сохранения в облако'};
  const periods = {1:'Сегодня',7:'7 дней',30:'30 дней'};
  const validNumber = value => Number.isSafeInteger(value) && value>=0;
  const validChoices = (value,all) => Array.isArray(value) && value.every(id=>Object.hasOwn(all,id))
    && value.length===new Set(value).size;
  const challengeOk=(item,data)=>Object.hasOwn(data.tasks,item.task)
    && Object.hasOwn(bonuses,item.bonus) && Object.hasOwn(gifts,item.gift);
  const dateOk=value=>/^20\d\d-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0,10)===value;
  const check = (config,data) => {
    if (!config || !validChoices(config.actors,actors) || !validChoices(config.scenes,scenes)
      || !Object.hasOwn(gifts,config.gift)) return 'Проверьте выбранные настройки.';
    if (config.actors.filter(id=>['cat','bunny','fox','owl'].includes(id)).length<2) {
      return 'Оставьте хотя бы двух героев из первых четырёх. Они нужны для игры без входа.';
    }
    if (!config.scenes.some(id=>id!=='winter')) return 'Оставьте хотя бы одну из трёх декораций для гостей.';
    if (!config.scenes.includes(config.weekly)) return 'Выберите задание для доступной декорации.';
    if(!challengeOk(config,data)||!Object.keys(features).every(k=>typeof config.features?.[k]==='boolean')
      || !Array.isArray(config.events)||config.events.length>6)return 'Проверьте настройки киностудии.';
    for(const [i,item] of config.events.entries()){
      const label='Событие №'+(i+1)+'. ';
      if(!item||!Object.hasOwn(data.holidays,item.title)||!challengeOk(item,data))return label+'Проверьте настройки.';
      if(!config.scenes.includes(item.weekly))return label+'Выберите сюжет для включённой декорации.';
      if(!dateOk(item.start)||!dateOk(item.end))return label+'Укажите даты начала и окончания.';
      if(item.end<item.start)return label+'Дата окончания раньше начала.';
      const overlap=config.events.slice(0,i).findIndex(e=>e.end>=item.start&&item.end>=e.start);
      if(overlap>=0)return label+'Даты пересекаются с событием №'+(overlap+1)+'.';
    }
    return '';
  };
  function valid(data) {
    return data?.ready===false || (data?.ready===true && validNumber(data.revision)
      && dateOk(data.today) && data.tasks && data.holidays && !check(data.config,data) && typeof data.tracking==='boolean'
      && Object.keys(periods).every(days=>Object.keys({...metrics,...works,...journey}).every(id=>validNumber(data.totals?.[days]?.[id]))));
  }
  const el = (tag,text='') => {
    const node=document.createElement(tag);
    node.textContent=text;
    return node;
  };

  (window.BukwoshaStudioPanels ||= {}).theatre = (root,request) => {
    const find = sel=>root.querySelector(sel);
    const all = sel=>[...root.querySelectorAll(sel)];
    let generation=0, busy=false, original='', conflict=false, period=7, current;
    const message = text=>{find('[data-theatre-status]').textContent=text;};
    const selections = section=>Object.fromEntries([...section.querySelectorAll('select,input[type=date]')].map(e=>[e.name,e.value]));
    const read = ()=>({
      actors:all('[data-actors][aria-pressed=true]').map(b=>b.dataset.actors),
      scenes:all('[data-scenes][aria-pressed=true]').map(b=>b.dataset.scenes),
      ...selections(find('[data-week]')),
      features:Object.fromEntries(all('[data-feature]').map(b=>[b.dataset.feature,b.getAttribute('aria-pressed')==='true'])),
      events:all('[data-holiday]').map(selections),
    });
    const dirty = ()=>!!original && original!==JSON.stringify(read());
    const warning = 'В другой вкладке настройки могли измениться. Обновите данные и проверьте выбор.';
    function paintTotals() {
      all('[data-period]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.period===period)));
      const fillReport=(key,items)=>find('[data-theatre-'+key+']').replaceChildren(...Object.entries(items).map(([id,title])=>{
        const item=el('div'), value=el('dd',current.totals[period][id].toLocaleString('ru-RU'));
        value.dataset.theatreMetric=id;
        item.append(el('dt',title),value);
        return item;
      }));
      fillReport('totals',works);
      fillReport('outputs',metrics);
      fillReport('journey',journey);
      find('[data-theatre-note]').textContent = current.tracking
        ? 'Считаем действия с учётом повторов за календарные дни по Москве, включая сегодня. Данные об авторах в отчёт не попадают.'
        : 'Сбор действий отключён. Для него включите presence_enabled на сервере. Общее число регистраций берём из базы аккаунтов.';
    }
    function controls() {
      const draft=read(), problem=check(draft,current);
      all('[data-task-preview]').forEach((el,i)=>{
        const item=i?draft.events[i-1]:draft;
        el.hidden=item.task==='default';
        el.textContent=el.hidden?'':current.tasks[item.task];
      });
      find('[data-add-event]').disabled=busy||draft.events.length>=6;
      all('[data-event-state]').forEach((el,i)=>{
        const item=draft.events[i];
        const status=!item.start||!item.end?'Укажите даты':item.start>current.today?'Впереди':item.end<current.today?'Завершено':'Сегодня';
        el.textContent='№'+(i+1)+' · '+status;
      });
      const changed=dirty();
      find('[data-theatre-issue]').textContent=conflict ? warning : problem;
      find('[data-theatre-publish]').disabled=busy || conflict || !changed || !!problem;
      find('[data-theatre-restore]').disabled=busy || !changed;
      find('[data-theatre-state]').textContent=changed ? 'Выбор ещё не опубликован.' : 'Сейчас на сайте';
    }
    function select(parent,name,label,items,value){
      const field=el('label',label), choice=el('select');
      choice.name=name;
      for(const [id,title] of Object.entries(items))choice.add(new Option(title,id));
      choice.value=value;
      field.append(choice);
      parent.append(field);
    }
    function challenge(parent,config){
      select(parent,'weekly','Сюжет',prompts,config.weekly);
      const labels=Object.fromEntries(Object.entries(current.tasks).map(([id,title])=>[id,tasks[id]||title]));
      select(parent,'task','Что сделать',labels,config.task);
      select(parent,'gift','Костюм для всех',gifts,config.gift);
      select(parent,'bonus','Бонус для всех',bonuses,config.bonus);
      const preview=el('p');
      preview.dataset.taskPreview='';
      preview.setAttribute('aria-live','polite');
      parent.append(preview);
    }
    function addEvent(item){
      const row=el('div'), head=el('div'), state=el('b'), fields=el('div'), remove=el('button','Убрать');
      row.dataset.holiday='';
      state.dataset.eventState='';
      fields.className='cin-event-fields';
      head.className='st-row';
      remove.type='button';
      remove.onclick=()=>{
        row.remove();
        changed();
        find('[data-add-event]').focus();
      };
      head.append(state,remove);
      select(fields,'title','Праздник',current.holidays,item.title);
      for(const [name,title] of [['start','Начало'],['end','Последний день']]){
        const field=el('label',title), date=el('input');
        date.type='date';date.name=name;date.value=item[name];
        date.min='2000-01-01';date.max='2099-12-31';date.required=true;
        field.append(date);
        fields.append(field);
      }
      challenge(fields,item);
      row.append(head,fields);
      find('[data-events]').append(row);
      return row;
    }
    function fill(config) {
      for (const key of ['actors','scenes']) {
        for (const b of all('[data-'+key+']')) b.setAttribute('aria-pressed',String(config[key].includes(b.dataset[key])));
      }
      for(const b of all('[data-feature]'))b.setAttribute('aria-pressed',String(config.features[b.dataset.feature]));
      const week=find('[data-week]');
      week.replaceChildren();
      challenge(week,config);
      find('[data-events]').replaceChildren();
      config.events.forEach(addEvent);
      const live=config.events.find(e=>e.start<=current.today&&current.today<=e.end);
      find('[data-active-event]').textContent=live?'Сегодня проходит «'+current.holidays[live.title]+'». После праздника вернётся обычное задание.':'Сегодня действует обычное задание недели.';
      original=JSON.stringify(read());
      controls();
    }
    function changed(){
      message('');
      controls();
    }
    function render(data) {
      current=data;
      conflict=false;
      original='';
      find('[data-theatre-initial]').hidden=data.ready;
      find('[data-theatre-body]').hidden=!data.ready;
      if (!data.ready) return;
      paintTotals();
      fill(data.config);
    }
    function init() {
      root.innerHTML=`
        <div class="st-title">
          <h2>Киностудия</h2>
          <div class="st-row">
            <a class="st-btn" href="/teatr/" target="_blank" rel="noopener noreferrer">Открыть студию ↗</a>
            <button type="button" data-theatre-reload>Обновить</button>
          </div>
        </div>
        <section class="st-panel" data-theatre-initial hidden>
          <h3>Подключение киностудии</h3>
          <p>Появятся настройки сцены, облачные альбомы и счётчики действий. Для них нужны три отдельные таблицы. Существующие данные семей сохранятся.</p>
          <button type="button" class="st-primary" data-theatre-setup>Подключить киностудию</button>
        </section>
        <div data-theatre-body hidden>
          <div class="st-row" role="group" aria-label="Период отчёта" data-theatre-periods></div>
          <dl class="st-numbers" data-theatre-totals></dl>
          <dl class="st-numbers" data-theatre-outputs></dl>
          <details class="st-panel cin-journey">
            <summary>От первого визита до облака</summary>
            <dl class="st-numbers" data-theatre-journey></dl>
            <p>Открытия и действия в мастерских считаются с повторами. Регистрации охватывают весь сайт. События не связаны с людьми, поэтому по ним нельзя измерить конверсию отдельных посетителей.</p>
          </details>
          <p data-theatre-note></p>
          <form>
            <fieldset>
              <div class="cin-columns">
                <section class="st-panel">
                  <h3 id="cin-actors">Герои</h3>
                  <p>Оставьте двух или больше из первых четырёх.</p>
                  <div class="cin-grid" data-theatre-actors role="group" aria-labelledby="cin-actors"></div>
                  <h3 id="cin-scenes">Декорации</h3>
                  <p>Оставьте лес, море или ночь для гостей.</p>
                  <div class="cin-grid" data-theatre-scenes role="group" aria-labelledby="cin-scenes"></div>
                  <h3 id="cin-features">Инструменты</h3>
                  <p>Включённые инструменты доступны при создании работ. Сохранённые фильмы останутся в альбомах.</p>
                  <div class="cin-grid" data-theatre-feature role="group" aria-labelledby="cin-features"></div>
                </section>
                <section class="st-panel">
                  <h3>Задание недели</h3>
                  <p data-active-event></p>
                  <div data-week></div>
                  <p>Костюм и бонус можно открыть всем семьям на время. Заработанные награды и оплаченные подписки сохранятся.</p>
                </section>
              </div>
              <section class="st-panel cin-calendar">
                <h3>Праздничный календарь</h3>
                <p>Задайте до шести праздников без пересечения дат. Задание и подарки сменятся в полночь по Москве и будут действовать до конца последнего дня праздника.</p>
                <div data-events></div>
                <button type="button" data-add-event>＋ Добавить праздник</button>
              </section>
              <div class="st-row cin-actions">
                <b data-theatre-state></b>
                <button type="button" data-theatre-restore>Отменить правки</button>
                <button type="submit" class="st-primary" data-theatre-publish>Опубликовать настройки</button>
              </div>
              <p data-theatre-issue class="st-error" role="alert"></p>
            </fieldset>
          </form>
        </div>
        <p data-theatre-status role="status"></p>`;
      for (const [days,title] of Object.entries(periods)){
        const button=el('button',title);
        button.type='button';
        button.dataset.period=days;
        button.onclick=()=>{period=+days; paintTotals();};
        find('[data-theatre-periods]').append(button);
      }
      for(const [key,items] of [['actors',actors],['scenes',scenes],['feature',features]]) {
        for(const [id,title] of Object.entries(items)) {
          const button=el('button',title);
          button.type='button';
          button.dataset[key]=id;
          button.onclick=()=>{
            button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
            changed();
          };
          find('[data-theatre-'+key+']').append(button);
        }
      }
      find('form').onchange=changed;
      find('[data-add-event]').onclick=()=>{
        const draft=read();
        if(busy||draft.events.length>=6)return;
        const day=current.today;
        const row=addEvent({...draft,title:Object.keys(current.holidays)[0],start:day,end:day});
        changed();
        row.querySelector('select').focus();
      };
      find('[data-theatre-setup]').onclick=()=>{
        if (!busy && confirm('Создать недостающие таблицы и подключить киностудию на сайте?')) {
          send('setup',{confirmed:true});
        }
      };
      find('[data-theatre-reload]').onclick=()=>{
        if (!busy && (!dirty() || confirm('Обновить данные и сбросить неопубликованные изменения?'))) load();
      };
      find('[data-theatre-restore]').onclick=()=>{fill(current.config);message('');};
      find('form').onsubmit=event=>{
        event.preventDefault();
        if(busy || conflict || !dirty() || check(read(),current))return;
        if(confirm('Показать выбранные настройки киностудии всем посетителям?')) {
          send('publish',{revision:current.revision,config:read()});
        }
      };
    }
    function reset(){
      generation++;
      busy=conflict=false;
      original='';
      current=null;
      root.replaceChildren();
    }
    async function send(action,extra={}) {
      const id=++generation;
      busy=true;
      find('fieldset').disabled=find('[data-theatre-reload]').disabled=find('[data-theatre-setup]').disabled=true;
      message(action==='load'?'Загружаем настройки…':'Сохраняем изменения…');
      try {
        const data=await request({action:'theatre.'+action,...extra});
        if(id!==generation)return;
        if(!valid(data)) throw Error('Invalid response');
        render(data);
        message(action==='publish'?'Настройки опубликованы.':action==='setup'?'Киностудия подключена.':'');
      } catch(error) {
        if(id!==generation)return;
        if([401,403].includes(error.status))return reset();
        if(action==='publish') {
          conflict=error.code!=='invalid';
          message(conflict?'Запись не подтверждена.':'Проверьте настройки и попробуйте снова.');
        } else message(action==='setup'
          ? 'Не удалось подтвердить подключение. Обновите данные. Если серверу не хватает прав, импортируйте theatre.sql в phpMyAdmin.'
          : 'Не удалось загрузить настройки. Попробуйте обновить данные.');
      } finally {
        if(id===generation) {
          busy=false;
          find('fieldset').disabled=find('[data-theatre-reload]').disabled=find('[data-theatre-setup]').disabled=false;
          if(current?.ready)controls();
        }
      }
    }
    function load(){
      if(!find('form'))init();
      return send('load');
    }
    return {load,reset,dirty,busy:()=>busy};
  };
})();
