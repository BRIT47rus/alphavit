import {test} from 'node:test';
import assert from 'node:assert/strict';
import {exercise, forPractice} from './syllable-exercises.mjs';
import {SYL_CONSONANTS, ZAYCEV_VOWELS} from '../src/data/pechat.mjs';
import {slogiSeoPages} from './slogi-pages.mjs';

test('Тридцать заданий опираются на буквы своего листа и дают разные ответы', () => {
  const letters = [...SYL_CONSONANTS, ...ZAYCEV_VOWELS];
  const answers = new Set();
  for (const letter of letters) {
    const {start, word, question} = exercise(letter);
    assert.ok(word.startsWith(start) && start.includes(letter) && question.endsWith('?'), letter);
    assert.ok(SYL_CONSONANTS.includes(start[0]) && ZAYCEV_VOWELS.includes(start[1]), start);
    answers.add(word);
  }
  assert.equal(answers.size, 30);
});

test('Для первого чтения остаются ЖИ, ШИ, ЧА, ЩА, ЧУ, ЩУ, у слов проверяется позиция буквы', () => {
  const pages = slogiSeoPages('https://bukwosha.ru');
  for (const c of SYL_CONSONANTS) {
    const page = pages.find(p => p.html.includes('<h1>Слоги с буквой '+c+'</h1>'));
    const cells = [...page.html.matchAll(/<span class="syl">([^<]+)<\/span>/g)].map(m=>m[1]);
    assert.deepEqual(cells, ZAYCEV_VOWELS.filter(v => forPractice(c,v)).map(v => c+v));
    assert.ok(cells.includes(exercise(c).start));
    assert.doesNotMatch(cells.join(' '), /[ЖШЧЩ][ЫЯЮ]/);
    for (const pair of ['ЖИ','ШИ','ЧА','ЩА','ЧУ','ЩУ']) {
      if (pair.startsWith(c)) assert.ok(cells.includes(pair), pair);
    }
    const structured = [...page.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    const faq = structured.map(m=>JSON.parse(m[1])).find(x=>x['@type']==='FAQPage');
    assert.ok(faq && faq.mainEntity.length>=2);
    for (const item of faq.mainEntity) assert.ok(page.html.includes('<summary>'+item.name+'</summary>'));
  }
});
