/* Озвучка заданий (2026-12-21): кнопка «🔊 Озвучить задание» на игровых листах.
   Файл записи - src/assets/audio/zadaniya/zadanie-<игра>-<лист>.mp3 (на сайте /audio/zadaniya/).
   Если записи нет, кнопка читает текст задания синтезом речи. Сборка собирает
   отсутствующие записи в dist/zadaniya-zapis.txt: имя файла и текст для диктора. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(ROOT, '..', 'src', 'assets', 'audio', 'zadaniya');
fs.mkdirSync(DIR, { recursive: true });

/** name -> текст задания для записи (только для файлов, которых нет). */
export const ZADANIE_MISSING = new Map();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const taskVoice = (name, text, withScript = true) => {
  const exists = fs.existsSync(path.join(DIR, name + '.mp3'));
  if (!exists) ZADANIE_MISSING.set(name, text);
  return `<div class="task-voice">
        <button class="btn btn--outline" type="button" data-task-voice data-say="${esc(text)}"${exists ? ` data-audio="/audio/zadaniya/${name}.mp3"` : ''} aria-label="Озвучить задание">🔊 Озвучить задание</button>${withScript ? `
        <script src="/js/zadanie-voice.js" defer></script>` : ''}
      </div>`;
};
