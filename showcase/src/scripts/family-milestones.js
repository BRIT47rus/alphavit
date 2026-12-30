// All comparisons use local calendar dates. Adding a calendar day also works across DST.
export const localDay = date => [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
const validDay = day => typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day)
  && localDay(new Date(day+'T12:00:00')) === day;
export function planDates(plan, now = new Date()) {
  if (!validDay(plan?.start) || !Array.isArray(plan.days) || plan.days.length !== 7) return [];
  const today = localDay(now);
  const dates = new Set((Array.isArray(plan.history) ? plan.history : [])
    .filter(day => validDay(day) && day < plan.start && day <= today));
  const date = new Date(plan.start+'T12:00:00');
  for (const mark of plan.days) {
    const key = localDay(date);
    if ((mark === 2 || mark === 3) && key <= today) dates.add(key);
    date.setDate(date.getDate()+1);
  }
  return [...dates];
}

const list = value => Array.isArray(value) ? value : [];
const read = (data, name) => JSON.parse(data[name] || 'null');
export function familyDays(data, now = new Date()) {
  const all = new Set(), today = localDay(now);
  for (const suffix of ['', '_1', '_2', '_3']) {
    const trail = read(data,'bukwosha_tropa'+suffix);
    const garden = read(data,'bukwosha_adventure_v1'+suffix)?.garden;
    for (const date of [
      ...Object.values(read(data,'bukwosha_treker'+suffix) || {}),
      ...Object.keys(read(data,'bukwosha_daily'+suffix)?.days || {}),
      ...list(trail?.completedDays),trail?.lastDone,
      ...list(garden?.dates),...planDates(read(data,'bukwosha_weekplan'+suffix),now),
    ]) if (validDay(date) && date <= today) all.add(date);
  }
  return all.size;
}

// Medals describe existing records. No extra profile, streak, ranking or prize currency.
export function medals(data, suffix, now = new Date()) {
  const get = k => read(data,k+suffix);
  const tracker = get('bukwosha_treker') || {};
  const letters = (Array.isArray(tracker) ? tracker : Object.keys(tracker)).filter(l => /^[А-ЯЁ]$/.test(l));
  const daily = Object.keys(get('bukwosha_daily')?.days || {}).filter(day => validDay(day) && day <= localDay(now));
  const words = list(get('bukwosha_adventure_v1')?.garden?.results).filter(v => v==='helped' || v==='solo');
  return [
    ['Первая буква','letter-a-13','Отметить знакомую букву', '/treker-bukv/',letters.length,1],
    ['Друг сказок','book-glasses-8','Поставить сказку на полку','/skazki/',list(get('shelf')).length,1],
    ['Садовник слов','beret-23','Собрать три слова в саду','/priklyucheniya/#sad',words.length,3],
    ['Знаток заданий','numbers-r3','Выполнить три задания дня','/zadanie-na-segodnya/',daily.length,3],
    ['Шаг за шагом','wink-c2','Отметить три дня по плану','/plan-na-nedelyu/#family-plan',planDates(get('bukwosha_weekplan'),now).length,3],
    ['Вместе с семьёй','star-d1','Собрать семь разных дней занятий в семье','/plan-na-nedelyu/#family-plan',familyDays(data,now),7],
  ].map(([label,art,hint,href,current,goal])=>({
    label,src:'/img/mascot/cat-peek-top-'+art+'.webp',hint,href,current:Math.min(goal,current),goal,earned:current>=goal,
  }));
}
