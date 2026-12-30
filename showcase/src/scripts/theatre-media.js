import {frame,paint} from './theatre-render.js';
import {brandOf} from './theatre-career.js';
import {nameFrame,studioIntro} from './theatre-name.js';
import {duration} from './theatre-film.js';
import {sentence} from './theatre-book-model.js';
const dark='rgb(28 36 76)', light='rgb(255 246 216)';
const introLength=movie=>movie.brand&&brandOf(movie.brand)?2.4:0;
export const totalTime=movie=>introLength(movie)+(movie.nameFilm?12:duration*movie.scenes.length);
const titleTime=1.85;
const fonts='"Nunito",sans-serif';
function caption(c,text,y,strength){
  if(!text||strength<=0)return;
  c.save();
  c.globalAlpha=Math.min(1,strength);
  c.textAlign='center';c.textBaseline='middle';
  let pt=48;
  do{c.font='900 '+pt+'px '+fonts;pt-=2;}while(c.measureText(text).width>796&&pt>=22);
  const w=Math.min(894,c.measureText(text).width+86);
  c.fillStyle=dark;
  c.beginPath();c.roundRect(480-w/2,y-42,w,84,38);c.fill();
  c.fillStyle=light;c.fillText(text,480,y+3,810);
  c.restore();
}
export function shot(canvas,movie,elapsed){
  const intro=introLength(movie);
  if(elapsed<intro)return paint(canvas,c=>studioIntro(c,movie.brand,Math.max(0,elapsed)));
  const time=Math.max(0,Math.min(elapsed,totalTime(movie)-.001)-intro);
  if(movie.nameFilm)return paint(canvas,c=>nameFrame(c,movie.nameFilm,time));
  const i=Math.floor(time/duration), t=time-i*duration;
  paint(canvas,c=>{
    frame(c,movie.scenes[i],t);
    if(movie.scenes[i].phrase!==undefined){
      const strength=movie.credits&&i===movie.scenes.length-1 ? (duration-titleTime-t)*3 : 1;
      caption(c,sentence(movie.scenes[i]),548,Math.min(strength,t*4));
    }
    if(movie.transition==='fade'){
      const opacity=Math.max(i>0?1-t/.36:0,i<movie.scenes.length-1?1-(duration-t)/.36:0);
      if(opacity>0){c.save();c.fillStyle=dark;c.globalAlpha=opacity;c.fillRect(0,0,960,600);c.restore();}
    }
    caption(c,movie.title,83,(titleTime-time)*3);
    caption(c,movie.credits,520,(time+intro-totalTime(movie)+titleTime)*3);
  });
}

let sound;
const buffers=new Map();
export function unlockSound(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)throw Error('audio');
  sound??=new Audio();
  if(sound.state!=='running')sound.resume().catch(()=>{});
  return sound;
}
async function clip(ctx,name){
  if(!buffers.has(name)){
    const p=fetch('/audio/theatre/'+name+'.mp3').then(r=>{
      if(!r.ok)throw Error('audio');
      return r.arrayBuffer();
    }).then(b=>ctx.decodeAudioData(b));
    buffers.set(name,p);
    p.catch(()=>buffers.delete(name));
  }
  return buffers.get(name);
}
function cancelIfNeeded(signal){
  if(signal.aborted)throw new DOMException('Stopped','AbortError');
}
export async function soundtrack(movie,voices,capture,signal){
  if(!movie.music&&!movie.sfx&&!voices.some(Boolean))return {start(){},close(){}};
  const ctx=unlockSound();
  const [music,fx]=await Promise.all([movie.music&&clip(ctx,'premiere'),movie.sfx&&clip(ctx,'sparkle')]);
  cancelIfNeeded(signal);
  const dest=capture?ctx.createMediaStreamDestination():ctx.destination;
  const playing=[];
  function play(buffer,when,end,level){
    if(!buffer)return;
    const source=ctx.createBufferSource(), gain=ctx.createGain();
    source.buffer=buffer;
    // The existing score is shorter than a six-page story. Repeat only music, never a child's take.
    if(buffer===music && end-when>buffer.duration)source.loop=true;
    gain.gain.setValueAtTime(level,when);
    gain.gain.setValueAtTime(level,Math.max(when,end-.24));
    gain.gain.linearRampToValueAtTime(0,end);
    source.connect(gain);gain.connect(dest);
    source.start(when,0,end-when);
    playing.push(source);
  }
  function close(){
    for(const src of playing){try{src.stop();src.disconnect();}catch{}}
    if(capture)dest.stream.getTracks().forEach(track=>track.stop());
  }
  signal.addEventListener('abort',close,{once:true});
  return {close,stream:capture?dest.stream:null,start(){
    const at=ctx.currentTime;
    play(music,at,at+totalTime(movie),voices.some(Boolean) ? .17 : .47);
    if(movie.nameFilm)play(fx,at+introLength(movie)+8.7,at+introLength(movie)+10.45,.55);
    movie.scenes.forEach((s,i)=>{
      const start=at+introLength(movie)+i*duration;
      play(voices[i],start,start+duration,1);
      play(fx,start+2.55,start+4.3,voices[i] ? .24 : .66);
    });
  }};
}

