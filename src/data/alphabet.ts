export type LetterVariant = {
  sound: string;
  word: string;
  emoji: string | number; // string = эмодзи, number = require(...)
};

export const ALPHABET = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ'.split('');
export const VOWELS = 'АЕЁИОУЫЭЮЯ'.split('');

export const LETTER_VARIANTS: Record<string, LetterVariant[]> = {
  А: [
    { sound: 'а', word: 'Арбуз', emoji: require('../../assets/images/words/a1.jpg') },
    { sound: 'а', word: 'Ананас', emoji: require('../../assets/images/words/a2.jpg') },
  ],
  Б: [
    { sound: 'бэ', word: 'Банан', emoji: require('../../assets/images/words/b1.jpg') },
    { sound: 'бэ', word: 'Бабочка', emoji: require('../../assets/images/words/b2.jpg') },
  ],
  В: [
    { sound: 'вэ', word: 'Виноград', emoji: require('../../assets/images/words/v1.jpg') },
    { sound: 'вэ', word: 'Волк', emoji: require('../../assets/images/words/v2.jpg') },
    { sound: 'вэ', word: 'Вертолёт', emoji: require('../../assets/images/words/v3.jpg') },
  ],
  Г: [
    { sound: 'гэ', word: 'Гриб', emoji: require('../../assets/images/words/g1.jpeg') },
    { sound: 'гэ', word: 'Горилла', emoji: require('../../assets/images/words/g2.jpg') },
    { sound: 'гэ', word: 'Голубь', emoji: require('../../assets/images/words/g3.jpg') },
  ],
  Д: [
    { sound: 'дэ', word: 'Дом', emoji: require('../../assets/images/words/d1.jpeg') },
    { sound: 'дэ', word: 'Дельфин', emoji: require('../../assets/images/words/d2.jpg') },
    { sound: 'дэ', word: 'Дерево', emoji: require('../../assets/images/words/d3.jpeg') },
  ],
  Е: [
    { sound: 'е', word: 'Енот', emoji: require('../../assets/images/words/e2.jpeg') },
    { sound: 'е', word: 'Единорог', emoji: require('../../assets/images/words/e3.jpeg') },
  ],
  Ё: [
    { sound: 'ё', word: 'Ёжик', emoji: require('../../assets/images/words/ye1.jpg') },
    { sound: 'ё', word: 'Ёлка', emoji: require('../../assets/images/words/ye2.jpg') },
  ],
  Ж: [
    { sound: 'жэ', word: 'Жираф', emoji: require('../../assets/images/words/je1.jpeg') },
    { sound: 'жэ', word: 'Жук', emoji: require('../../assets/images/words/j1.jpg') },
    { sound: 'жэ', word: 'Жаба', emoji: require('../../assets/images/words/j2.jpg') },
  ],
  З: [
    { sound: 'зэ', word: 'Зебра', emoji: require('../../assets/images/words/z1.jpg') },
    { sound: 'зэ', word: 'Заяц', emoji: require('../../assets/images/words/z2.jpg') },
    { sound: 'зэ', word: 'Змея', emoji: require('../../assets/images/words/z3.jpg') },
  ],
  И: [
    { sound: 'и', word: 'Индюк', emoji: require('../../assets/images/words/i1.jpg') },
    { sound: 'и', word: 'Игрушка', emoji: require('../../assets/images/words/i2.jpg') },
  ],
  Й: [
    { sound: 'й', word: 'Йогурт', emoji: require('../../assets/images/words/yo1.jpg') },
    { sound: 'й', word: 'Йога', emoji: require('../../assets/images/words/yo2.jpg') },
  ],
  К: [
    { sound: 'ка', word: 'Корова', emoji: require('../../assets/images/words/k1.jpg') },
    { sound: 'ка', word: 'Кот', emoji: require('../../assets/images/words/k2.jpg') },
    { sound: 'ка', word: 'Коала', emoji: require('../../assets/images/words/k3.jpg') },
  ],
  Л: [
    { sound: 'эль', word: 'Лев', emoji: require('../../assets/images/words/l1.jpg') },
    { sound: 'эль', word: 'Лимон', emoji: require('../../assets/images/words/l2.jpg') },
    { sound: 'эль', word: 'Леопард', emoji: require('../../assets/images/words/l3.jpg') },
  ],
  М: [
    { sound: 'эм', word: 'Мышка', emoji: require('../../assets/images/words/m1.jpg') },
    { sound: 'эм', word: 'Медведь', emoji: require('../../assets/images/words/m2.jpg') },
    { sound: 'эм', word: 'Мороженое', emoji: require('../../assets/images/words/m3.jpg') },
  ],
  Н: [
    { sound: 'эн', word: 'Носорог', emoji: require('../../assets/images/words/n2.jpg') },
    { sound: 'эн', word: 'Носки', emoji: require('../../assets/images/words/n1.jpg') },
    { sound: 'эн', word: 'Ножницы', emoji: require('../../assets/images/words/n3.jpg') },
  ],
  О: [
    { sound: 'о', word: 'Облако', emoji: require('../../assets/images/words/o1.jpg') },
    { sound: 'о', word: 'Осьминог', emoji: require('../../assets/images/words/o2.jpg') },
    { sound: 'о', word: 'Олень', emoji: require('../../assets/images/words/o3.jpg') },
  ],
  П: [
    { sound: 'пэ', word: 'Пингвин', emoji: require('../../assets/images/words/p1.jpg') },
    { sound: 'пэ', word: 'Петух', emoji: require('../../assets/images/words/p2.jpg') },
    { sound: 'пэ', word: 'Помидор', emoji: require('../../assets/images/words/p3.jpg') },
  ],
  Р: [
    { sound: 'эр', word: 'Рыба', emoji: require('../../assets/images/words/r1.jpg') },
    { sound: 'эр', word: 'Ромашка', emoji: require('../../assets/images/words/r2.jpg') },
    { sound: 'эр', word: 'Ракета', emoji: require('../../assets/images/words/r3.jpg') },
  ],
  С: [
    { sound: 'эс', word: 'Слон', emoji: require('../../assets/images/words/c1.jpg') },
    { sound: 'эс', word: 'Сова', emoji: require('../../assets/images/words/c2.jpg') },
    { sound: 'эс', word: 'Собака', emoji: require('../../assets/images/words/c3.jpg') },
    { sound: 'эс', word: 'Самолёт', emoji: require('../../assets/images/words/c4.jpg') },
  ],
  Т: [
    { sound: 'тэ', word: 'Тигр', emoji: require('../../assets/images/words/t1.jpg') },
    { sound: 'тэ', word: 'Торт', emoji: require('../../assets/images/words/t2.jpg') },
    { sound: 'тэ', word: 'Трактор', emoji: require('../../assets/images/words/t3.jpg') },
  ],
  У: [
    { sound: 'у', word: 'Утенок', emoji: require('../../assets/images/words/u1.jpg') },
    { sound: 'у', word: 'Улитка', emoji: require('../../assets/images/words/u2.jpg') },
  ],
  Ф: [
    { sound: 'эф', word: 'Фламинго', emoji: require('../../assets/images/words/f1.jpg') },
    { sound: 'эф', word: 'Фотоаппарат', emoji: require('../../assets/images/words/f2.jpg') },
    { sound: 'эф', word: 'Фонарь', emoji: require('../../assets/images/words/f3.jpg') },
  ],
  Х: [
    { sound: 'ха', word: 'Хлеб', emoji: require('../../assets/images/words/h1.jpg') },
    { sound: 'ха', word: 'Халат', emoji: require('../../assets/images/words/h2.jpg') },
    { sound: 'ха', word: 'Холодильник', emoji: require('../../assets/images/words/h3.jpg') },
  ],
  Ц: [
    { sound: 'цэ', word: 'Цветок', emoji: require('../../assets/images/words/ce1.jpg') },
    { sound: 'цэ', word: 'Цыплёнок', emoji: require('../../assets/images/words/ce2.jpg') },
    { sound: 'цэ', word: 'Цирк', emoji: require('../../assets/images/words/ce3.jpg') },
  ],
  Ч: [
    { sound: 'че', word: 'Часы', emoji: require('../../assets/images/words/ch1.jpg') },
    { sound: 'че', word: 'Черепаха', emoji: require('../../assets/images/words/ch2.jpg') },
    { sound: 'че', word: 'Чайник', emoji: require('../../assets/images/words/ch3.jpg') },
  ],
  Ш: [
    { sound: 'ша', word: 'Шапка', emoji: require('../../assets/images/words/sh1.jpg') },
    { sound: 'ша', word: 'Шар', emoji: require('../../assets/images/words/sh2.jpg') },
  ],
  Щ: [
    { sound: 'ща', word: 'Щука', emoji: require('../../assets/images/words/sha1.jpg') },
    { sound: 'ща', word: 'Щётка', emoji: require('../../assets/images/words/sha2.jpg') },
  ],
  Ъ: [
    { sound: 'твёрдый знак', word: 'Подъезд', emoji: '🏢' },
    { sound: 'твёрдый знак', word: 'Въезд', emoji: '🚪' },
  ],
  Ы: [
    { sound: 'ы', word: 'Сыр', emoji: '🧀' },
    { sound: 'ы', word: 'Мышь', emoji: '🐁' },
  ],
  Ь: [
    { sound: 'мягкий знак', word: 'Медведь', emoji: '🐻' },
    { sound: 'мягкий знак', word: 'Лось', emoji: '🫎' },
  ],
  Э: [
    { sound: 'э', word: 'Эскимо', emoji: require('../../assets/images/words/ee1.jpg') },
    { sound: 'э', word: 'Экскаватор', emoji: require('../../assets/images/words/ee2.jpg') },
  ],
  Ю: [
    { sound: 'ю', word: 'Юбка', emoji: require('../../assets/images/words/yu1.jpg') },
    { sound: 'ю', word: 'Юла', emoji: require('../../assets/images/words/yu2.jpg') },
  ],
  Я: [
    { sound: 'я', word: 'Яблоко', emoji: require('../../assets/images/words/ya1.jpg') },
    { sound: 'я', word: 'Ящерица', emoji: require('../../assets/images/words/ya2.jpg') },
  ],
};

