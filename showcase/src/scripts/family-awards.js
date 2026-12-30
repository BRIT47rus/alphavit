import { medals } from './family-milestones.js';

export function startAwards(root, suffix) {
  const panel = root.querySelector('[data-medals]');
  const total = root.querySelector('[data-medal-count]');
  const status = root.querySelector('[data-medal-status]');
  const save = root.querySelector('button');
  const profile = ['Котёнок','Лисёнок','Зайчонок','Мишка'][Number(suffix.slice(1)) || 0];
  const el = (tag, text) => {
    const n = document.createElement(tag);
    if (text) n.textContent = text;
    return n;
  };
  let snapshot, rows = [];
  save.onclick = async () => {
    save.disabled = true;
    status.textContent = 'Готовим наклейки…';
    try {
      const file = await stickerSheet(rows.filter(row => row.earned), profile);
      const link = el('a');
      link.download = 'bukwosha-nakleyki.png';
      link.href = file;
      link.click();
      setTimeout(() => URL.revokeObjectURL(file),60000);
      status.textContent = 'Лист готов. Распечатайте его на А4 и вырежьте наклейки по пунктиру.';
    } catch { status.textContent = 'Не удалось создать лист. Проверьте соединение и попробуйте ещё раз.'; }
    finally { save.disabled = false; }
  };
  return data => {
    const items = medals(data, suffix), key = JSON.stringify(items);
    if (key === snapshot) return;
    snapshot = key;
    rows = items;
    const earned = items.filter(item=>item.earned).length;
    total.textContent = 'Профиль «'+profile+'» · Получено '+earned+' из '+items.length;
    panel.replaceChildren(...items.map(m => {
      const card = el('li');
      const badge = el('div');
      badge.className = 'award-badge';
      const image = el('img');
      image.src = m.src;
      image.width = image.height = 80;
      image.alt = '';
      badge.append(image);
      const title = el('h3',m.label);
      const caption = el('span',m.earned ? '✓ Получено' : m.current+' из '+m.goal);
      caption.className = 'award-amount';
      const target = el('a',m.earned ? 'Повторить' : m.hint);
      target.href = m.href;
      if (m.earned) {
        card.className = 'award-won';
        target.setAttribute('aria-label','Повторить занятие. '+m.hint);
      }
      card.append(badge,title,caption,target);
      return card;
    }));
    status.textContent = earned ? 'Наклейки можно скачать и распечатать на одном листе.' : 'Отметьте первую букву в трекере, чтобы открыть наклейку.';
    save.hidden = !earned;
    root.hidden = false;
  };
}

async function stickerSheet(items, profile) {
  const images = await Promise.all(items.map(async item => {
    const img = new Image();
    img.src = item.src;
    await img.decode();
    return img;
  }));
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1240; canvas.height = 1754;
  const ctx = canvas.getContext('2d');
  const font = getComputedStyle(document.body).fontFamily;
  const inks = ['rgb(231,244,255)','rgb(255,235,204)','rgb(232,246,204)','rgb(255,227,234)','rgb(233,229,255)','rgb(211,248,241)'];
  function text(str,x,y,size,max) {
    ctx.fillStyle = 'rgb(49,45,56)';
    ctx.font = '900 '+size+'px '+font;
    ctx.textAlign = 'center';
    ctx.fillText(str,x,y,max);
  }
  ctx.fillStyle = 'white'; ctx.fillRect(0,0,1240,1754);
  text('Наклейки Буквоши',620,105,66,1100);
  text('Профиль «'+profile+'»',620,162,36,1100);
  items.forEach((row,i)=>{
    const x = i%2 ? 895 : 345, y = 425+Math.floor(i/2)*492;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgb(111,118,123)';
    ctx.setLineDash([12,10]);
    ctx.beginPath(); ctx.arc(x,y,224,0,Math.PI*2); ctx.stroke();
    ctx.fillStyle = inks[i];
    ctx.beginPath(); ctx.arc(x,y,205,0,Math.PI*2); ctx.fill();
    const img = images[i], zoom = Math.min(256/img.naturalWidth,232/img.naturalHeight);
    const w=img.naturalWidth*zoom, h=img.naturalHeight*zoom;
    ctx.drawImage(img,x-w/2,y+60-h,w,h);
    ctx.fillStyle='rgb(255,183,45)';
    for (const dir of [-1,1]) {
      ctx.beginPath();
      for (let j=0;j<10;j++) {
        const a = j*Math.PI/5, d = j%2 ? 14 : 32;
        ctx.lineTo(x+dir*148+d*Math.sin(a),y-42-d*Math.cos(a));
      }
      ctx.closePath();ctx.fill();
    }
    text(row.label,x,y+112,38,306);
    text('Буквоша',x,y+154,24,216);
  });
  text('Вырежьте по пунктиру   •   bukwosha.ru',620,1690,30,1100);
  return new Promise((resolve,reject) => canvas.toBlob(blob => blob ? resolve(URL.createObjectURL(blob)) : reject(Error('PNG')), 'image/png'));
}
