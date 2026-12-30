import { coloringPreview, loadColoring, saveColoring, type PaintAction } from './coloringDrafts.web';

describe('личный альбом', () => {
  it('сохраняет независимые страницы и удаляет из галереи очищенную', () => {
    const lines: PaintAction[] = [{ tool:'rainbow', color:2, width:52, points:[0,1,2,3] }];
    saveColoring('one', lines, 'data:image/webp;base64,QQ==');
    lines.pop();
    expect(loadColoring('one')[0].points).toEqual([0,1,2,3]);
    expect(loadColoring('other')).toEqual([]);
    expect(coloringPreview('one')).toBeTruthy();
    saveColoring('one', [], '');
    expect(coloringPreview('one')).toBeNull();
    expect(loadColoring('one')).toEqual([]);
  });
  it('не передаёт ошибочные координаты и инструменты в рисование', () => {
    saveColoring('bad', [
      { tool:'bucket', color:3, width:20, points:[-1] },
      { tool:'brush', color:19, width:30, points:[17] },
    ], 'data:image/webp;base64,QQ==');
    expect(loadColoring('bad')).toEqual([]);
  });
});
