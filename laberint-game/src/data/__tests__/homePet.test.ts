import { describe, expect, it } from '@jest/globals';
import { idleVisit, LIGHTS, localLight, nextLight, petMoments, type Activity } from '../homePet';

describe('Жизнь котёнка в домике', () => {
  it('меняет свет по местному времени и позволяет пройти круг лампой', () => {
    expect([0, 5, 6, 9, 10, 17, 18, 20, 21, 23].map(localLight))
      .toEqual(['Ночь', 'Ночь', 'Утро', 'Утро', 'День', 'День', 'Вечер', 'Вечер', 'Ночь', 'Ночь']);
    for (const light of LIGHTS) {
      expect(nextLight(light)).not.toBe(light);
      expect(nextLight(nextLight(nextLight(nextLight(light))))).toBe(light);
    }
  });

  it('кот засыпает до пробуждения. Самостоятельно он только осматривает комнату и играет', () => {
    expect(petMoments('sleep', false)).toEqual([{ pose: 'rest', place: 0, ms: 0, cue: 'moon' }]);
    for (const light of LIGHTS) {
      const visits = [0, 1, 2, 3].map(i => idleVisit(light, i));
      expect(new Set(visits)).toEqual(new Set(['window', 'shelf', 'play']));
    }
  });

  it('подходит к игрушке и возвращается на ковёр. В спокойном режиме сохраняет реакцию без прогулок', () => {
    const play = petMoments('play', false);
    expect(play.map(step => step.place)).toEqual([1, 1, 1, 0, 0]);
    expect(petMoments('play', true).map(step => step.cue)).toContain('toy');
    expect(petMoments('feed', false).map(step => step.cue)).toEqual(['bite', 'empty', undefined]);
    const visits: Activity[] = ['play', 'pet', 'feed', 'shelf', 'window', 'wake'];
    for (const action of visits) {
      for (const reduced of [true, false]) {
        const plan = petMoments(action, reduced);
        expect(plan[plan.length - 1]).toEqual({ pose: 'idle', place: 0, ms: 0 });
        expect(plan.slice(0, -1).every(step => step.ms > 0)).toBe(true);
        if (reduced) expect(plan.some(step => step.pose === 'walk')).toBe(false);
      }
    }
  });
});