export const RHYMES: Record<string, string> = {
  А: 'Арбуз на солнышке лежит,\nПолосатенький, блестит.\nСладкий, красный, как костёр —\nСъешь кусочек — ах, восторг!',
  Б: 'Бабочка летит по кругу,\nМашет крыльями подруге.\nСела бабочка на цветок —\nОтдохнула там чуток.',
  В: 'Воробей на ветке пел,\nВоробей летать умел.\nВот вспорхнул и полетел,\nПесню спеть нам захотел.',
  Г: 'Гриб под ёлочкой растёт,\nГриб в корзинку нас зовёт.\nМы грибок возьмём домой —\nБудет суп варить с тобой!',
  Д: 'Дом стоит с трубой и крышей,\nДом уютный, дом повыше.\nВ доме — мама, папа, я,\nНаша дружная семья.',
  Е: 'Ель зелёная стоит,\nЕль на солнышко глядит.\nВетки ель распушила,\nВсех ребят развеселила.',
  Ё: 'Ёжик по лесу идёт,\nЁжик яблочко несёт.\nЁжик, ёжик, не спеши —\nЯблочко нам покажи!',
  Ж: 'Жук на листике сидит,\nЖук усами шевелит.\n«Жу-жу-жу!» — жужжит он нам,\n«Я летать умею сам!»',
  З: 'Зайка серенький сидит,\nЗайка ушками вертит.\nЗайка прыгает, играет,\nЗайка травку щиплет — знает!',
  И: 'Индюк важно так шагает,\nГоловой своей качает.\nПерья пышные раскрыл —\nВсем нам хвостик показал.',
  Й: 'Йогурт в баночке живёт,\nЙогурт просится к нам в рот.\nЙогурт сладкий и полезный —\nСъесть его нам интересно!',
  К: 'Кот на коврике лежит,\nКот усами шевелит.\nКот мурлычет: «Мур-мур-мур!» —\nЗначит, кот не очень хмур.',
  Л: 'Лев — большой и смелый кот,\nЛев в лесу один живёт.\nЛев в лесу — царь всех зверей,\nЛев — и нет его сильней!',
  М: 'Мышка серая бежит,\nМышка хвостиком дрожит:\n«Пи-пи-пи! — она пищит, —\nКот за мной, ой-ой, бежит!»',
  Н: 'Носорог большой и сильный,\nОн почти как целый слон.\nУ него на носу рожок —\nЗначит, он вооружён.',
  О: 'Облачко плывёт по небу,\nОблачко — как белый снег.\nОблачко — как вата в небе,\nОблачко — пушистый мех.',
  П: 'Пингвинёнок шёл по льдинке,\nПингвинёнок — как с картинки.\nШапка, шарфик — он одет —\nХолода ему не вред!',
  Р: 'Рыбка плавает в водичке,\nРыбка хвостиком вильнёт.\nРыбка — серебристая,\nВ речке рыбка живёт!',
  С: 'Солнце светит ярко-ярко,\nСолнце греет нас теплом.\nСолнце — жёлтое, как мячик, —\nМы на солнышке растём!',
  Т: 'Тигр важный, полосатый,\nКак большая кошка, мягкий.\nТигр хвостиком виляет,\nТигр нас не обижает.',
  У: 'Утка плавает в пруду,\nУтка крякает: «Кря-кря!»\nУтка с утятами вместе —\nМаленькая дружная семья.',
  Ф: 'Флаг на палочке висит,\nФлаг на солнышке блестит.\nФлаг — как радуга, цветной,\nФлаг красивый и живой.',
  Х: 'Хомяк в клетке жил да был,\nХомяк щёчки набил.\nОн зерно в них собирал,\nСпать на зиму запасал.',
  Ц: 'Цапля по болоту ходит,\nЦапля лягушек находит.\nЦапля — важная птица:\nНа одной ноге стоит.',
  Ч: 'Черепаха по дорожке\nМедленно-медленно ползёт.\nДомик свой, как черепашка,\nНа спине она несёт.',
  Ш: 'Шарик лёгкий, шарик красный\nРвётся в небо от руки.\n«Отпусти меня! — он просит, —\nПолечу я в облака!»',
  Щ: 'Щенок весёлый, как мячик,\nЩенок с бантиком на шее.\nЩенок прыгает и скачет,\nЩенок лает: «Гав-гав-гав!»',
  Ъ: 'Твёрдый знак в словах стоит,\nТвёрдо с нами говорит:\n«Съел, подъехал, объявление —\nЯ — твёрдый знак, без сомнения!»',
  Ы: 'Ы — простая буква, знай!\nЫ в словах: сыр, дым, давай!\nМышь, тыква, рыба, дымок —\nЫ — весёлый наш дружок!',
  Ь: 'Мягкий знак в конце стоит,\nМягко-мягко так звучит.\nМедведь, лось, метель, постель —\nВсё смягчает он теперь.',
  Э: 'Эхо по лесу гуляет,\nЭхо песни повторяет.\nКрикнем: «Э-эй!» — оно в ответ:\n«Э-эй! Э-эй!» — как наш секрет.',
  Ю: 'Юла крутится, поёт,\nЮла весело живёт.\nПокрути её рукой —\nЗапоёт она с тобой!',
  Я: 'Яблоко с ветки упало,\nЯблоко в травку попало.\nЯблоко красное, сладкое,\nЯблоко сочное, гладкое.',
};

