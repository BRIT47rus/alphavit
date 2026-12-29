/// <reference types="jest" />
const fs = jest.requireActual<{ readFileSync: (p: string, enc: string) => string }>('fs');
const path = jest.requireActual<{ join: (...parts: string[]) => string }>('path');
declare const __dirname: string;

/**
 * Веб-шапка «Собери слово».
 *
 * A. Строка-инструкция «Слушай слово и тапай слоги по порядку» удалена из
 *    визуала целиком (JSX + стили + константы + анимация появления/таяния).
 *    Она НЕ содержала целевого слова (общая фраза), поэтому компактный бейдж
 *    не понадобился: целевое слово видно картинкой на карточке, а задание
 *    озвучено mp3-склейкой «soberislovo + слово» - озвучка не тронута.
 * B. В центре короткий заголовок из ролика. На победе он сменяется похвалой.
 * C. Воздух в шапке: контейнерный фикс (паддинги полосы + высота по самой
 *    высокой кнопке), общие BackButton/MusicButton не тронуты - паттерн
 *    memory → game v2 → missing-letter → bubbles → build-sentence.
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

  it('B: цветной заголовок меняется на победе, котёнок в портрете ниже шапки', () => {
    expect(screenSrc).toContain("<ColoredWord text={celebrating ? 'Молодец!' : 'Собери слово!'}");
    expect(screenSrc).toContain('top: topBarH + groupLayout.paddingTop');
  });

  it('B: шапка - «Назад» слева, правая группа 💡/🔄/музыка', () => {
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
    // У плиток и слотов одинаковые размеры, даже если длины слогов различаются.
    expect(screenSrc.match(/width=\{slotW\}/g)).toHaveLength(2);
    expect(screenSrc.match(/height=\{slotH\}/g)).toHaveLength(2);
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
    expect(screenSrc).toMatch(/portraitScope \? r\.s\(220\)/);
    expect(screenSrc).toMatch(/portraitScope \? emojiAvailH : Math\.floor\(emojiAvailH \/ 1\.15\)/);
    // Бюджет точен: minHeight ряда слогов учтён (trayMinH); обе щели группы
    expect(screenSrc).toContain('const trayMinH = slotH + trayBottomPad');
    expect(screenSrc).toContain('const slotsWordsH = slotH + trayMinH + gapCardSlots + gapSlotsTray');
    // Слоты/кнопки лотка на портрете телефона не крупнее карточки, тап-зоны ≥ 44
    expect(screenSrc).toContain('const slotH = Math.max(56, Math.min(slotW,');
    expect(screenSrc).toMatch(/portraitPhone \? 94 : 120\)/);
    // Праздник: кнопки всегда под карточкой на портрете - карточка по центру экрана
    expect(screenSrc).toMatch(/const canFitSide = r\.width >= 360 && !portraitScope/);
    // Тап-зона кнопок победы ≥ 48 на портрете; подписи однострочные
    expect(screenSrc).toMatch(/portraitScope\s*\? Math\.max\(48, portraitPhone \? 48 : 52\)/);
    expect(screenSrc).toMatch(/ellipsizeMode="tail"/);
    // Слово на победе крупнее на портрете
    expect(screenSrc).toMatch(/cardFont = portraitScope \? r\.s\(portraitPhone \? 32 : 48\)/);
  });
});
