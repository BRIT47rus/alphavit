/* Печать картинки-штампа (2026-12-23): кнопка под каждой картинкой открывает
   окно с листом А4 в стиле остальных печатных листов «Буквоши» (шапка с
   логотипом и названием, картинка на весь лист, подпись внизу) и сразу
   вызывает окно печати. Стили листа - общие из /css/theme.css, main.css,
   pechat.css (в @media print печатается только .sheet-wrap). */
(function () {
  'use strict';
  var YM_ID = 114364041;

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function stampPage(imgSrc, title) {
    var origin = location.origin;
    var absImg = /^https?:\/\//.test(imgSrc) ? imgSrc : origin + imgSrc;
    var t = esc(title || 'Картинка-штамп для печати');
    return '<!DOCTYPE html>\n' +
      '<html lang="ru">\n<head>\n' +
      '<meta charset="utf-8">\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
      '<title>Буквоша · Картинка-штамп для печати</title>\n' +
      '<link rel="stylesheet" href="' + origin + '/css/theme.css">\n' +
      '<link rel="stylesheet" href="' + origin + '/css/main.css">\n' +
      '<link rel="stylesheet" href="' + origin + '/css/pechat.css">\n' +
      '<style>\n' +
      '  body { margin: 0; background: #eef3f8; }\n' +
      '  .stamp-print-bar { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; padding: 16px; }\n' +
      '  .stamp-print-main { padding: 0 16px 32px; }\n' +
      '  .stamp-print-main .sheet { padding: 1em 1em 0.85em; }\n' +
      '  .stamp-print-main .sheet__head { padding-bottom: 0.25em; }\n' +
      '  .stamp-print-main .sheet__body { gap: 0.12em; }\n' +
      '  .stamp-print-main .sheet__title { font-size: 0.62em; font-weight: 700; line-height: 1.15; margin: 0 0 0.08em; text-align: center; }\n' +
      '  .stamp-print-main .sheet__sub { display: none; }\n' +
      '  .stamp-print-main .sheet__foot { padding-top: 0.3em; }\n' +
      '  .stamp-print-main .sheet__qr-note { font-size: 0.72em; }\n' +
      '  .stamp-sheet__pic { flex: 1 1 auto; min-height: 0; display: flex; align-items: center; justify-content: center; width: 100%; }\n' +
      '  .stamp-sheet__img { display: block; width: 100%; height: 100%; max-width: 100%; max-height: 100%; object-fit: contain; }\n' +
      '  @media print {\n' +
      '    .stamp-print-bar { display: none !important; }\n' +
      '    .stamp-print-main { padding: 0 !important; }\n' +
      '  }\n' +
      '</style>\n</head>\n<body>\n' +
      '  <div class="stamp-print-bar">\n' +
      '    <button class="btn" type="button" id="stampPrintBtn">Распечатать / сохранить PDF</button>\n' +
      '    <button class="btn btn--outline" type="button" id="stampCloseBtn">Закрыть</button>\n' +
      '  </div>\n' +
      '  <main>\n' +
      '    <div class="page page--narrow stamp-print-main">\n' +
      '      <section data-sheet-holder>\n' +
      '        <div class="sheet-wrap">\n' +
      '          <div class="sheet" data-sheet>\n' +
      '            <div class="sheet__head">\n' +
      '              <img src="' + origin + '/img/logo-360.webp" width="52" height="52" alt="">\n' +
      '              <span class="sheet__brand">Буквоша</span>\n' +
      '              <span class="sheet__tag">Картинка-штамп для печати</span>\n' +
      '            </div>\n' +
      '            <div class="sheet__body">\n' +
      '              <p class="sheet__title">' + t + '</p>\n' +
      '              <div class="stamp-sheet__pic">\n' +
      '                <img class="stamp-sheet__img" src="' + esc(absImg) + '" alt="' + t + '">\n' +
      '              </div>\n' +
      '            </div>\n' +
      '            <div class="sheet__foot">\n' +
      '              <span class="sheet__qr-note">Больше картинок-штампов, прописей и заданий для печати: <b>bukwosha.ru</b></span>\n' +
      '            </div>\n' +
      '          </div>\n' +
      '        </div>\n' +
      '      </section>\n' +
      '    </div>\n' +
      '  </main>\n' +
      '  <script>\n' +
      '    function doStampPrint() { try { window.focus(); window.print(); } catch (e) {} }\n' +
      '    document.getElementById("stampPrintBtn").addEventListener("click", doStampPrint);\n' +
      '    document.getElementById("stampCloseBtn").addEventListener("click", function () { window.close(); });\n' +
      '    var stampImg = document.querySelector(".stamp-sheet__img");\n' +
      '    function stampReady() { setTimeout(doStampPrint, 250); }\n' +
      '    if (stampImg && !stampImg.complete) {\n' +
      '      stampImg.addEventListener("load", stampReady);\n' +
      '      stampImg.addEventListener("error", stampReady);\n' +
      '    } else {\n' +
      '      setTimeout(stampReady, 120);\n' +
      '    }\n' +
      '  <\/script>\n' +
      '</body>\n</html>';
  }

  var buttons = document.querySelectorAll('[data-stamp-print]');
  if (!buttons.length) return;
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (typeof window.ym === 'function') window.ym(YM_ID, 'reachGoal', 'pechat_print');
      var img = btn.getAttribute('data-stamp-print');
      var title = btn.getAttribute('data-stamp-title') || 'Картинка-штамп для печати';
      var win = window.open('', '_blank');
      if (!win) {
        window.alert('Разрешите всплывающие окна для сайта, чтобы открыть лист для печати.');
        return;
      }
      win.document.open();
      win.document.write(stampPage(img, title));
      win.document.close();
      try { win.focus(); } catch (e) {}
    });
  });
})();
