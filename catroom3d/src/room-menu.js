const byId = id => document.getElementById(id);

// Смена комнаты и сон меняют подпись, но сохраняют разметку иконки.
export function labelAction(id, icon, text) {
  const button = byId(id);
  if (button.lastChild.textContent === text) return;
  button.firstElementChild.textContent = icon;
  button.lastChild.textContent = text;
}

export function wireRoomMenu() {
  const dock = byId('hudDock');
  const tray = byId('actionTray');
  const camera = byId('cameraBtn');
  const menu = byId('roomMenu');
  const toggle = byId('menuBtn');
  let active;
  let fromMenu = false;

  function expand(on) {
    menu.hidden = !on;
    toggle.hidden = on || !tray.hidden;
    toggle.setAttribute('aria-expanded', String(on));
  }

  function close(restoreFocus = false) {
    const opener = active === camera ? camera : toggle;
    if (active) {
      byId(active.getAttribute('aria-controls')).hidden = true;
      active.setAttribute('aria-expanded', 'false');
    }
    tray.hidden = true;
    tray.removeAttribute('data-food-only');
    expand(false);
    active = null;
    if (restoreFocus) opener.focus({preventScroll:true});
  }

  function open(button, keyboard = false) {
    fromMenu = !menu.hidden;
    close();
    active = button;
    const panel = byId(button.getAttribute('aria-controls'));
    button.setAttribute('aria-expanded', 'true');
    tray.hidden = button === camera;
    tray.toggleAttribute('data-food-only', !fromMenu && button.id === 'careBtn');
    expand(false);
    const backButton = byId('trayClose');
    backButton.textContent = fromMenu ? '‹' : '×';
    backButton.setAttribute('aria-label', fromMenu ? 'Назад к разделам' : 'Закрыть панель');
    panel.hidden = false;
    if (keyboard) panel.querySelector('button:not([hidden])')?.focus({preventScroll:true});
  }
  toggle.onclick = event => {
    close();
    expand(true);
    if (!event.detail) menu.querySelector('.category').focus({preventScroll:true});
  };
  byId('menuClose').onclick = () => close(true);
  for (const button of [...dock.querySelectorAll('.category'), camera]) {
    button.addEventListener('click', event => {
      if (active === button) return close(true);
      open(button, !event.detail);
    });
  }

  function back() {
    if (!fromMenu || tray.hidden) return close(true);
    const opener = active;
    close();
    expand(true);
    opener.focus({preventScroll:true});
  }
  // Дать еде стартовать от нажатой кнопки до сворачивания панели.
  tray.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (button === byId('trayClose')) return back();
    if (button) close(!document.querySelector('dialog[open]') && !document.body.classList.contains('bedtime-story'));
  });
  byId('viewResetBtn').addEventListener('click', () => close(true));
  function closeOutside(event) {
    if ((!active && menu.hidden) || event.target.closest('#hudDock, .camera-tools')) return;
    const dialog = event.target.closest('dialog[open]');
    close();
    // После выбора игрушки или раздела исходная кнопка уже скрыта.
    // Вернуть фокус на меню, если не открылось другое окно.
    dialog?.addEventListener('close', () => {
      if (document.activeElement === document.body) toggle.focus({preventScroll:true});
    }, {once:true});
  }
  document.addEventListener('pointerdown', closeOutside, true);
  document.addEventListener('focusin', closeOutside);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && (active || !menu.hidden)) back();
  });
  return { open: id => open(byId(id)), close, get visible() { return !!active || !menu.hidden; } };
}
