/* Состояние родительского аккаунта; никаких данных профиля не запрашиваем. */
(() => {
  const statusNode = document.querySelector('[data-account-status]');
  const loginLink = document.querySelector('[data-account-login]');
  if (!statusNode || !loginLink) return;

  fetch('/auth/status.php', { credentials: 'same-origin', cache: 'no-store' })
    .then((response) => {
      if (!response.ok) throw new Error('account status unavailable');
      return response.json();
    })
    .then((data) => {
      if (data.authenticated !== true) {
        if (new URLSearchParams(location.search).get('auth') === 'cancelled') {
          statusNode.textContent = 'Вход отменён. Можно продолжать играть без аккаунта.';
          statusNode.hidden = false;
        }
        return;
      }
      statusNode.textContent = new URLSearchParams(location.search).get('account') === 'linked'
        ? 'Вход выполнен. Теперь игровой прогресс можно продолжить на другом устройстве.'
        : 'Вы вошли. Игровой прогресс синхронизируется после открытия игры.';
      statusNode.hidden = false;
      loginLink.hidden = true;
    })
    .catch(() => {
      // Guest use is the default; status lookup failure must not block the site.
    });
})();
