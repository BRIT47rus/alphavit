/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Волна v3 (2026-11-16/17): шапка «Собери слово» без текстов.
 *
 * A. Строка-инструкция «Слушай слово и тапай слоги по порядку» удалена из
 *    визуала целиком (JSX + стили + константы + анимация появления/таяния).
 *    Она НЕ содержала целевого слова (общая фраза), поэтому компактный бейдж
 *    не понадобился: целевое слово видно картинкой на карточке, а задание
 *    озвучено mp3-склейкой «soberislovo + слово» - озвучка не тронута.
 * B. Название «Собери слово» убрано из шапки (решение §8.4 волны v1 отменено
 *    владельцем). Центр шапки пуст; название в mp3-задании раунда - осталось.
 * C. Воздух в шапке: контейнерный фикс (паддинги полосы + высота по самой
 *    высокой кнопке), общие BackButton/MusicButton не тронуты - паттерн
 *    memory → game v2 → missing-letter → bubbles → build-sentence.
 *
 * Примечание: слово «Собери слово» встречается в комментариях экрана - это
 * ссылки на mp3-задание раунда (аудио), а не разметка; тест проверяет именно
 * отсутствие разметки/стилей/констант, а не подстроку в файле целиком.
 */
describe('шапка build-word чистая (волна v3)', () => {
  const screenSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'archive', 'build-word.tsx'),
    'utf8',
  );
  const backButtonSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'components', 'BackButton.tsx'),
    'utf8',
  );
  const musicButtonSrc = fs.readFileSync(
    path.join(__dirname, '..', '..', 'components', 'MusicButton.tsx'),
    'utf8',
  );

  it('A: текста-инструкции «Слушай слово …» нет нигде в файле экрана', () => {
    expect(screenSrc).not.toMatch(/Слушай слово/i);
    expect(screenSrc).not.toMatch(/Послушай слово/i);
  });

  it('A: мёртвый код подсказки удалён (state/анимация/стили/константы/условие)', () => {
    expect(screenSrc).not.toMatch(/hintGone|hintOpacity|hintStyle\b/);
    expect(screenSrc).not.toMatch(/styles\.hint\b/);
    expect(screenSrc).not.toMatch(/hintH\b|hintTextSize|showHintRow/);
  });

  it('A: озвучка задания раунда осталась (mp3 «soberislovo» + слово, не TTS)', () => {
    expect(screenSrc).toMatch(/kind: 'action', key: 'soberislovo'/);
    expect(screenSrc).toMatch(/kind: 'word', word: word\.text/);
    expect(screenSrc).toMatch(/playVoiceSequence\(/);
    expect(screenSrc).toMatch(/hasUserGesture\(\)/);
  });

  it('B: разметки/стилей названия в шапке нет (titleBox/titleText удалены)', () => {
    expect(screenSrc).not.toMatch(/titleBox/);
    expect(screenSrc).not.toMatch(/titleText/);
    expect(screenSrc).not.toMatch(/accessibilityRole="header"/);
  });

  it('B: шапка - «Назад» слева, правая группа 💡/🔄/музыка, без центрального текста', () => {
    expect(screenSrc).toMatch(/import BackButton from/);
    expect(screenSrc).toMatch(/<BackButton \/>/);
    expect(screenSrc).toMatch(/<MusicButton hideOnPhone \/>/);
    expect(screenSrc).toMatch(/accessibilityLabel="Подсказка"/);
    expect(screenSrc).toMatch(/accessibilityLabel="Другое слово"/);
  });

  it('C: воздух в шапке - паддинги полосы + высота по самой высокой кнопке', () => {
    expect(screenSrc).toMatch(/topBarPadTop = r\.s\(isPhone \? 6 : 10\)/);
    expect(screenSrc).toMatch(
      /topBarBtnH = Math\.max\(r\.s\(r\.isSmall \? 44 : 52\), hintBtnSize, skipSize\)/,
    );
    expect(screenSrc).toMatch(/topBarH = topBarPadTop \+ topBarBtnH \+ r\.s\(6\)/);
    expect(screenSrc).toMatch(/paddingTop: topBarPadTop, paddingBottom: r\.s\(6\)/);
  });

  it('C: общие BackButton/MusicButton не тронуты (внутри центрированы, иконки ⊆ кнопкам)', () => {
    expect(backButtonSrc).toMatch(/justifyContent: 'center'/);
    expect(backButtonSrc).toMatch(/alignItems: 'center'/);
    expect(musicButtonSrc).toMatch(/justifyContent: 'center'/);
    expect(musicButtonSrc).toMatch(/alignItems: 'center'/);
    // Иконка музыки - 0.7 кнопки, эмодзи-фолбэк с lineHeight ≥ fontSize
    expect(musicButtonSrc).toMatch(/size \* 0\.7/);
    expect(musicButtonSrc).toMatch(/lineHeight: size \* 0\.5/);
    expect(musicButtonSrc).not.toMatch(/paddingVertical/);
  });

  it('запись наград в storage сохранена (UI их больше не показывает)', () => {
    expect(screenSrc).toMatch(/addStars\(/);
    expect(screenSrc).toMatch(/incrementBestScore\('buildWords'/);
  });

  it('РСЯ-полоса: портрет телефона, резерв в cardSpaceH, AdBanner не дублирует (волна build-word-rsy)', () => {
    // Заглушка - общий компонент, sibling снизу (не overlay)
    expect(screenSrc).toMatch(/import RsyPlaceholder from '\.\.\/components\/ads\/RsyPlaceholder'/);
    expect(screenSrc).toMatch(/const rsyShown = /);
    expect(screenSrc).toMatch(/const rsyAreaH = rsyShown \? rsyGapTop \+ rsySize\.height : 0/);
    // Резерв вычтен из бюджета карточки (как в build-sentence, этап C 2026-11-18;
    // layout 2026-11-18 - бюджет группы slotsWordsH; волна portrait 2026-11-18 -
    // ещё и bannerHeight + paddingTop группы: нижние sibling-полосы не съедают карточку)
    expect(screenSrc).toMatch(
      /cardSpaceH =\s*r\.height - topBarH - slotsWordsH - rsyAreaH - bannerHeight - groupLayout\.paddingTop/,
    );
    // Полоса рисуется только при rsyShown
    expect(screenSrc).toMatch(/\{rsyShown && \(/);
    expect(screenSrc).toMatch(/<RsyPlaceholder width=\{rsySize\.width\} height=\{rsySize\.height\} \/>/);
    // AdBanner на портрете с полосой не рисуется - дублей нет
    expect(screenSrc).toMatch(/r\.isWeb && !r\.isMobilePhone && !rsyShown && <AdBanner/);
  });

  it('группа «карточка → слоты → слоги» - единый контейнер по ролям (волна layout 2026-11-18)', () => {
    // общий хелпер build-sentence (utils/groupLayout) - формулы не разъехались
    expect(screenSrc).toMatch(/import \{ getScreenRole, getGroupLayout \} from '\.\.\/utils\/groupLayout'/);
    expect(screenSrc).toMatch(/styles\.gameGroup/);
    expect(screenSrc).toMatch(/\{ justifyContent: groupLayout\.justifyContent, paddingTop: groupLayout\.paddingTop \}/);
    // зазоры группы (волна spacing 2026-11-18): две щели - карточка↔слоты и
    // слоты↔слоги; ландшафт телефона аккуратный +2, портрет телефона с «вплотную»
    // s(2) вырос до s(12)/s(8) - просил владелец («отступы побольше»)
    expect(screenSrc).toMatch(
      /const gapCardSlots = portraitPhone \? r\.s\(12\) : tabletPortrait \? r\.s\(16\) : landscapePhone \? r\.s\(10\) : r\.s\(14\)/,
    );
    expect(screenSrc).toMatch(
      /const gapSlotsTray = portraitPhone \? r\.s\(8\) : tabletPortrait \? r\.s\(12\) : landscapePhone \? r\.s\(10\) : r\.s\(12\)/,
    );
    expect(screenSrc).toMatch(/\{ marginTop: gapCardSlots, minHeight: slotH \}/);
    expect(screenSrc).toMatch(/marginTop: gapSlotsTray/);
    // карточка от РЕАЛЬНЫХ ширин - вылет невозможен по построению (урок 650f833)
    expect(screenSrc).toMatch(/const cardMaxW = Math\.min\(r\.width, r\.contentMaxWidth\) - winRowPadH \* 2/);
    expect(screenSrc).toMatch(/Math\.floor\(\(cardMaxW - wordCardChromeW - 8\) \/ winEmojiScale\)/);
    // компактный карточный паддинг прокидывается в WordCard (как SentenceCard.padH)
    expect(screenSrc).toMatch(/padH=\{cardPadH\}/);
  });

  it('портрет (телефон+планшет): картинка ×2, бюджет точен, праздник под карточкой (волна portrait 2026-11-18)', () => {
    // Роли по геометрии окна, не по deviceType/r.isTablet (на вебе isTablet всегда false)
    expect(screenSrc).toMatch(/const portraitPhone = r\.isMobilePhone && r\.height > r\.width/);
    expect(screenSrc).toMatch(
      /const tabletViewport =\s*r\.isTablet \|\| \(r\.isWeb && Math\.min\(r\.width, r\.height\) > 600 && r\.width < 1400\)/,
    );
    expect(screenSrc).toMatch(/const tabletPortrait = tabletViewport && r\.height > r\.width/);
    expect(screenSrc).toMatch(/const portraitScope = portraitPhone \|\| tabletPortrait/);
    // Картинка - герой портрета: кап ×2 прежнего r.s(110), высота без /1.15
    expect(screenSrc).toMatch(/portraitScope \? r\.s\(220\) : r\.s\(r\.isSmall \? 72 : r\.isTablet \? 150 : 110\)/);
    expect(screenSrc).toMatch(/portraitScope \? emojiAvailH : Math\.floor\(emojiAvailH \/ 1\.15\)/);
    // Бюджет точен: minHeight ряда слогов учтён (trayMinH); обе щели группы
    expect(screenSrc).toMatch(/const trayMinH = buttonH \* trayRows \+ r\.s\(10\)/);
    expect(screenSrc).toMatch(/const slotsWordsH = slotH \+ trayMinH \+ gapCardSlots \+ gapSlotsTray \+ trayBottomPad/);
    // Слоты/кнопки лотка на портрете телефона не крупнее карточки, тап-зоны ≥ 44
    expect(screenSrc).toMatch(/portraitPhone \? 96 : 130\)/);
    expect(screenSrc).toMatch(/portraitPhone \? 96 : 120\)/);
    // Праздник: кнопки всегда под карточкой на портрете - карточка по центру экрана
    expect(screenSrc).toMatch(/const canFitSide = r\.width >= 360 && !portraitScope/);
    // Тап-зона кнопок победы ≥ 48 на портрете; подписи однострочные
    expect(screenSrc).toMatch(/portraitScope\s*\? Math\.max\(48, portraitPhone \? 48 : 52\)/);
    expect(screenSrc).toMatch(/ellipsizeMode="tail"/);
    // Слово на победе крупнее на портрете
    expect(screenSrc).toMatch(/cardFont = portraitScope \? r\.s\(portraitPhone \? 32 : 48\)/);
  });
});
