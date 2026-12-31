import {imprint} from './ink.js';
const $=id=>document.getElementById(id),score=$('score'), screen=$('space');
const ctx=screen.getContext('2d',{alpha:false});
const length=21.65;
let worker,ready=false,busy=false,failed=false,reduce=false,active=false,serial=0;
let done,letter,elapsed=0,start=null,speaker,raf,limit=310000,pending=false,timer;
function texture(w,h){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas.getContext('2d',{willReadFrequently:true});
}
async function loadMap(name){
  const image=new Image();
  image.src='./assets/'+name+'.webp';
  await image.decode();
  const w=name==='clouds'?1024:2048,h=w/2;
  const surface=texture(w,h);
  surface.drawImage(image,0,0,w,h);
  return surface.getImageData(0,0,w,h).data;
}
function sendInk(){
  const ink=texture(1024,1198),widths=[],rows=imprint(ink.canvas,letter,widths);
  const pixels=ink.getImageData(0,0,1024,1198).data;
  worker.postMessage({ink:pixels,rows,widths},[pixels.buffer]);
}
function unavailable(){
  failed=true;worker?.terminate();
  if(active){
    finish();
    $('notice').textContent='โหลดฉาก 3D ไม่สำเร็จ เปิดจดหมายให้อ่านแล้ว';
    $('notice').hidden=false;
    setTimeout(()=>$('notice').hidden=true,3700);
  }
}
export async function prepare(){
  if(worker||failed)return;
  try{
    worker=new Worker(new URL('./projector.js',import.meta.url),{type:'module'});
    worker.onerror=unavailable;
    worker.onmessage=({data})=>{
      if(data.failed)return unavailable();
      if(data.ready){
        ready=true;
        if(active)sendInk();
        draw();return;
      }
      busy=false;
      if(serial!==data.serial){draw();return}
      const {w,h,time,image,cost}=data;
      if(screen.width!==w||screen.height!==h){screen.width=w;screen.height=h}
      ctx.putImageData(new ImageData(image,w,h),0,0);
      if(!active){if(pending)draw();return}
      if(start===null){
        clearTimeout(timer);
        start=performance.now();
        score.currentTime=0;
        if(!document.hidden)score.play().catch(()=>{});
        raf=requestAnimationFrame(step);
      }
      if(cost>48)limit=Math.max(144000,limit*.84);
      else if(cost<28)limit=Math.min(780000,limit*1.1);
      if(!reduce)captions(time);
    };
    const maps=await Promise.all(['earth','lights','clouds'].map(loadMap));
    worker.postMessage({maps},maps.map(p=>p.buffer));
  }catch{unavailable()}
}
function draw(){
  if(!ready||busy||failed||document.hidden){pending=true;return}
  pending=false;
  const budget=active?Math.round(limit/16000)*16000:1160000;
  const ratio=Math.min(devicePixelRatio||1,Math.sqrt(budget/(innerWidth*innerHeight)));
  const w=Math.max(1,Math.floor(innerWidth*ratio)),h=Math.max(1,Math.floor(innerHeight*ratio));
  let time=active?elapsed:0;
  if(reduce&&active){
    const shots=[0,3.18,5.4,8.35,11.5,13.4,15.3,18.1,20];
    const still=[2.91,3.8,7.87,9.51,11.69,13.88,16.99,19.82,21];
    const index=shots.filter(t=>time>=t).length-1;
    captions(time);
    time=still[index];
    if(draw.previous===time&&screen.width===w&&screen.height===h)return;
  }
  draw.previous=time;
  busy=true;
  worker.postMessage({w,h,time,play:active,reduced:reduce,serial});
}
export function reduceMotion(value){reduce=value;draw.previous=-1}
export function setSound(v){
  score.muted=!v;
  if(!v)window.speechSynthesis?.cancel();
  if(v&&active&&start!==null&&score.paused){score.currentTime=elapsed;score.play().catch(()=>{})}
}
function callFriend(){
  if(speaker)return;
  speaker=true;
  if(!score.muted&&window.speechSynthesis){
    const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('th')&&v.localService);
    if(voice){
      const line=new SpeechSynthesisUtterance('เฮ้ย! มองบนฟ้าสิ!');
      line.voice=voice;line.lang='th-TH';line.rate=1.08;
      speechSynthesis.speak(line);
    }
  }
}
function captions(t){
  let caption='';
  if(t>=3.26&&t<5.21){caption='“เฮ้ย! มองบนฟ้าสิ!”';callFriend()}
  if(t>14.65&&t<16.96)caption='ถึงโลกจะเปลี่ยนไป…';
  if(t>17.04&&t<18.89)caption='ก็อยากให้คำนี้ไปถึงเธอ';
  if($('words').textContent!==caption)$('words').textContent=caption;
}
function step(ts){
  if(!active||document.hidden)return;
  elapsed=Math.max(0,(ts-start)/1000);
  if(elapsed>=length){finish();return}
  $('time').style.transform='scaleX('+elapsed/length+')';
  draw();raf=requestAnimationFrame(step);
}
export function perform(data,cb){
  if(active)return;
  serial++;done=cb;letter=data;active=true;elapsed=0;start=null;speaker=false;
  draw.previous=-1;limit=310000;
  if(failed)return unavailable();
  $('cinema').hidden=false;$('words').textContent='กำลังเปิดจดหมาย…';
  $('time').style.transform='scaleX(0)';
  $('skip').focus({preventScroll:true});
  window.speechSynthesis?.getVoices();
  score.currentTime=0;score.play().catch(()=>{});score.pause();
  timer=setTimeout(unavailable,30000);
  if(ready){sendInk();draw()}else prepare();
}
export function finish(){
  if(!active)return;
  clearTimeout(timer);cancelAnimationFrame(raf);
  serial++;active=false;start=null;
  window.speechSynthesis?.cancel();
  score.pause();$('cinema').hidden=true;
  done();draw();
}
window.addEventListener('resize',()=>{if(!active)draw()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    cancelAnimationFrame(raf);score.pause();
  }else if(active&&start!==null){
    start=performance.now()-elapsed*1000;score.currentTime=elapsed;
    score.play().catch(()=>{});raf=requestAnimationFrame(step);
  }else draw();
});
