import {sendLetter,openLetter} from './post.js';
import {perform,prepare,setSound,finish,reduceMotion} from './story.js';
const $=id=>document.getElementById(id);
const paper=$('letter'), names=['to','from','message'], msg=$('message');
const wishes=[
  'ถ้าได้เจอกันอีกครั้งในทุกจักรวาล\nเราก็ยังอยากนับถอยหลังไปกับเธอ\nสวัสดีปีใหม่ 2027 นะ ✨',
  'ขอให้ปีนี้มีวันที่หัวเราะจนปวดแก้ม\nมากกว่าวันที่ต้องแอบร้องไห้\nขอบคุณที่อยู่ด้วยกันอีกปีนะ',
  'ไม่ว่าปีนี้จะพาเราไปไกลแค่ไหน\nขอให้รู้ว่ายังมีเราคอยเชียร์เธอเสมอ\nขอให้เป็นปีที่ใจดีกับเธอนะ',
  'ปีนี้ขอให้ได้นอนเต็มอิ่ม กินของอร่อย\nได้เจอคนดี ๆ และได้ทำสิ่งที่รัก\nสุขสันต์วันปีใหม่!',
  'ถ้าโลกใบนี้เริ่มต้นใหม่ได้อีกครั้ง\nสิ่งแรกที่เราจะทำคือออกไปตามหาเธอ\nสวัสดีปีใหม่ คนโปรดของเรา'
];
const demo={to:'เธอในอีกโลก',from:'คนที่คิดถึงเธอ',message:wishes[0]};
let draft={to:'',from:'',message:''}, current, ticket, path, timer, sound=true, choice=-1;
const formData=()=>Object.fromEntries(names.map(n=>[n,$(n).value]));
function fill(data,locked){
  for(const n of names){$(n).value=data[n];$(n).readOnly=locked}
  $('count').value=msg.value.length+' / 500';
  msg.style.height='';msg.scrollTop=0;
}
function alertText(s) {
  clearTimeout(timer);$('notice').textContent=s;$('notice').hidden=false;
  timer=setTimeout(()=>$('notice').hidden=true,3100);
}
function dialog(which){
  $('sharing').hidden=which!=='sharing';$('instructions').hidden=which!=='instructions';
  $('info').showModal();
}
function resizePaper(){
  if(document.body.dataset.mode!=='read')return;
  msg.style.height='0px';
  const lh=parseFloat(getComputedStyle(msg).lineHeight);
  msg.style.height=Math.ceil(msg.scrollHeight/lh)*lh+'px';
  for(const n of ['to','from']){
    const e=$(n);e.style.fontSize='';
    let size=parseFloat(getComputedStyle(e).fontSize);
    while(e.scrollWidth>e.clientWidth+1 && size>14) e.style.fontSize=--size+'px';
    e.scrollLeft=0;
  }
}
function writer(){
  document.body.dataset.mode='write';$('arrival').hidden=true;paper.hidden=false;
  $('after').hidden=true;$('compose').hidden=false;
  $('to').style.fontSize=$('from').style.fontSize='';
  fill(draft,false);window.scrollTo(0,0);
}
function reveal(){
  document.body.dataset.mode='read';paper.hidden=false;$('arrival').hidden=true;
  $('compose').hidden=true;$('after').hidden=false;
  $('share').hidden=path!=='send';$('edit').querySelector('span').textContent=path==='receive'?'เขียนจดหมายใหม่':'แก้ไข';
  fill(current,true);
  resizePaper();window.scrollTo(0,0);
  if(path==='preview')alertText('ตัวอย่างเท่านั้น ยังไม่ได้ส่งจดหมาย');
}
function play(){
  $('notice').hidden=true;
  document.activeElement?.blur();window.scrollTo(0,0);
  document.body.dataset.mode='play';
  perform(current,reveal);
}
function dispatch(preview){
  draft=formData();
  if(!preview&&!draft.message.trim()){alertText('เขียนคำอวยพรก่อนส่งนะ');msg.focus();return}
  current={to:draft.to.trim()||'คนพิเศษ',from:draft.from.trim()||'คนที่คิดถึงคุณ',message:draft.message.trim()||wishes[0]};
  path=preview?'preview':'send';
  if(!preview){
    $('share').disabled=true;
    const promise=sendLetter(current).catch(()=>null);
    ticket=promise;
    promise.then(()=>{if(ticket===promise)$('share').disabled=false});
  }
  play();
}
$('help').onclick=()=>dialog('instructions');
$('reduce').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
$('reduce').onchange=()=>reduceMotion($('reduce').checked);
$('reduce').onchange();
$('sound').onclick=()=>{
  sound=!sound;setSound(sound);
  $('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'ปิดเสียง':'เปิดเสียง');
  if(document.body.dataset.mode!=='play')alertText(sound?'เปิดเสียงเมื่อเริ่มเรื่อง':'ปิดเสียงแล้ว');
};
msg.oninput=()=>{$('count').value=msg.value.length+' / 500'};
$('idea').onclick=()=>{
  const old=msg.value;
  if(old.trim()&&!wishes.includes(old)&&!confirm('แทนที่ข้อความที่เขียนด้วยคำอวยพรใหม่ไหม'))return;
  choice=(choice+1+Math.floor(Math.random()*(wishes.length-1)))%wishes.length;
  msg.value=wishes[choice];msg.scrollTop=0;msg.oninput();
};
paper.onsubmit=e=>{e.preventDefault();if(document.body.dataset.mode==='write')dispatch(false)};
$('preview').onclick=()=>dispatch(true);
$('skip').onclick=finish;
$('replay').onclick=play;
$('edit').onclick=()=>{
  if(path==='receive'){history.replaceState(null,'',location.pathname);draft={to:'',from:'',message:''}}
  writer();
};
$('open').onclick=play;$('read').onclick=reveal;
$('share').onclick=async()=>{
  const code=await ticket;
  if(!code){alertText('สร้างลิงก์ไม่สำเร็จ ลองส่งอีกครั้งใน Safari หรือ Chrome');return}
  $('link').value=location.origin+location.pathname+code;
  $('copy').textContent='คัดลอกลิงก์';
  $('native').hidden=!navigator.share;
  dialog('sharing');
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='คัดลอกแล้ว ✓'}
  catch{$('link').select();$('copy').textContent='แตะค้างที่ลิงก์เพื่อคัดลอก'}
};
$('native').onclick=async()=>{
  try{await navigator.share({title:'Happy New Year 2027',text:'มีจดหมายปีใหม่ส่งถึงคุณ ✨',url:$('link').value})}
  catch(e){if(e.name!=='AbortError')$('copy').textContent='ลองคัดลอกลิงก์แทน'}
};
async function receive(){
  path='receive';paper.hidden=true;$('arrival').hidden=false;$('read').hidden=true;
  document.body.dataset.mode='arrival';
  try{
    current=location.hash==='#demo'?demo:await openLetter(location.hash);
    $('recipient').textContent='ถึง '+current.to;
    $('arrivalNote').textContent='มีจดหมายปีใหม่จาก '+current.from;
    $('open').disabled=false;$('read').hidden=false;
  }catch{
    $('recipient').textContent='ยังเปิดจดหมายไม่ได้';
    $('arrivalNote').textContent='ตรวจสอบอินเทอร์เน็ตและลิงก์ให้ครบ แล้วลองอีกครั้ง';
    $('open').textContent='ลองอีกครั้ง';$('open').disabled=false;$('open').onclick=()=>location.reload();
  }
}
if(location.hash)receive();
window.addEventListener('hashchange',()=>location.reload());
window.addEventListener('resize',resizePaper);
document.fonts.ready.then(resizePaper);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.dataset.mode==='play')finish()});
if(!navigator.connection?.saveData) setTimeout(prepare,800);
