import {renderer} from './model.js';
let run;
async function bytes(path){
  const res=await fetch(path);
  if(!res.ok)throw Error(path);
  return res.arrayBuffer();
}
self.onmessage=async({data})=>{
  try{
    if(data.maps){
      const files=await Promise.all([bytes('./renderer.wasm'),bytes('./assets/stage.glb')]);
      run=await renderer(...files);
      data.maps.forEach((pixels,i)=>run.upload(i+1,pixels));
      postMessage({ready:true});
    }else if(data.ink){
      run.upload(4,data.ink,data.rows,data.widths);
    }else{
      const {w,h,time,play,reduced,serial}=data;
      const start=performance.now();
      const image=run.frame(w,h,time,play,reduced).slice();
      postMessage({w,h,time,serial,image,cost:performance.now()-start},[image.buffer]);
    }
  }catch(error){postMessage({failed:error.message})}
};
