#pragma once
static int rows=3;
static float widths[7]={.81,.81,.81,.81,.81,.81,.81};
API void lineWidth(int i,float value){if(i>=0&&i<7)widths[i]=min(.82f,max(.01f,value));}
API void setRows(int n){rows=n;}
V shadeWall(float u,float v,V col){
 if(u<0){
  float k=.54f+.32f*noise(u*205,v*7)+.14f*noise(u*38,v*181);
  k*=1-.33f*S(.492,.5,abs(fract(u*9)-.5f));
  return col*k;
 }
 float a=floor(u),b=floor(v);
 float r=rnd(U(a)*493+U(b)*457);
 float lit=rnd(U(a*.26f)*47+U(b)*271);
 float pane=S(.05,.14,fract(u))*S(.91,.86,fract(u))*S(.22,.32,fract(v))*S(.88,.75,fract(v));
 V light=r>.33?V{245,152,85}:V{148,192,227};
 return col+light*(pane*sat((lit+.34f*r-.68f)*2)*(.12f+.76f*r));
}
void quad(V a,V b,V c,V d,V color,float u,float v,float offset=0){
 Point p[4]={project(a),project(b),project(c),project(d)};
 for(int j=0;j<4;j++){
  p[j].col=color;p[j].u=offset+(j==1||j==2?u:0);p[j].v=j<2?0:v;
 }
 triangle<Building>(p[0],p[1],p[2]);triangle<Building>(p[2],p[3],p[0]);
}
void skyline(){
 for(int j=4;j>=1;j--){
  for(int i=-26;i<27;i++){
   U h=(i+39)*2441+j*283;
   float w=4+rnd(h)*8,z=-j*24-rnd(h+1)*22;
   float x=i*9.8f+4*rnd(h+2);
   float y=-9+j*1.95f+sq(rnd(h+3))*13;
   if(abs(x)<12)y-=4;
   V a={x-w*.5f,y,z},b=a+X*w;
   V haze={8.f+9*j,13.f+10*j,23.f+12*j};
   if(project(a).iz<0)continue;
   quad(a,b,b-Y*80,a-Y*80,haze*.72f,w*2.3f,64,h%917);
   V edge=x>0?a:b;
   quad(edge,edge-Z*8,edge-Z*8-Y*80,edge-Y*80,haze*.5f,18,64,h%527);
   if(rnd(h+4)>.53f){
    V e=a+X*(.32f*w);
    quad(e,e+X*(w*.43f),e+X*(w*.43f)+Y*1.37,e+Y*1.37,haze*.81f,6,2,h%29);
    Point p=project(e+Y*1.43);
    glow(p.x,p.y,4,4,V{236,50,14}*(.55f+.45f*sin(t*3+i)));
   }
  }
 }
}
static V seam;
void actorMesh(ID id,V origin,Mat rot,V scale,V color){
 V key=mode==3?unit({-.75,.31,-.71}):unit({-.54,.68,-.83});
 V back=unit({.75,.72,-.66});
 bool inkTool=id==Pen||id==Nib||id==Gold;
 for(U i=0;i<obj[id].nv;i++){
  Vertex v=obj[id].data[i];
  V p=origin+rot*(v.pos*scale);
  if(id==Grip||id==Palm){
    // Tuck the wrist inside the sleeve opening, preserving the knuckles.
    V off=p-origin;
    float d=dot(off,seam),blend=S(-.038f,-.005f,d);
    V lateral=off-seam*d;
    float fit=min(1,.022f/max(.001f,len(lateral)));
    p=origin+seam*min(.014f,d)+lateral*lerp(1,fit,blend);
  }
  V n=unit(rot*V{v.n.x/scale.x,v.n.y/scale.y,v.n.z/scale.z});
  V view=unit(eye-p);
  float lit=max(0,dot(n,key)),edge=sq(1-sat(abs(dot(view,n)))),blue=sat(dot(n,back));
  float highlight=sat(dot(n,unit(view+key)));
  float shine=sq(sq(sq(highlight)));
  Point q=project(p);
  bool close=mode==1;
  float fill=close?.34:.115;
  V c=color*(V{.7,.84,1.1}*fill+V{1.12,.83,.59}*lit+V{.31,.56,.91}*(blue*.84f));
  c=c+(V{52,102,171}*blue+V{238,139,73}*lit)*(edge*.83f);
  if(id==Hair)c=c+V{109,117,145}*(shine*.33f);
  if(inkTool)c=c+V{244,204,140}*(sq(sq(shine))*1.33f)+V{110,165,219}*sq(sq(sq(sq(blue))));
  else c=c+V{255,178,119}*(shine*.098f);
  q.col=c+V{3,5,9};points[i]=q;
 }
 raster<Solid>(id);
}
const V skin={191,112,73},coat={34,44,60},jacket={104,48,32};
void arm(V shoulder,V elbow,V wrist,V col){
 V e=elbow-wrist,b=shoulder-elbow;
 actorMesh(Sleeve,wrist-unit(e)*.010,alignY(e),{.586f,.04f,.586f},col*.54f);
 actorMesh(Sleeve,elbow,alignY(b),{1,len(b),1},col);
 actorMesh(Sleeve,wrist,alignY(e),{.75f,len(e),.75f},col);
}
void torso(V center,float yaw,float nod,bool second){
 V col=second?jacket:coat;
 Mat body=ry(yaw*.22f),head=ry(pi+yaw)*rx(nod);
 V neck=center+V{0,.594f,-.012f};
 actorMesh(Trench,center,body,white,col);
 actorMesh(Portrait,neck,head,white,skin);
 actorMesh(Hair,neck,head,white,{21,16,16});
 actorMesh(Hood,center,body,white,col*.78f);
}
void rooftop(){
 float pull=S(4.56,7.94,t),look=S(4.53,6.48,t),turn=S(3.48,4.29,t)*(1-S(4.55,5.71,t));
 bool pov=t<3.18f;
 V base={0,.336,-.40};
 if(pov){
  mode=1;
  for(int i=0;i<W*H;i++)pixels[i]=0xff16100b;
  for(int i=0;i<250;i++){
   float x=rnd(i+678)*W,y=rnd(i+76)*H;
   if(y>H*.3f)continue;
   float r=H*(.007f+.033f*rnd(i+332));
   glow(x,y,r,r,mix({255,140,53},{67,125,193},rnd(i+777))*rnd(i+174));
  }
  float halfHeight=max(.418,.153f/aspect/.38f);
  camera({.032f-.014f*t,.723f-.011f*t,-.254f-.009f*t},base+X*.014,halfHeight);
 }else{
  mode=3;
  float horizon=H*(.46f+pull*.33f);
  for(int y=0;y<H;y++){
   float f=sat(y/horizon);
   V c=V{24,54,99}*f+V{130,65,29}*sq(sq(f));
   for(int x=0;x<W;x++)add(y*W+x,c*(.7f+.52f*noise(x*.006f,y*.06f)));
  }
  axis=Y;spin=t;dt=-2;hot=merge=fracture=0;skyfade=.98;
  lightDir=unit({-.63,-.87,.035});
  camera({0,0,18},{0,0,0},1.f/18);
  float r=max(1.41f,1.16f*aspect);
  planet({.33f,r+1.25f-pull*.94f-.053f*(t-3.2f),0},r,1,ry(-.29+t*.031f)*rz(.26f));
  __builtin_memset(depth,0,W*H*4);
  float retreat=max(1,1.01f/aspect);
  V pos=mix({.225f,.684f,1.25f*retreat},{-.52f,.55f,2.1f*retreat},pull);
  V target=mix({-.338f,.60f,0},{-.354f,.57f+.37f*retreat,0},pull);
  camera(pos,target,.365f+.025f*pull);
  skyline();
  flare(px-.24f*W,horizon,H*.38f,.59f);
  for(int i=-9;i<=9;i++){
   float x=i*.96f;
   quad({x,-1,-.719},{x+.025f,-1,-.719},{x+.025f,.45,-.719},{x,.45,-.719},{21,28,37},1,1,-2);
  }
  quad({-12,.44,-.72},{12,.44,-.72},{12,.467,-.72},{-12,.467,-.72},{39,48,59},1,1,-2);
 }
 quad({-2.7,.335,-.72},{2.7,.335,-.72},{2.7,.335,-.155},{-2.7,.335,-.155},{111,73,54},5.4,.54,-6);
 quad({-2.7,.335,-.155},{2.7,.335,-.155},{2.7,.234,-.155},{-2.7,.234,-.155},{46,36,35},5.4,.2,-6);
 float writing=rows*S(.06f,3.22f,t);
 float f=fract(writing);
 float lift=S(.85f,1,f);
 float advance=widths[int(min(6,floor(writing)))]*sat(f/.82f);
 inkX=.09f+advance*(1-lift);
 inkY=(381+82*(floor(writing)+lift))/1198.f;
 progress=t>3.17f?10:floor(writing)+.09f+advance+.008f;
 V tip=base+V{.245f*(inkX-.5f),.001f+.016f*lift*(1-lift)*4+.119f*look,.28665f*(inkY-.5f)+.0028f*sin(t*86)+.083f*look};
 V wrist=tip+V{.147,.051,.104},left={-.14f,.356f,-.288f};
 page(base,rx(-pi*.5f),.245,0);
 arm({.197,.453,0},{.30,.22,-.112},wrist,coat);
 arm({-.197,.453,0},{-.306,.22,-.112},left,coat);
 seam=unit(V{-.306,.22,-.112}-left);
 actorMesh(Palm,left,ry(.025)*rx(-.096),white,skin);
 seam=unit(V{.30,.22,-.112}-wrist);
 actorMesh(Grip,wrist,{},white,skin);
 Mat rot=alignY({.67f+.048f*sin(t*21),.81f,.54f+.032f*cos(t*16)});
 actorMesh(Pen,tip,rot,white*.245,{18,20,27});
 actorMesh(Gold,tip,rot,white*.245,{219,145,62});
 actorMesh(Nib,tip,rot,white*.245,{249,183,88});
 if(pov)return;
 torso({},turn*1.32f-.08f*look,.39f-.33f*turn-.94f*look,false);
 V other={-.684f,-.053f,.064f};
 torso(other,-.85f*(1-look),-.08f-.53f*look,true);
 float tap=S(3.17,3.57,t)-S(4.01,4.44,t);
 V hand=mix({-.401,.688,.22},{-.229,.533,.092},tap);
 hand=mix(hand,{-.367,.861,-.234},look);
 arm(other+V{.194,.467,0},mix({-.33,.391,.29},{-.42,.607,-.07},look),hand,jacket);
 seam=unit(mix({-.33,.391,.29},{-.42,.607,-.07},look)-hand);
 actorMesh(Palm,hand,ry(-.24)*rx(.93*look-.088*tap),white,skin);
 arm(other+V{-.19,.46,0},other+V{-.27,.194,0},other+V{-.258,-.06,-.11},jacket);
}

