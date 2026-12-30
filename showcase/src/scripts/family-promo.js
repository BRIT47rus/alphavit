const errors = {
  code:'Код не подходит этому кабинету или больше не действует. Проверьте код и аккаунт.',
  used:'Эта семья уже получила подарок по промокоду.',
  rate:'Слишком много попыток. Повторите через 10 минут.',
  lifetime:'У вашей семьи уже есть Буквоша+ без ограничения срока.',
  setup:'Промокоды пока недоступны. Попробуйте позже.',
};

export function startPromo(root, send, refresh) {
  const page = root.ownerDocument.defaultView;
  root.innerHTML = `
    <details class="ym-hide-content">
      <summary>Подарочный промокод</summary>
      <form method="post" autocomplete="off">
        <label>Промокод Буквоши+
          <input type="text" name="code" class="ym-disable-keys" required maxlength="100"
            spellcheck="false" autocapitalize="characters" autocomplete="off" placeholder="BW-…" aria-describedby="promo-info">
        </label>
        <p id="promo-info">Подарок действует в этом кабинете на сайте. Если подписка оплачена, дни добавятся после её окончания.</p>
        <button type="submit" class="btn">Активировать</button>
      </form>
      <p role="status"></p>
    </details>`;
  const form = root.querySelector('form');
  const input = form.elements.namedItem('code');
  const button = form.querySelector('button');
  const status = root.querySelector('[role=status]');
  const details = root.querySelector('details');
  let stopped = false;
  let busy = false;
  let generation = 0;

  function reset() {
    ++generation;
    input.value = '';
    input.removeAttribute('aria-invalid');
    input.disabled = button.disabled = busy = details.open = false;
    status.textContent = '';
  }
  function clear() {
    stopped = true;
    reset();
    page.removeEventListener('pagehide',reset);
    root.hidden = true;
    root.replaceChildren();
  }
  function problem(message) {
    status.textContent = message;
    input.setAttribute('aria-invalid','true');
  }
  input.oninput = () => {
    input.removeAttribute('aria-invalid');
    status.textContent = '';
  };
  details.ontoggle = () => { if (!details.open) input.value = ''; };
  form.onsubmit = async event => {
    event.preventDefault();
    if (busy || stopped) return;
    const code = input.value.trim().replace(/\s/g,' ');
    if (!/^BW[A-F0-9]{32}$/i.test(code.replace(/[-\s]/g,''))) {
      problem('Вставьте промокод целиком. Он начинается с BW и содержит 32 знака после него.');
      input.focus();
      return;
    }
    const id = ++generation;
    busy = input.disabled = button.disabled = true;
    status.textContent = 'Проверяем промокод…';
    try {
      const result = await send({action:'redeem',code});
      if (id !== generation) return;
      if (!result?.days || !result.until) throw Error('Missing gift');
      input.value = '';
      const end = new Date(result.until*1000).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'});
      status.textContent = 'Подарок получен! Добавлено '+result.days+' дн. Буквоша+ на сайте действует до '+end+'.';
      input.removeAttribute('aria-invalid');
      try { await refresh(); } catch { /* The server already confirmed the gift. */ }
    } catch (error) {
      if (id !== generation) return;
      if (error.status === 401 || error.status === 403) return clear();
      if (error.code === 'code' || error.code === 'used') problem(errors[error.code]);
      else status.textContent = errors[error.code] || 'Не удалось проверить результат. Обновите страницу и проверьте срок подарка.';
    } finally {
      if (id === generation) busy = input.disabled = button.disabled = false;
    }
  };
  page.addEventListener('pagehide',reset);
  root.hidden = false;
  return clear;
}
