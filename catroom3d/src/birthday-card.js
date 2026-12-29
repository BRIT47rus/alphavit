import {currentProfile,profile} from './book.js';

// Shared by the family dashboard and the 3D party. No text leaves the canvas
// or goes into a URL, a filename, a saved preference or a profile.
const ink='rgb(48,55,96)',teal='rgb(20,103,91)',gold='rgb(255,201,60)';
const palette=['lightsalmon','mediumturquoise',gold,'plum','lightskyblue'];
function draw(canvas,name,cat){
  const c=canvas.getContext('2d');
  const box=(x,y,w,h,r,fill)=>{
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  };
  const oval=(x,y,a,b,fill)=>{
    c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  };
  function text(s,y,size,color=ink){
    c.font='900 '+size+'px Nunito, "Segoe UI", sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
    c.fillText(s,600,y,960);
  }
  const sky=c.createLinearGradient(0,0,0,940);
  sky.addColorStop(0,'lightcyan');sky.addColorStop(.67,'cornsilk');sky.addColorStop(1,'peachpuff');
  box(0,0,1200,960,0,sky);
  box(35,35,1130,890,65,'rgba(255,255,255,.5)');
  c.lineWidth=7;c.strokeStyle='white';c.stroke();
  for(let i=0;i<16;i++){
    const x=i*76+30,y=108-.00027*(x-600)**2;
    c.beginPath();c.moveTo(x-38,y-53);c.lineTo(x+38,y-53);c.lineTo(x,y+20);
    c.fillStyle=palette[i%5];c.fill();
  }
  for(const s of [-1,1]){
    for(let i=0;i<3;i++){
      const x=600+s*[350,220,405][i],y=[377,450,502][i];
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x,y+189,600+s*285,676);
      c.lineWidth=4;c.strokeStyle='burlywood';c.stroke();
      oval(x,y,71,91,palette[(i+(s+1))%5]);oval(x-26,y-40,13,22,'rgba(255,255,255,.68)');
    }
  }
  text('С днём рождения!',213,90);
  if(cat)c.drawImage(cat,390,252,420,420);
  else text('★',462,240,gold);
  box(91,668,1018,128,64,'white');
  text(name||'От Буквоши с любовью',734,77,teal);
  text('Пусть каждый день дарит открытия!',856,47);
}

export function openBirthdayCard(){
  if(currentProfile()!==profile||document.getElementById('birthday-card'))return;
  const dialog=document.createElement('dialog');
  dialog.id='birthday-card';
  dialog.setAttribute('aria-label','Открытка от Буквоши');
  dialog.innerHTML=`
    <style>
      #birthday-card{margin:auto;box-sizing:border-box;width:min(94vw,520px);max-width:96vw;max-height:92dvh;overflow:auto;overscroll-behavior:contain;border:0;border-radius:22px;padding:12px;background:floralwhite;color:rgb(48,55,96);font:700 16px/1.35 Nunito,"Segoe UI",sans-serif;text-align:center}
      #birthday-card::backdrop{background:rgba(34,24,61,.64)}
      #birthday-card canvas{display:block;width:min(100%,60dvh);height:auto;margin:0 auto 10px;border-radius:14px}
      #birthday-card label{display:block;font:inherit;color:inherit}
      #birthday-card input,#birthday-card button{font:inherit;min-height:46px;color:inherit;box-sizing:border-box;border:2px solid rgb(20,103,91);background:white;border-radius:14px;padding:7px 12px}
      #birthday-card input{width:100%;margin:5px 0 9px;user-select:text;-webkit-user-select:text}
      #birthday-card button{cursor:pointer;flex:1 0 auto}
      #birthday-card button:first-child{background:rgb(20,103,91);color:white}
      #birthday-card input:focus-visible,#birthday-card button:focus-visible{outline:3px solid royalblue;outline-offset:1px}
      #birthday-card div{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}
      #birthday-card small{display:block;font:600 14px/1.35 Nunito,"Segoe UI",sans-serif;margin-top:8px;color:inherit}
      @media(max-height:460px) and (min-width:500px){
        #birthday-card[open]{display:grid;grid-template-columns:40% 1fr;gap:0 12px;align-items:center;width:min(96vw,690px)}
        #birthday-card canvas{grid-row:1/4;margin:0}
      }
    </style>
    <canvas width="1200" height="960" role="img"></canvas>
    <label>Имя на открытке (по желанию)
      <input type="text" class="ym-disable-keys" autocomplete="off" spellcheck="false" maxlength="24" placeholder="Например, Саша">
    </label>
    <div><button type="button" disabled>Скачать PNG</button><button type="button" autofocus>Закрыть</button></div>
    <small role="status">Имя останется только на вашей открытке.</small>`;
  const input=dialog.querySelector('input'),sheet=dialog.querySelector('canvas'),message=dialog.querySelector('small');
  const [save,close]=dialog.querySelectorAll('button'),cat=new Image();
  let art=null;
  function refresh(){
    const name=input.value.trim().replace(/\s+/g,' ');
    sheet.setAttribute('aria-label','С днём рождения'+(name?', '+name:'')+'! Пусть каждый день дарит открытия!');
    draw(sheet,name,art);
  }
  const reset=()=>dialog.close();
  function check(){if(currentProfile()!==profile)reset()}
  dialog.onclose=()=>{
    input.value='';sheet.width=1;dialog.remove();
    window.removeEventListener('pagehide',reset);
    window.removeEventListener('storage',check);
  };
  input.oninput=refresh;
  close.onclick=reset;
  save.onclick=()=>{
    if(currentProfile()!==profile){reset();return}
    save.disabled=true;
    sheet.toBlob(blob=>{
      save.disabled=false;
      if(!dialog.open||currentProfile()!==profile)return;
      if(!blob){message.textContent='Не удалось создать открытку. Попробуйте ещё раз.';return}
      const a=document.createElement('a');
      a.href=URL.createObjectURL(blob);a.download='bukwosha-birthday.png';
      dialog.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      message.textContent='Открытка готова. Если изображение открылось в новой вкладке, сохраните его оттуда.';
    },'image/png');
  };
  document.body.append(dialog);
  dialog.showModal();
  window.addEventListener('storage',check);
  window.addEventListener('pagehide',reset);
  refresh();
  cat.onload=()=>{if(dialog.open){art=cat;refresh();save.disabled=false}};
  cat.onerror=()=>{save.disabled=false};
  cat.src='/img/logo-360.webp';
}
