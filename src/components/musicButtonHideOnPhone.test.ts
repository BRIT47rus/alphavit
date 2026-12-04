/// <reference types="jest" />
const fs = jest.requireActual<{
  readFileSync: (p: string, enc: string) => string;
  readdirSync: (
    p: string,
    opts: { withFileTypes: true },
  ) => { name: string; isDirectory: () => boolean }[];
}>('fs');
const path = jest.requireActual<{
  join: (...parts: string[]) => string;
  extname: (p: string) => string;
}>('path');
declare const __dirname: string;

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (path.extname(entry.name) === '.tsx') out.push(full);
  }
  return out;
}

const srcRoot = path.join(__dirname, '..');
const musicButton = fs.readFileSync(path.join(__dirname, 'MusicButton.tsx'), 'utf8');
const usages = walk(srcRoot)
  .flatMap((file) =>
    fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.includes('<MusicButton'))
      .map((line) => ({ file, line })),
  );

/**
 * VK mobile: системные кнопки ВК занимают правый верхний угол. На телефонах
 * кнопка музыки скрыта на всех экранах, но занимаемое место сохранено, чтобы
 * соседние кнопки не съезжали (решение владельца 2026-12-04).
 */
describe('MusicButton: скрыта на телефонах, место сохранено', () => {
  it('есть ветка hideOnPhone для phoneRole', () => {
    expect(musicButton).toMatch(/if \(hideOnPhone && phoneRole\)/);
    expect(musicButton).toMatch(/width: size \+ 6 \+ vkTopInset/);
  });

  it('все использования просят скрытие на телефоне', () => {
    expect(usages.length).toBeGreaterThan(20);
    for (const { file, line } of usages) {
      expect(`${file}: ${line}`).toMatch(/<MusicButton\b[^>]*hideOnPhone/);
    }
  });
});
