(function () {
  var title = document.getElementById('poem-title');
  if (!title) return;
  var modal = title.closest('.modal');
  var text = modal.querySelector('.modal__poem');
  var close = modal.querySelector('.modal__close');

  Array.prototype.forEach.call(document.querySelectorAll('[data-letter]'), function (btn) {
    btn.addEventListener('click', function () {
      title.textContent = 'Стих на букву ' + btn.getAttribute('data-letter');
      text.textContent = btn.getAttribute('data-poem');
      modal.classList.add('is-open');
      close.focus();
    });
  });
})();
