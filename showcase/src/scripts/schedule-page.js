import { startSchedule } from './family-schedule.js';

const target = document.querySelector('[data-family-schedule]');
if (target) {
  try { startSchedule(target); }
  catch { target.textContent = 'Не получилось открыть расписание. Обновите страницу или воспользуйтесь примером ниже.'; }
}
