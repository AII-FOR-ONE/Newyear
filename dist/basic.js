// Use two baked views of the same .glb for devices without WebGL 2.
import {imprint} from './ink.js';
const clamp=x=>Math.max(0,Math.min(x,1));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
function load(src){
  const img=new Image();
  img.src='./assets/'+src+'.webp';
  return img.decode().then(()=>img);
}
export async function createScene(canvas){
  const c=canvas.getContext('2d');
  const worlds=await Promise.all([load('sphere-1'),load('sphere1')]);
  const paper=document.createElement('canvas');
  paper.width=1024;paper.height=1198;
  let rows=1,w,h;
  function flare(radius,fade){
    c.save();c.globalAlpha=fade;
    const g=c.createRadialGradient(0,0,0,0,0,radius);
    for(const [offset,col] of [[0,'#fff'],[.11,'#fff9cb'],[.31,'#ffc776f7'],[.57,'#ff732572'],[.8,'#fe3e051c'],[1,'#fc5a0000']])g.addColorStop(offset,col);
    c.fillStyle=g;c.fillRect(-radius,-radius,radius*2,radius*2);
    c.scale(5,.024);c.fillRect(-radius,-radius,radius*2,radius*2);
    c.restore();
  }
  function macro(t){
    const scale=Math.min(w*1.06,h*1.46)/1024;
    const u=.09+smooth((t-2.57)/1.66)*(rows-.12);
    const row=Math.floor(u),x=(u-row)*1024,y=380+82*row+10*Math.sin(u*84);
    c.scale(scale,scale);c.rotate(-.11);c.translate(-512,-365-u*20);
    c.drawImage(paper,0,0);c.fillStyle='#fff1d3';
    if(row<7){c.fillRect(x,324+82*row,997-x,81);c.fillRect(44,406+82*row,936,Math.max(0,82*(6-row)))}
    c.translate(x,y);c.rotate(.66+.05*Math.sin(90*u));
    c.fillStyle='#ae7840';c.beginPath();c.moveTo(0,0);c.lineTo(15,-75);c.lineTo(-15,-75);c.fill();
    const body=c.createLinearGradient(-18,0,18,0);
    body.addColorStop(0,'#000');body.addColorStop(.35,'#42505e');body.addColorStop(.6,'#171822');body.addColorStop(1,'#000');
    c.shadowColor='#2e170c70';c.shadowBlur=12;c.shadowOffsetX=14;c.shadowOffsetY=10;
    c.fillStyle=body;c.fillRect(-18,-1000,36,930);c.fillStyle='#d19d5e';
    c.fillRect(-18,-78,36,6);c.fillRect(-18,-165,36,10);
  }
  function flight(s){
    const f=clamp((s-14.05)/6.65),turn=1-smooth((f-.46)/.54);
    const dim=Math.min(h*.725,w*.84)*(.003+f**2.4*1.18);
    c.translate(Math.sin(7.8*f)*.195*turn*Math.min(w,h),-Math.sin(f*10.5)*h*.175*turn);
    c.rotate(turn*Math.cos(8*f)*1.1);
    c.scale(dim/1024*(1-.81*turn*Math.sin(f*10)**2),dim/1024);
    for(let y=0;y<1198;y+=16){
      const wave=turn*Math.sin(y/138+s*5)*65;
      c.drawImage(paper,0,y,1024,16,-512+wave,y-599,1024,18);
    }
  }
  return {
    write(data){rows=imprint(paper,data)},
    resize(width,height){
      const ratio=Math.min(1.5,devicePixelRatio,Math.sqrt(1500000/width/height));
      canvas.width=w=Math.round(width*ratio);canvas.height=h=Math.round(height*ratio);
    },
    draw(time,reduced){
      const s=reduced?(time<6?4.04:time<12.3?10.3:time<15?14.1:18.7):time;
      c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2);
      if(s<6){macro(s);c.restore();return}
      const a=w/h;
      const weld=smooth((s-11.93)/1.7),close=smooth((s-7.8)/4.34);
      const pull=smooth((s-7.7)/2.2),grow=smooth((s-13.35)/5.2);
      const angle=a<.94?1.31+.25*close:.32+.11*close;
      const r=h*.5*Math.min(1.2,a*.98)*((a<.94?1.08:.86)+.6*(1-pull))*(1+.3*weld)*(1-grow*.6);
      const d=(r+((a<.94?.36:.57)*(1-close)-.012)*h*.5)*(1-weld);
      for(let i=0;i<2;i++){
        const sign=i*2-1;
        c.save();c.translate(d*Math.cos(angle)*sign,-d*Math.sin(angle)*sign+h*.075*grow);
        c.rotate(.42-angle+.024*(s-10)*sign);
        c.globalAlpha=i===0?1-weld:1;
        c.shadowBlur=24;c.shadowColor='#2a93ffa6';
        c.drawImage(worlds[i],-r,-r,r*2,r*2);c.restore();
      }
      if(s>9.75&&s<15.62&&!reduced){
        flare(h*(.024+.17*smooth((s-10)/2)+.5*Math.sqrt(Math.max(0,s-12))),smooth((s-9.75)/2.2)*(1-smooth((s-12.3)/3.32)));
      }
      if(s>14.05) flight(s);
      c.restore();
    }
  };
}