// One bounded take, in RAM only. Cancelling during the permission dialog still stops any late stream.
export async function takeVoice(signal,ready){
  const ctx=unlockSound();
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('unsupported');
  const stream=await navigator.mediaDevices.getUserMedia({audio:true,video:false});
  const release=()=>stream.getTracks().forEach(t=>t.stop());
  try{
    cancelIfNeeded(signal);
    const recorder=new MediaRecorder(stream);
    const parts=[];
    const done=new Promise((resolve,reject)=>{
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
      recorder.onstop=resolve;
      recorder.onerror=()=>reject(Error('recording'));
    });
    recorder.start();
    const stop=()=>{if(recorder.state!=='inactive')recorder.stop();release();};
    signal.addEventListener('abort',stop,{once:true});
    const timer=setTimeout(stop,6000);
    try{ready(stop);await done;}finally{clearTimeout(timer);signal.removeEventListener('abort',stop);}
    cancelIfNeeded(signal);
    const blob=new Blob(parts,{type:recorder.mimeType});
    return await ctx.decodeAudioData(await blob.arrayBuffer());
  }finally{release();}
}

export function videoType(){
  if(!window.MediaRecorder?.isTypeSupported||!HTMLCanvasElement.prototype.captureStream)return '';
  return ['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t))||'';
}
export async function createVideo(movie,voices,signal,progress){
  const type=videoType();
  if(!type)throw Error('unsupported');
  const canvas=document.createElement('canvas');
  canvas.width=960;canvas.height=600;
  const music=await soundtrack(movie,voices,true,signal);
  let stream,recorder;
  try{
    cancelIfNeeded(signal);
    shot(canvas,movie,0);
    stream=canvas.captureStream(25);
    for(const audio of music.stream?.getAudioTracks()||[])stream.addTrack(audio);
    recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:3500000});
    const chunks=[];
    await new Promise((resolve,reject)=>{
      let raf;
      const clean=()=>{cancelAnimationFrame(raf);signal.removeEventListener('abort',stop);};
      const stop=()=>{clean();if(recorder.state!=='inactive')recorder.stop();};
      signal.addEventListener('abort',stop,{once:true});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onerror=()=>{clean();reject(Error('video'));};
      recorder.onstop=()=>{clean();resolve();};
      recorder.start();
      const start=performance.now();
      music.start();
      const update=now=>{
        try{
          const elapsed=(now-start)/1000;
          shot(canvas,movie,elapsed);
          progress(Math.min(1,elapsed/totalTime(movie)));
          if(elapsed>=totalTime(movie))stop();
          else raf=requestAnimationFrame(update);
        }catch(e){clean();reject(e);}
      };
      update(start);
    });
    cancelIfNeeded(signal);
    if(!chunks.length)throw Error('empty');
    const mime=recorder.mimeType.split(';')[0];
    return {blob:new Blob(chunks,{type:mime}),ext:mime.endsWith('mp4')?'mp4':'webm'};
  }finally{
    if(recorder?.state==='recording')recorder.stop();
    stream?.getTracks().forEach(t=>t.stop());
    music.close();
    canvas.width=canvas.height=0;
  }
}
