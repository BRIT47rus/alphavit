/* «Моя азбука с фото» (/pechat/moya-azbuka/, 2026-12-10).
   Фото не уходят с устройства: каждое обрезается до квадрата в canvas и хранится
   в памяти страницы как data:URL. Буквы без фото получают смайлик из своего слова. */
(function () {
  var A = window.BUKVOSHA_AZBUKA;
  var form = document.querySelector('[data-azbuka-form]');
  if (!form || !A) return;

  var nameEl = form.querySelector('[data-azbuka-name]');
  var filesEl = form.querySelector('[data-azbuka-files]');
  var statusEl = form.querySelector('[data-azbuka-status]');
  var out = document.querySelector('[data-azbuka-out]');
  var actions = document.querySelector('[data-azbuka-actions]');
  var MAX = 30;
  var SIDE = 600;

  var photoToSquare = function (file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var s = Math.min(img.naturalWidth, img.naturalHeight);
        var size = Math.min(SIDE, s);
        var canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        canvas.getContext('2d').drawImage(
          img,
          (img.naturalWidth - s) / 2,
          (img.naturalHeight - s) / 2,
          s,
          s,
          0,
          0,
          size,
          size
        );
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('photo'));
      };
      img.src = url;
    });
  };

  var sheetHtml = function (item, name) {
    var tag = name ? 'Моя азбука: ' + A.esc(name) : 'Моя азбука';
    var picture = item.photo
      ? '<img src="' + item.photo + '" alt="Фото к букве ' + A.esc(item.letter) + ': ' + A.esc(item.word) + '">'
      : '<span class="sheet__emoji" aria-hidden="true">' + item.emoji + '</span>';
    return '<div class="sheet-wrap"><div class="sheet">' +
      '<div class="sheet__head"><img src="/img/logo-360.webp" width="52" height="52" alt=""><span class="sheet__brand">Буквоша</span><span class="sheet__tag">' + tag + '</span></div>' +
      '<div class="sheet__body">' +
      A.traceRow(item.letter) +
      '<div class="azbuka__photo">' + picture + '</div>' +
      '<p class="sheet__word">' + A.esc(item.word) + ' ' + item.emoji + '</p>' +
      A.linesRows(item.letter) +
      '</div></div></div>';
  };

  var photos = [];
  var refreshStatus = function (count) {
    if (!count) {
      statusEl.textContent = 'Фото пока не выбраны - азбука соберётся из смайликов.';
      return;
    }
    var used = Math.min(count, MAX);
    var last = A.LETTERS[used - 1].letter;
    statusEl.textContent = 'Выбрано фото: ' + count + (count > MAX ? ' (используем первые ' + MAX + ')' : '') +
      '. Они попадут на буквы от «А» до «' + last + '».';
  };

  filesEl.addEventListener('change', function () {
    photos = Array.prototype.slice.call(filesEl.files || []).filter(function (f) {
      return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name);
    });
    refreshStatus(photos.length);
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = String(nameEl.value || '').trim().slice(0, 20);
    var list = photos.slice(0, MAX);
    statusEl.textContent = 'Собираем азбуку…';

    Promise.all(list.map(function (file) {
      return photoToSquare(file).catch(function () { return null; });
    })).then(function (results) {
      var items = A.LETTERS.map(function (entry, i) {
        return {
          letter: entry.letter,
          word: entry.word,
          emoji: entry.emoji,
          photo: results[i] || null
        };
      });
      var failed = results.filter(function (r) { return !r; }).length;
      out.innerHTML = items.map(function (item) { return sheetHtml(item, name); }).join('');
      actions.hidden = false;
      statusEl.textContent = 'Азбука готова: ' + A.LETTERS.length + ' листов' +
        (failed ? '. Не открылись фото: ' + failed + ' (такие буквы получили смайлик).' : '.');
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  A.printOut(out);
})();
