(() => {
  const all = selector => [...document.querySelectorAll(selector)];
  const stars = all('[data-lg-save]');
  const cards = all('.lg-card');
  const filters = all('[data-lg-filter]');
  const saved = new Set();
  const key = 'bukwosha:logogames:stars';
  let filter = 'все';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  function update() {
    for (const star of stars) {
      const on = saved.has(star.dataset.lgSave);
      star.setAttribute('aria-pressed', String(on));
      star.title = on ? 'Убрать из избранного' : 'Добавить в избранное';
    }
    if (!cards.length) return;
    let count = 0;
    for (const card of cards) {
      card.hidden = filter === 'saved'
        ? !saved.has(card.querySelector('[data-lg-save]').dataset.lgSave)
        : filter !== 'все' && !card.dataset.lgTopics.split(' ').includes(filter);
      if (!card.hidden) count++;
    }
    document.querySelector('.lg-empty').hidden = count > 0;
    document.querySelector('[data-lg-status]').textContent = 'Карточек показано — ' + count;
    for (const btn of filters) btn.setAttribute('aria-pressed', String(btn.dataset.lgFilter === filter));
  }

  function restore() {
    try {
      const ids = JSON.parse(window.BukwoshaJourney.get(key) || '[]');
      if (Array.isArray(ids)) {
        saved.clear();
        ids.forEach(id => saved.add(id));
      }
    } catch { /* Если хранилище недоступно, звёздочки работают до ухода со страницы. */ }
    update();
  }
  restore();
  window.addEventListener('pageshow', event => { if (event.persisted) { restore(); refreshAlbum(); } });
  window.addEventListener('storage', event => { if (event.key === key) restore(); });
  for (const btn of filters) btn.addEventListener('click', () => {
    filter = btn.dataset.lgFilter;
    update();
  });
  for (const star of stars) star.addEventListener('click', () => {
    const id = star.dataset.lgSave;
    if (saved.has(id)) saved.delete(id);
    else saved.add(id);
    try { window.BukwoshaJourney.put(key, JSON.stringify([...saved])); } catch {}
    update();
    if (filter === 'saved') document.querySelector('[data-lg-filter="saved"]').focus();
  });

  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    for (const card of cards) {
      card.addEventListener('pointermove', event => {
        if (motion.matches) return;
        const box = card.getBoundingClientRect();
        card.style.setProperty('--lg-x', ((event.clientX-box.left)/box.width - .5).toFixed(2));
        card.style.setProperty('--lg-y', ((event.clientY-box.top)/box.height - .5).toFixed(2));
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--lg-x');
        card.style.removeProperty('--lg-y');
      });
    }
  }

  const pick = document.querySelector('[data-lg-pick]');
  if (pick) {
    const choices = all('.pechat-link a, .bz-alpha__link, .az-sound-card__link, .az-issue-card__link, .gl-card__link, .mz-card__link, .pz-hub-card__link, .tm-hub-card__link');
    if (choices.length < 2) pick.hidden = true;
    else pick.addEventListener('click', () => {
      location.assign(choices[Math.floor(Math.random()*choices.length)].href);
    });
  }

  const diary = document.querySelector('.lg-week tbody');
  function fillDiary() {
    const tasks = all('.dz-task__title');
    diary.closest('.lg-paper').classList.toggle('lg-long', tasks.length > 10);
    diary.replaceChildren();
    for (const [i,task] of tasks.entries()) {
      const row = diary.insertRow();
      row.insertCell().textContent = (i+1) + '. ' + task.textContent;
      for (let day=0;day<7;day++) row.insertCell().textContent = '○';
    }
  }

  if (diary) {
    new MutationObserver(fillDiary).observe(document.querySelector('[data-dz-sheet-list]'), {childList:true});
    fillDiary();
  }

  for (const bonus of all('.lg-bonus')) {
    const select = bonus.querySelector('[data-lg-variant]');
    if (select) {
      const change = () => bonus.querySelectorAll('[data-lg-option]').forEach((option,i) => {
        option.hidden = i !== select.selectedIndex;
      });
      select.addEventListener('change', change);
      change();
    }
    bonus.querySelector('[data-lg-print]').addEventListener('click', () => {
      const sheet = bonus.querySelector('[data-lg-option]:not([hidden]) .lg-paper, .lg-preview > .lg-paper');
      const print = async () => {
        if (document.querySelector('.lg-print')) return;
        const copy = document.createElement('div');
        copy.className = 'lg-print';
        copy.append(sheet.cloneNode(true));
        const images = [...copy.querySelectorAll('img')];
        for (const img of images) img.loading = 'eager';
        document.body.append(copy);
        await Promise.allSettled(images.map(img => img.decode?.()));
        document.body.classList.add('lg-printing');
        const clear = () => {
          document.body.classList.remove('lg-printing');
          copy.remove();
        };
        window.addEventListener('afterprint', clear, {once:true});
        try { window.print(); } catch (err) { clear(); throw err; }
      };
      if (window.showFullscreenAd) window.showFullscreenAd(print);
      else print();
    });
  }
  const jump = document.querySelector('a[href="#lg-extra"]');
  if (jump) jump.addEventListener('click', () => {
    document.getElementById('lg-extra').open = true;
  });

  // По одной наклейке на игру. Идентификатор занятия не содержит данных ребёнка.
  const album = document.getElementById('lg-album');
  const prefix = 'bukwosha:logogames:sticker:';
  function refreshAlbum() {
    if (!album) return;
    const stickers = all('[data-lg-sticker]');
    let count = 0;
    for (const link of stickers) {
      let earned = false;
      try { earned = window.BukwoshaJourney.get(prefix + link.dataset.lgSticker) === '1'; } catch {}
      if (earned) count++;
      link.classList.toggle('is-earned', earned);
      link.setAttribute('aria-label', link.title + (earned ? ' — получена' : ' — получить наклейку'));
    }
    album.hidden = count === 0;
    album.querySelector('[data-lg-count]').textContent = count + ' из ' + stickers.length;
  }
  refreshAlbum();
  if (album) window.addEventListener('storage', refreshAlbum);
  // Игры автоматизации создают свои блоки после загрузки разметки.
  document.addEventListener('DOMContentLoaded', () => {
    const toy = document.querySelector('.lg-toy img, .lg-dz-toy img');
    if (!toy) return;
    const stickerKey = prefix + stars[0].dataset.lgSave;
    for (const win of all('.pb-win, .vb-win, .parol-win, [data-dz-cheer]')) {
      const reward = document.createElement('a');
      reward.className = 'lg-reward';
      reward.href = '/poleznoe/komnata-bukvoshi/';
      reward.append(toy.cloneNode(), 'Подарок в комнате →');
      const sync = () => {
        reward.hidden = win.hidden;
        if (win.hidden) return;
        try { if(!window.BukwoshaJourney.put(stickerKey, '1'))reward.href = '/poleznoe/#poleznoe-logopediya'; } catch { reward.href = '/poleznoe/#poleznoe-logopediya'; }
        if (!reward.isConnected) win.after(reward);
      };
      new MutationObserver(sync).observe(win, {attributes:true, attributeFilter:['hidden']});
      sync();
    }
  });
})();
