export function imprint(canvas,{to,from,message},widths=[]){
  const p=canvas.getContext('2d');
  p.fillStyle='#fff1d3';p.fillRect(0,0,1024,1198);
  p.strokeStyle='#b48b55';p.lineWidth=2;p.strokeRect(24,24,976,1150);
  p.textAlign='center';p.fillStyle='#12203d';p.font='122px Vibes,serif';
  p.fillText('Happy New Year',512,174,840);
  p.fillStyle='#986128';p.font='58px Serif,serif';p.fillText('✦   2 0 2 7   ✦',512,245);
  p.font='46px Hand,sans-serif';p.fillStyle='#11213b';p.textAlign='left';
  p.fillText('ถึง  '+to,88,315,845);
  let lines=[],line='';
  const chars=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('th').segment(message)].map(o=>o.segment):Array.from(message);
  for(const ch of chars){
    if(ch==='\n'||p.measureText(line+ch).width>840){lines.push(line);line=''}
    if(ch!=='\n')line+=ch;
  }
  lines.push(line);
  for(let i=0;i<7;i++){
    const text=(lines[i]||'')+(i===6&&lines.length>7?'…':'');
    widths.push(p.measureText(text).width/1024);
    p.fillText(text,92,383+82*i,840);
    p.fillStyle='#c9b58f';p.fillRect(92,398+82*i,840,1.5);p.fillStyle='#12203b';
  }
  p.textAlign='right';p.fillText('จาก  '+from,913,1010,768);
  return Math.min(lines.length,7);
}
