(() => {
  const actors = {cat:'Буквоша',bunny:'Зайка',fox:'Лисёнок',owl:'Совёнок',panda:'Панда',bear:'Мишка'};
  const scenes = {forest:'Лес',sea:'Море',night:'Ночь',winter:'Зима'};
  const prompts = {forest:'Встреча в лесу',sea:'Привет с маяка',night:'Поймай звезду',winter:'Снежный танец'};
  const gifts = {none:'Без подарка',crown:'Корона',hat:'Цилиндр',bow:'Бант'};
  const metrics = {play:'Показы',video:'Видео',gif:'GIF',book:'Книги'};
  const periods = {1:'Сегодня',7:'7 дней',30:'30 дней'};
  const validNumber = value => Number.isSafeInteger(value) && value>=0;
  const validChoices = (value,all) => Array.isArray(value) && value.every(id=>Object.hasOwn(all,id))
    && value.length===new Set(value).size;
  const check = config => {
    if (!config || !validChoices(config.actors,actors) || !validChoices(config.scenes,scenes)
      || !Object.hasOwn(gifts,config.gift)) return 'Проверьте выбранные настройки.';
    if (config.actors.filter(id=>['cat','bunny','fox','owl'].includes(id)).length<2) {
      return 'Оставьте хотя бы двух героев из первых четырёх. Они нужны для игры без входа.';
    }
    if (!config.scenes.some(id=>id!=='winter')) return 'Оставьте хотя бы одну из трёх декораций для гостей.';
    if (!config.scenes.includes(config.weekly)) return 'Выберите задание для доступной декорации.';
    return '';
  };
  function valid(data) {
    return data?.ready===false || (data?.ready===true && validNumber(data.revision)
      && !check(data.config) && typeof data.tracking==='boolean'
      && Object.keys(periods).every(days=>Object.keys(metrics).every(id=>validNumber(data.totals?.[days]?.[id]))));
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
    const read = ()=>({
      actors:all('[data-actors][aria-pressed=true]').map(b=>b.dataset.actors),
      scenes:all('[data-scenes][aria-pressed=true]').map(b=>b.dataset.scenes),
      weekly:find('[name=weekly]').value, gift:find('[name=gift]').value,
    });
    const dirty = ()=>!!original && original!==JSON.stringify(read());
    const warning = 'В другой вкладке настройки могли измениться. Обновите данные и проверьте выбор.';
    function paintTotals() {
      all('[data-period]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.period===period)));
      find('[data-theatre-totals]').replaceChildren(...Object.entries(metrics).map(([id,title])=>{
        const item=el('div'), value=el('dd',current.totals[period][id].toLocaleString('ru-RU'));
        value.dataset.theatreMetric=id;
        item.append(el('dt',title),value);
        return item;
      }));
      find('[data-theatre-note]').textContent = current.tracking
        ? 'Считаем действия с учётом повторов за календарные дни по Москве, включая сегодня. Данные об авторах в отчёт не попадают.'
        : 'Новые действия не учитываются. Для подсчёта включите presence_enabled в настройках сервера.';
    }
    function controls() {
      const problem=check(read());
      const changed=dirty();
      find('[data-theatre-issue]').textContent=conflict ? warning : problem;
      find('[data-theatre-publish]').disabled=busy || conflict || !changed || !!problem;
      find('[data-theatre-restore]').disabled=busy || !changed;
      find('[data-theatre-state]').textContent=changed ? 'Выбор ещё не опубликован.' : 'Сейчас на сайте';
    }
    function fill(config) {
      for (const key of ['actors','scenes']) {
        for (const b of all('[data-'+key+']')) b.setAttribute('aria-pressed',String(config[key].includes(b.dataset[key])));
      }
      find('[name=weekly]').value=config.weekly;
      find('[name=gift]').value=config.gift;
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
            <a class="st-btn" href="/teatr/" target="_blank" rel="noopener noreferrer">Открыть театр ↗</a>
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
                </section>
                <section class="st-panel">
                  <h3>Задание недели</h3>
                  <p>Выберите тему для следующего занятия. Когда захотите сменить её, опубликуйте новый выбор.</p>
                  <label>Сюжет<select name="weekly"></select></label>
                  <label>Подарок для всех<select name="gift"></select></label>
                  <p>Костюм можно открыть для всех семей. Подарок не меняет оплаченные подписки.</p>
                </section>
              </div>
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
      for(const [key,items] of [['actors',actors],['scenes',scenes]]) {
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
      for(const [name,items] of [['weekly',prompts],['gift',gifts]]){
        const select=find('[name='+name+']');
        select.onchange=changed;
        for(const [id,title] of Object.entries(items)){
          const option=el('option',title);
          option.value=id;
          select.append(option);
        }
      }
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
        if(busy || conflict || !dirty() || check(read()))return;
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