export const VIDEO_MAP: Record<string, number> = {
  А: require('../../assets/videos/a.mp4'),
  Б: require('../../assets/videos/b.mp4'),
  В: require('../../assets/videos/v.mp4'),
  Г: require('../../assets/videos/g.mp4'),
  Д: require('../../assets/videos/d.mp4'),
  Е: require('../../assets/videos/e.mp4'),
  Ё: require('../../assets/videos/yo.mp4'),
  Ж: require('../../assets/videos/je.mp4'),
  З: require('../../assets/videos/z.mp4'),
  И: require('../../assets/videos/i.mp4'),
  Й: require('../../assets/videos/yi.mp4'),
  К: require('../../assets/videos/k.mp4'),
  Л: require('../../assets/videos/l.mp4'),
  М: require('../../assets/videos/m.mp4'),
  Н: require('../../assets/videos/n.mp4'),
  О: require('../../assets/videos/o.mp4'),
  П: require('../../assets/videos/p.mp4'),
  Р: require('../../assets/videos/r.mp4'),
  С: require('../../assets/videos/c.mp4'),
  Т: require('../../assets/videos/t.mp4'),
  У: require('../../assets/videos/u.mp4'),
  Ф: require('../../assets/videos/f.mp4'),
  Х: require('../../assets/videos/h.mp4'),
  Ц: require('../../assets/videos/ce.mp4'),
  Ч: require('../../assets/videos/che.mp4'),
  Ш: require('../../assets/videos/she.mp4'),
  Щ: require('../../assets/videos/cha.mp4'),
  Ъ: require('../../assets/videos/tv.mp4'),
  Ы: require('../../assets/videos/ui.mp4'),
  Ь: require('../../assets/videos/mya.mp4'),
  Э: require('../../assets/videos/yeu.mp4'),
  Ю: require('../../assets/videos/yooo.mp4'),
  Я: require('../../assets/videos/ya.mp4'),
};
