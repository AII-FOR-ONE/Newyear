const $=id=>document.getElementById(id);
const dust=$('dust'),ctx=dust.getContext('2d'),score=$('score');
const clamp=x=>Math.max(0,Math.min(x,1));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
let runtime,init,active=false,reduce=false,done,elapsed=0,start=0,paused=false,speaker=false;
let width,height,frame,last=0,nowLetter;
let glints=Array.from({length:140},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
const setSize=()=>{
  width=innerWidth;height=innerHeight;
  dust.width=width;dust.height=height;
  runtime?.resize(width,height);
};
addEventListener('resize',setSize);setSize();
function glow(x,y,r,hot){
  ctx.fillStyle=hot?'#ffbc63':'#fff6df';
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function atmosphere(t){
  ctx.clearRect(0,0,width,height);
  if(reduce)return;
  const phase=active?elapsed:-1;
  const impact=phase-12;
  const fire=impact>=0&&impact<5;
  ctx.save();ctx.globalCompositeOperation='lighter';
  ctx.shadowBlur=7;ctx.shadowColor=fire?'#ff5900':'#ffd688';
  const n=width<600?55:100;
  for(let i=0;i<n;i++){
    let [u,v,r,b]=glints[i];
    ctx.globalAlpha=(.38+.3*Math.sin(t*(.4+b*1.2)+u*359))*(active?.66:1);
    glow(width*((u+t*(.002+b*.001))%1),height*(1-(v+t*(.001+r*.004))%1),.25+r*r*1.35,b>.48);
  }
  if(!active || (phase>4.7&&phase<8)){
    for(let j=0;j<3;j++){
      const p=(t*.21+.34*j)%1;
      if(p>.28)continue;
      ctx.globalAlpha=.85*Math.sin(Math.PI*p/.28);
      const x=(.87-.27*j-p*.68)*width,y=(.07+.19*j+p*.68)*height;
      const g=ctx.createLinearGradient(x,y,x+112,y-55);
      g.addColorStop(0,'#fff8e2');g.addColorStop(1,'#fbb35b00');ctx.strokeStyle=g;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+112,y-55);ctx.stroke();
    }
  }
  if(fire){
    for(let [u,v,r,b] of glints){
      const a=u*Math.PI*2, d=Math.pow(impact,.64)*(.1+v)*width*.64;
      const x=Math.cos(a)*d,y=Math.sin(a)*d;
      ctx.globalAlpha=clamp(1-impact/4.5)*r;
      ctx.strokeStyle=b>.5?'#fff2b6':'#ff7b24';ctx.lineWidth=r*2;
      ctx.beginPath();ctx.moveTo(width/2+x,height/2+y);
      ctx.lineTo(width/2+x*(1+b*.07),height/2+y*(1+b*.07));ctx.stroke();
    }
  }
  ctx.restore();
}
function ambient(ts){
  if(!active && ts-last>42){atmosphere(ts*.001);last=ts}
  if(!active&&!reduce)frame=requestAnimationFrame(ambient);
}
export function reduceMotion(value){
  reduce=value;cancelAnimationFrame(frame);
  if(reduce)ctx.clearRect(0,0,width,height);
  else if(!active) frame=requestAnimationFrame(ambient);
}
export function prepare(){
  if(!init){
    for(const src of ['skyline','writer']){const i=new Image();i.src='./assets/'+src+'.webp'}
    score.preload='auto';
    init=($('space').getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})?import('./space.js'):import('./basic.js')).then(m=>m.createScene($('space'))).then(s=>{
      runtime=s;setSize();
      if(nowLetter)runtime.write(nowLetter);
    }).catch(()=>{runtime=null});
  }
  return init;
}
export function setSound(v){
  score.muted=!v;
  if(!v)window.speechSynthesis?.cancel();
  if(v&&active&&score.paused){score.currentTime=elapsed;score.play().catch(()=>{})}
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
function stage(t){
  const c=smooth((t-4.35)/.65);
  const space=smooth((t-7.65)/.69);
  const closeup=runtime?smooth((t-2.33)/.36)*(1-smooth((t-4.13)/.45)):0;
  const impact=t-12;
  $('writer').style.opacity=(1-c)*(1-closeup)*smooth(t/.6);
  $('city').style.opacity=c*(1-space);
  $('universe').style.opacity=Math.max(closeup,space);
  $('writer').style.transform=reduce?'none':'scale('+(1.02+t*.032)+') translateY(-'+t*.53+'%)';
  $('city').style.transform=reduce?'none':'scale('+(1.18-.034*Math.min(4.5,Math.max(0,t-4)))+') translateY('+Math.max(0,6.3-t)*-2.2+'%)';
  $('glare').style.opacity=reduce?0:smooth((impact+.28)/.35)*(1-smooth((impact-.07)/1.2));
  let caption='';
  if(t<2.35) caption='กรุงเทพฯ  ·  31 ธันวาคม 2026';
  if(!runtime&&t>=2.35&&t<4.2)caption=nowLetter.message.slice(0,40);
  if(t>=4.22&&t<6.2){caption='“เฮ้ย! มองบนฟ้าสิ!”';callFriend()}
  if(t>6.38&&t<7.82)caption='อีกโลก… กำลังเข้ามาใกล้';
  if(t>14.65&&t<17.35)caption='ถึงโลกจะเปลี่ยนไป…';
  if(t>17.55&&t<19.6)caption='ก็อยากให้คำนี้ไปถึงเธอ';
  if($('words').textContent!==caption)$('words').textContent=caption;
  $('words').style.opacity=t<2.35?smooth((t-.3)/.7)*(1-smooth((t-1.9)/.4)):1;
  $('time').style.transform='scaleX('+clamp(t/20.7)+')';
  if(space||closeup){
    if(runtime){
      try{runtime.draw(t,reduce)}catch{runtime=null}
    }
    $('fallback').style.display=runtime?'none':'block';
    if(!runtime)$('fallback').style.transform='scale('+(reduce?1:1+smooth((t-8)/4)*.45)+')';
  }
}
function step(ts){
  if(!active||paused)return;
  elapsed=Math.max(0,(ts-start)/1000);
  if(elapsed>=20.7){finish();return}
  stage(elapsed);atmosphere(ts*.001);
  frame=requestAnimationFrame(step);
}
export function perform(data,cb){
  if(active)return;
  nowLetter=data;prepare();window.speechSynthesis?.getVoices();
  runtime?.write(data);cancelAnimationFrame(frame);
  speaker=false;active=true;done=cb;paused=false;elapsed=0;
  $('cinema').hidden=false;
  score.currentTime=0;score.play().catch(()=>{});
  start=performance.now();step(start);
  $('skip').focus({preventScroll:true});
}
export function finish(){
  if(!active)return;
  active=false;paused=false;cancelAnimationFrame(frame);
  window.speechSynthesis?.cancel();
  if(elapsed<20)score.pause();
  $('cinema').hidden=true;
  ctx.clearRect(0,0,width,height);
  done();reduceMotion(reduce);
}
document.addEventListener('visibilitychange',()=>{
  if(!active)return;
  if(document.hidden){paused=true;cancelAnimationFrame(frame);score.pause()}
  else if(paused){paused=false;start=performance.now()-elapsed*1000;score.currentTime=elapsed;score.play().catch(()=>{});step(performance.now())}
});
