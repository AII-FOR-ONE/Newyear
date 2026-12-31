#pragma once
// Time in sqrt(R^3/GM). Equal masses start at the contact boundary and
// integrate backwards to avoid triggering the flash before the surfaces meet.
constexpr float impact=12.12f, hitSpeed=1.22f, step=.003f;
static float orbit[1601];
struct Rock {V p,v;float mass;};
constexpr int count=850,frames=225;
static V debris[frames][count];
void physics(){
 float d=2,vel=hitSpeed;orbit[0]=d;
 for(int i=1;i<=1600;i++){
  vel-=step/(d*d);
  d+=step*vel;
  vel-=step/(d*d);
  orbit[i]=d;
 }
 // Opposing ejecta pairs remove no net momentum. Enclosed mass is
 // softened within the merged body. Integrate once for seekable playback.
 auto acc=[](V p){float r=max(1.18f,len(p));return p*(-2/(r*r*r));};
 for(int i=0;i<count;i+=2){
  float a=rnd(439+i)*pi*2,y=(rnd(8813+i)-.5f)*(.22f+.92f*sq(rnd(i+47)));
  V dir=unit({cos(a),y,sin(a)});
  V p=dir*(.41f+.19f*rnd(i+3)),v=dir*(1.38f+1.55f*rnd(i+45));
  for(int k=0;k<frames;k++){
   debris[k][i]=p;debris[k][i+1]=p*-1;
   v=v+acc(p)*.01f;p=p+v*.02f;v=v+acc(p)*.01f;
  }
 }
}
static B basalt[2048*1024];
// Cache the turbulence field in material coordinates, so the crust co-rotates.
void cooling(){
 for(int y=0;y<1024;y++)for(int x=0;x<2048;x++){
  float dx=16*noise(x*.048f,y*.048f)+4*noise(x*.19f,y*.19f);
  float dy=15*noise(x*.061f+27,y*.061f)+4*noise(x*.21f,y*.21f);
  float a=turbulence((x+dx)*.036f,(y+dy)*.056f);
  basalt[2048*y+x]=byte(255*(a*.89f+.11f*rnd(y*2048+x)));
 }
}
float separation(float seconds){
 float p=min(1599,max(0,-seconds*.685f/step));
 int i=int(p);return lerp(orbit[i],orbit[i+1],p-i);
}
static float dt,hot,merge,spin,skyfade,fracture;
static V lightDir,axis;
V shadeEarth(float u,float v,V normal,int side){
 V n=unit(normal);
 float facing=max(0,n.z);
 float rim=sq(1-facing);
 float l=dot(n,lightDir);
 float daylight=S(-.25,.68,l);
 float terminator=S(-.39,.31,l);
 float towards=dot(n,axis)*-side;
 U x=U((u+2)*2048)&2047,y=U(min(1023,max(0,v*1024)));
 U pos=y*2048+x;
 V map=vec(surface[pos]),night=vec(lights[pos]);
 U cloudrow=y/2*1024;int xc=int(x*.5f+spin);
 float cloud=(clouds[cloudrow+(xc&1023)]&255)*.003922f;
 if(mode==0||mode==3){
  float tx=u*1024+spin,ty=v*512;
  int x0=(int(floor(tx))+1024)&1023,x1=(x0+1)&1023;
  int y0=min(511,max(0,floor(ty)))*1024,y1=int(min(y0+1024,511*1024));
  float a=lerp(clouds[y0+x0]&255,clouds[y0+x1]&255,fract(tx));
  float b=lerp(clouds[y1+x0]&255,clouds[y1+x1]&255,fract(tx));
  cloud=lerp(a,b,fract(ty))*(1.f/255);
 }
 float shadow=(clouds[cloudrow+((xc+3)&1023)]&255)*.003922f;
 V land=map*V{.66,.77,.92}*(1-shadow*.56f);
 V albedo=mix(land,V{235,241,250},cloud*.98f);
 V c=albedo*(.054f+.96f*daylight)+V{1.5,5,12};
 float cities=max(0,night.x-17)*(1-.98f*terminator)*(1-.76f*cloud);
 c=c+V{2.74,1.42,.48}*cities;
 float shine=sq(sq(sq(sat(dot(n,V{-.33f,.23f,.91f})))));
 c=c+V{54,88,127}*(shine*sat((map.z-map.x)*.021f)*(1-cloud));
 c=c+V{9,54,128}*(rim*(.4f+daylight))+V{92,182,250}*(rim*rim*(.34f+daylight));
 float gold=sq(sat(towards))*(.16f+.84f*hot);
 c=c+V{255,103,25}*(gold*(.22f+1.8f*rim+cloud*.32f));
 if(mode==2&&dt>0){
   float ang=1-towards;
   float front=dt*1.26f-.05f;
   float mask=S(front+.17f,front-.17f,ang);
   if(merge>.01f)mask=max(mask,merge);
   if(mask>0){
    float a=basalt[pos]*(1.f/255);
    float b=basalt[(pos+135352)&2097151]*(1.f/255);
    float crack=abs(b+.64f*a-.837f);
    float rock=1-S(.001f,.071f,crack);
    float melt=mask*(.016f+rock*.68f+1.9f*a*a)*(.51f+.55f*fracture);
    float crest=sq(sat(1-abs(ang-front)*3.4f))*fracture;
    V lava=V{152,31,8}*melt+V{204,95,21}*(melt*melt)+V{255,181,87}*(crest*(.6f+a));
    c=c*(1-mask*.84f)+lava*(.39f+.61f*facing)*(1-S(1.44f,6.3f,dt)*.93f*S(.6f,-.85f,n.y-.64f*n.x))+V{236,57,5}*(rim*mask*.5f);
   }
 }
 return c*skyfade;
}
void planet(V center,float radius,int side,Mat rot,float compression=1){
 // Volume-preserving axial strain while the hot mantle redistributes.
 float axial=radius*compression,transverse=radius/sqrt(compression);
 int n=obj[Earth].nv;
 for(int i=0;i<n;i++){
   Vertex q=obj[Earth].data[i];
   V v=rot*q.pos;
   float height=dot(v,axis);
   V hor=v-axis*height;
   V pos=hor*transverse+axis*(height*axial);
   if(mode==2&&dt>0){
    float wave=sin(height*14+dt*10+side*1.2f)*.012f+sin(v.x*28+v.y*11+dt*3)*.007f;
    pos=pos*(1+fracture*wave);
   }
   Point a=project(center+pos);
   a.col=hor/transverse+axis*(height/axial);
   a.col=a.col*radius;
   a.u=q.u;a.v=q.v;points[i]=a;
 }
 raster<Globe>(Earth,side);
 // Single scattering outside the limb using projected ellipsoidal coordinates
 Point c=project(center);
 float k=focus*c.iz;
 float r=transverse*k,ry=axial*k;
 float mx=max(r,ry)*1.11f;
 int y0=max(0,c.y-mx),y1=min(H,c.y+mx);
 for(int y=y0;y<y1;y++){
  float dy=c.y-y;
  for(int x=max(0,c.x-mx),end=min(W,c.x+mx);x<end;x++){
    int i=y*W+x;if(depth[i]>0)continue;
    float dx=x-c.x;
    float D=sq((dx*axis.x+dy*axis.y)/ry)+sq((dx*axis.y-dy*axis.x)/r);
    if(D>1.19f||D<.95f)continue;
    float h=max(0,D-1);
    float intensity=1/sq(1+h*47);
    float w=sat((dx*lightDir.x+dy*lightDir.y)/r+.55f);
    V color=mix({46,135,254},{252,87,22},max(merge,hot*.84f));
    add(i,color*(intensity*(.29f+w)*skyfade));
  }
 }
}
void dustbelt(){
 if(dt<=0)return;
 float frame=min(223,dt*22);int f=int(frame);
 float heat=S(5,.35,dt);
 for(int i=0;i<count;i++){
   V v=mix(debris[f][i],debris[f+1][i],frame-f);
   Point p=project(v);
   if(p.iz<=0||p.x<1||p.x>=W-1||p.y<1||p.y>=H-1)continue;
   int k=int(p.y)*W+int(p.x);
   if(depth[k]>p.iz)continue;
   float m=rnd(i+672);
   float r=min(8,max(.63f,p.iz*focus*(.002f+.010f*sq(sq(m)))));
   V light=V{255,112,27}*(.26f+heat)+V{95,113,121}*sq(m)*heat;
   if(heat>.05f)glow(p.x,p.y,r*4.4,r*3.4,light*.36f);
   if(r<1.32f){add(k,light);continue;}
   float a=t*(.2f+2*m)+i*4.41f;
   Point q[5];
   for(int j=0;j<5;j++){
    float z=j*1.25664f+a;
    q[j]={p.x+cos(z)*r,p.y+sin(z)*r*(.58f+.35f*m),p.iz,light*(.16f+.89f*max(0,sin(z)))};
   }
   for(int j=1;j<4;j++)triangle<Solid>(q[0],q[j],q[j+1]);
 }
}
void plume(){
 if(dt<-.79f||dt>4.9f)return;
 float fade=S(4.9f,1.05f,dt),spread=sqrt(max(0,dt));
 float rw=H*(.055f+.83f*spread),rh=H*(.008f+.238f*spread);
 if(dt>0){
   // Vortices and irregular expanding shock front in the equatorial plume.
   int y0=max(0,py-rh),y1=min(H,py+rh);
   int stride=W>760?3:2;
   for(int y=y0;y<y1;y+=stride){
     float v=(y-py)/rh;
     for(int x=max(0,px-rw);x<min(W,px+rw);x+=stride){
       float u=(x-px)/rw,d=u*u+v*v;
       if(d>1)continue;
       float a=turbulence(u*9+dt*.38f,v*3.8f+.65f*noise(u*13,v*6));
       float p=sat((a-.22f)*2.3f-d*.77f);
       float core=sat(1-abs(v)*4-d);
       V col=(V{240,72,9}*p+V{180,164,73}*(p*p)+V{220,194,128}*core)*(fade*(1-d)*1.32f);
       for(int j=y;j<min(H,y+stride);j++)for(int k=x;k<min(W,x+stride);k++)add(j*W+k,col);
     }
   }
 }
 if(!quiet)flare(px,py,H*(.1f+.51f*S(-.61f,.05f,dt)),S(-.19f,.08f,dt)*S(1.98f,.16f,dt));
}
void space(bool intro){
 mode=intro?0:2;
 dt=intro?-7:t-impact;
 hot=S(-1.05f,.1f,dt)*S(2.4f,.46f,dt);
 merge=S(.31,1.43,dt);fracture=S(0,.64,dt)*S(6,1.6,dt);
 axis=Y;spin=t*1.67f;skyfade=1;
 float tilt=intro?.095f:.024f*S(0,-4,dt);
 axis={-sin(tilt),cos(tilt),0};
 float view=1;
 if(!intro){
   float before=1.93f-.93f*sat((dt+3.77f)/3.77f);
   float after=max(1.88f,1.78f/aspect);
   view=lerp(before,after,S(-.32,3.72,dt));
 }
 float distance=15;
 camera({0,0,distance},{0,0,0},view/distance);
 float r=intro?max(1.26f,aspect*1.17f):1;
 float d=intro?r+.24f:separation(dt)*.5f;
 float compression=1-.113f*sin(3.25f*max(0,dt))*S(3.7f,0,dt);
 if(dt>0){
   // Two compressed lobes evolve towards one oblate, oscillating remnant.
   d=max(0,1-.418f*dt-.095f*dt*dt);
   float e=d/compression;
   // Constant-volume union for two equal overlapping spheres.
   float lo=1,hi=1.27f;
   for(int n=0;n<9;n++){
    float a=(lo+hi)*.5f;
    if(2*a*a*a+3*e*a*a-e*e*e>4)hi=a;else lo=a;
   }
   r=(lo+hi)*.5f;
 }
 for(int side=-1;side<=1;side+=2){
   if(d<=0&&side<0)continue;
   lightDir=unit({side*.54f,-side*.83f,intro?.14f:.18f});
   float ang=(side<0?2.79f:-.085f)+t*(intro?.006f:.046f);
   V center=axis*(d*side);
   if(intro)center.x-=side*aspect*.27f;
   float orientation=side<0?lerp(-1,1,S(.32f,1.56f,dt)):1;
   if(side<0)ang-=2.875f*S(.32f,1.56f,dt);
   planet(center,r,side,ry(ang)*rx(orientation*.23f)*rz(orientation*.18f),compression);
 }
 if(intro){
   float dx=aspect*.37f;
   flare(px+H*dx,py+H*(.12f+.5f*(r-sqrt(max(0,r*r-sq(dx*2-aspect*.24f))))),H*.22f,.82f);
 }else{plume();dustbelt();}
}
