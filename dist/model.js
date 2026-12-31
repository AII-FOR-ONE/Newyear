// Packed, uncompressed Blender glTF. Interleave position, normal and UV once.
const names=['Earth','Page','Pen','Gold','Nib','Grip','Palm','Portrait','Hair','Trench','Hood','Sleeve'];
function geometry(file,api){
  const view=new DataView(file),size=view.getUint32(12,true);
  const gltf=JSON.parse(new TextDecoder().decode(new Uint8Array(file,20,size)));
  const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array};
  function values(id,width){
    const a=gltf.accessors[id],b=gltf.bufferViews[a.bufferView];
    return new types[a.componentType](file,28+size+(b.byteOffset||0)+(a.byteOffset||0),width*a.count);
  }
  const mem=api.memory.buffer;
  for(const [id,name] of names.entries()){
    const node=gltf.nodes.find(n=>n.name===name);
    const prim=gltf.meshes[node.mesh].primitives[0];
    const a=prim.attributes, pos=values(a.POSITION,3),n=values(a.NORMAL,3);
    const uv=a.TEXCOORD_0==null?null:values(a.TEXCOORD_0,2);
    const indices=values(prim.indices,1),count=pos.length/3;
    const addr=api.reserve(id,count,indices.length);
    if(!addr)throw Error('Mesh exceeds budget '+name);
    const dest=new Float32Array(mem,addr,count*8);
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++){dest[8*i+j]=pos[i*3+j];dest[8*i+j+3]=n[i*3+j]}
      if(uv){dest[8*i+6]=uv[i*2];dest[8*i+7]=uv[i*2+1]}
    }
    new Uint32Array(mem,api.indices(id),indices.length).set(indices);
  }
}
export async function renderer(wasm,glb){
  let mem;
  const env={sinf:Math.sin,cosf:Math.cos,memset(dst,val,n){mem.fill(val,dst,dst+n);return dst}};
  const {instance}=await WebAssembly.instantiate(wasm,{env});
  const api=instance.exports;
  mem=new Uint8Array(api.memory.buffer);
  geometry(glb,api);
  api.init();
  return {
    upload(slot,pixels,rows,widths=[]){
      const length=[0,2048*1024,2048*1024,1024*512,1024*1198][slot];
      if(pixels.length!==length*4)throw Error('Map size mismatch');
      mem.set(pixels,api.buffer(slot));
      if(slot===4){api.setRows(rows);widths.forEach((w,i)=>api.lineWidth(i,w));api.bakeInk()}
    },
    frame(w,h,time,play,reduced=false){
      api.render(w,h,time,+play,+reduced);
      return new Uint8ClampedArray(mem.buffer,api.buffer(0),w*h*4);
    }
  };
}
