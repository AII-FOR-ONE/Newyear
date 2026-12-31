import * as T from './three.js';
import {vs,earthFS,haloFS,burstFS,pageVS,pageFS} from './light.js';
const sat=x=>Math.min(1,Math.max(0,x));
const smooth=x=>sat(x)**2*(3-2*sat(x));
const uniform=value=>({value});
const mesh=(geometry,uniforms,fragmentShader,props={},vertexShader=vs)=>new T.Mesh(geometry,new T.ShaderMaterial({uniforms,fragmentShader,vertexShader,...props}));
const add={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
const imageMap=async name=>{
  const map=await new T.TextureLoader().loadAsync('./assets/'+name+'.webp');
  map.wrapS=T.RepeatWrapping;
  return uniform(map);
};
import {imprint} from './ink.js';
export async function createScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,30);
  cam.position.z=12;
  const [model,surface,lights,clouds]=await Promise.all([
    new T.GLTFLoader().loadAsync('./assets/orbit.glb'),imageMap('earth'),imageMap('lights'),imageMap('clouds')
  ]);
  const shape=name=>model.scene.getObjectByName(name).geometry;
  const unit=new T.PlaneGeometry(1,1);
  const t=uniform(0),axis=uniform(new T.Vector2()),energy=uniform(0),merger=uniform(0),aspect=uniform(1);
  const worlds=[-1,1].map(sign=>{
    const group=new T.Group();
    const planet=mesh(shape('Earth'),{surface,lights,clouds,t,axis,energy,merger,side:uniform(sign)},earthFS);
    const halo=mesh(unit,{energy},haloFS,add);
    halo.scale.setScalar(2.48);halo.position.z=-.03;
    group.add(halo,planet);scene.add(group);
    return {group,planet,sign};
  });
  const flash=mesh(unit,{t,aspect},burstFS,{...add,depthTest:false});
  flash.position.z=3;flash.renderOrder=2;scene.add(flash);
  const card=document.createElement('canvas');card.width=1024;card.height=1198;
  const tattoo=new T.CanvasTexture(card);
  tattoo.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const bend=uniform(0),progress=uniform(0);
  const paper=mesh(shape('Page'),{t,ink:uniform(tattoo),bend,progress},pageFS,{side:T.DoubleSide},pageVS);
  const pen=new T.Group();
  for(const part of ['Pen','Gold','Nib']){
    const black=part==='Pen';
    pen.add(new T.Mesh(shape(part),new T.MeshStandardMaterial({color:black?0x101722:0xf9bc58,metalness:black?.52:.65,roughness:.26})));
  }
  const sun=new T.DirectionalLight(0xffe7bd,4.5);
  sun.position.set(2,3,4);
  scene.add(paper,pen,sun,new T.AmbientLight(0xffead1,1.35));
  let rows=1;
  const tip=new T.Group();
  const size=()=>{
    const a=aspect.value;
    cam.left=-a;cam.right=a;cam.updateProjectionMatrix();flash.scale.set(2*a,2,1);
  };
  // Compile before the hard cut to orbit. Rendering remains paused outside shots.
  size();renderer.compile(scene,cam);
  return {
    resize(w,h){
      aspect.value=w/h;size();
      renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6,Math.sqrt(1900000/w/h)));
      renderer.setSize(w,h,false);
    },
    write(data){rows=imprint(card,data);tattoo.needsUpdate=true},
    draw(seconds,reduced){
      const a=aspect.value,portrait=a<.94;
      let s=seconds;
      if(reduced)s=seconds<6?4.05:seconds<12.3?10.3:seconds<15?14.1:18.7;
      t.value=s;
      const macro=s<6;
      const weld=smooth((s-11.93)/1.7);
      const close=smooth((s-7.8)/4.34);
      const pull=smooth((s-7.7)/2.2);
      const grow=smooth((s-13.35)/5.2);
      energy.value=smooth((s-10.3)/1.85)*(1-weld);
      merger.value=weld;
      const angle=portrait?1.31+.25*close:.32+.11*close;
      axis.value.set(Math.cos(angle),Math.sin(angle));
      const r=Math.min(1.2,a*.98)*((portrait?1.08:.86)+.6*(1-pull))*(1+.3*weld)*(1-grow*.6);
      const gap=(portrait?.36:.57)*(1-close)-.012;
      for(const {group,planet,sign} of worlds){
        group.visible=!macro&&(sign===1||weld<.998);
        const d=(r+gap)*(1-weld)*sign;
        group.position.set(d*axis.value.x,d*axis.value.y-.15*grow,-.02*sign);
        group.scale.setScalar(r);
        planet.rotation.set(.06*sign+.1,.043*s+(sign===1?-.5:2.86),.19*sign);
      }
      flash.visible=s>9.5&&s<15.55&&!reduced;
      paper.visible=macro||s>14.05;
      pen.visible=macro;
      if(macro){
        const k=smooth((s-2.57)/1.66);
        const local=k*(rows-.12)+.093;
        const row=Math.floor(local),u=local-row;
        progress.value=local;
        bend.value=.12;
        const scale=Math.min(2.95,a*2.22);
        paper.scale.setScalar(scale);
        paper.rotation.set(-.5,.1,-.13+.03*k);
        paper.position.set(0,-.23*scale+.17*k,4);

        tip.position.set(u-.5,.585-(381+82*row)/1024+.011*Math.sin(local*118),.012);
        paper.localToWorld(tip.position);
        pen.position.copy(tip.position);pen.rotation.set(.56,.16,-.72+.04*Math.sin(local*102));pen.scale.setScalar(scale*1.7);
      }else if(paper.visible){
        progress.value=9;
        const fly=sat((s-14.05)/6.65);
        const land=smooth((fly-.46)/.54),turn=1-land;
        const end=Math.min(1.45,a*1.68);
        paper.scale.setScalar(end*(.003+fly**2.4*1.18));
        paper.position.set(Math.sin(7.8*fly)*.39*turn*Math.min(1,a),Math.sin(fly*10.5)*.35*turn,3.2+fly*3.4);
        paper.rotation.set(.84*turn*Math.sin(13*fly),turn*(7.9*fly+1.14),turn*Math.cos(8*fly)*1.05-.012);
        bend.value=turn*1.13;
      }
      renderer.render(scene,cam);
    }
  };
}
