#pragma once
using U=unsigned;using B=unsigned char;
#define API extern "C" __attribute__((visibility("default")))
extern "C" float sinf(float),cosf(float),expf(float),powf(float,float);
#define sin sinf
#define cos cosf
#define sqrt __builtin_sqrtf
#define abs __builtin_fabsf
#define floor __builtin_floorf
constexpr float pi=3.14159265f;
float min(float a,float b){return a<b?a:b;}
float max(float a,float b){return a>b?a:b;}
float sat(float a){return min(1,max(0,a));}
float lerp(float a,float b,float f){return a+f*(b-a);}
float sq(float x){return x*x;}
float fract(float x){return x-floor(x);}
float S(float a,float b,float t){float q=sat((t-a)/(b-a));return q*q*(3-2*q);}
U hash(U n){n^=n>>16;n*=0x7feb352d;n^=n>>15;n*=0x846ca68b;return n^(n>>16);}
float rnd(U i){return float(hash(i)&65535)/65536.f;}
struct V{
 float x,y,z;
 V operator+(V v)const{return {x+v.x,y+v.y,z+v.z};}
 V operator-(V v)const{return {x-v.x,y-v.y,z-v.z};}
 V operator*(float s)const{return {x*s,y*s,z*s};}
 V operator*(V v)const{return {x*v.x,y*v.y,z*v.z};}
 V operator/(float s)const{return *this*(1/s);}
};
V mix(V a,V b,float f){return a+(b-a)*f;}
V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float len(V v){return sqrt(dot(v,v));}
V unit(V v){return v*(1.f/sqrt(1.e-18f+dot(v,v)));}
const V X={1,0,0},Y={0,1,0},Z={0,0,1},white={1,1,1};
struct Mat{
 V i=X,j=Y,k=Z;
 V operator*(V v) const{return i*v.x+j*v.y+k*v.z;}
 Mat operator*(Mat m) const{return {*this*m.i,*this*m.j,*this*m.k};}
};
Mat rx(float x){return {X,{0,cos(x),sin(x)},{0,-sin(x),cos(x)}};}
Mat ry(float x){return {{cos(x),0,-sin(x)},Y,{sin(x),0,cos(x)}};}
Mat rz(float x){return {{cos(x),sin(x),0},{-sin(x),cos(x),0},Z};}
Mat alignY(V v,V right=X){V j=unit(v),k=unit(cross(right,j));return {cross(j,k),j,k};}
struct Vertex{V pos,n;float u,v;};
struct Object{U nv,ni;Vertex *data;U *index;};
struct Point{float x,y,iz;V col;float u,v;};
enum ID{Earth,Page,Pen,Gold,Nib,Grip,Palm,Portrait,Hair,Trench,Hood,Sleeve};
static Object obj[16];
constexpr int MAX=1800000;
static U pixels[MAX],surface[2048*1024],lights[2048*1024],clouds[1024*512],ink[1024*1198],grain[512*512];
static float depth[MAX];
static Point points[20000];
static Vertex model[70000];
static U triangles[360000],vp=0,ip=0;
static int W,H;
static float t,aspect,px,py,focus;
static V eye,front,right,up;
static float progress=10,flex,inkX,inkY,daylight;
static int mode;
static bool quiet=false;
API U* buffer(int slot){
 switch(slot){case 0:return pixels;case 1:return surface;case 2:return lights;case 3:return clouds;case 4:return ink;default:return nullptr;}
}
API Vertex* reserve(int id,U nv,U ni){
 if(id>=16||vp+nv>70000||ip+ni>360000||nv>20000)return nullptr;
 obj[id]={nv,ni,model+vp,triangles+ip};vp+=nv;ip+=ni;
 return obj[id].data;
}
API U* indices(int id){return obj[id].index;}
void camera(V pos,V target,float halfHeight){
 eye=pos;front=unit(target-pos);right=unit(cross(front,Y));up=cross(right,front);
 focus=H*.5f/halfHeight;
}
Point project(V pos){
 V d=pos-eye;float iz=1/dot(d,front);
 return {px+focus*iz*dot(right,d),py-focus*iz*dot(up,d),iz};
}
inline U byte(float x){return U(max(0,min(255,x)));}
inline U rgb(V c){return 0xff000000u|(byte(c.z)<<16)|(byte(c.y)<<8)|byte(c.x);}
inline V vec(U n){return {float(n&255),float((n>>8)&255),float((n>>16)&255)};}
inline void add(int i,V c){pixels[i]=rgb(vec(pixels[i])+c);}
void glow(float x,float y,float rw,float rh,V color){
 if(rw<.3f||rh<.3f)return;
 int ax=max(0,x-rw),bx=min(W,x+rw+1),ay=max(0,y-rh),by=min(H,y+rh+1);
 float ix=1/rw,iy=1/rh;
 for(int j=ay;j<by;j++){
  float h=1-sq((j-y)*iy);
  for(int i=ax;i<bx;i++){
   float f=max(0,h-sq((i-x)*ix));add(j*W+i,color*(f*f*f));
  }
 }
}
void flare(float x,float y,float scale,float power){
 float a=scale;
 glow(x,y,a*1.8f,a*1.55f,V{55,21,6}*power);
 glow(x,y,a*.63f,a*.6f,V{162,65,21}*power);
 glow(x,y,a*.24f,a*.24f,V{290,183,88}*power);
 glow(x,y,a*.106f,a*.106f,V{400,340,264}*power);
 glow(x,y,a*2.9f,max(1,a*.025f),V{137,79,37}*power);
 glow(x,y,a*1.6f,max(1,a*.006f),V{186,140,80}*power);
}
float noise(float x,float y){
 int a=int(floor(x)),b=int(floor(y));
 float u=x-a,v=y-b;u*=u*(3-2*u);v*=v*(3-2*v);
 auto n=[](int x,int y){return grain[(x&511)+512*(y&511)]*(1.f/65535);};
 return lerp(lerp(n(a,b),n(a+1,b),u),lerp(n(a,b+1),n(a+1,b+1),u),v);
}
float turbulence(float x,float y){
 float h=0,f=.53;
 for(int k=0;k<5;k++){
  h+=f*noise(x,y);float tmp=x*1.7f-y*1.16f;y=y*1.7f+x*1.16f;x=tmp;f*=.49;
 }
 return h;
}
void initSky(){
 for(U i=0;i<512*512;i++)grain[i]=hash(i)&65535;
}
enum Shading {Solid,Globe,Letter,Building,Stone};
V shadeEarth(float u,float v,V n,int s);
V shadeWall(float u,float v,V col);
static U tiny[128*149];
static float paperWidth;
API void bakeInk(){
 for(int y=0;y<149;y++)for(int x=0;x<128;x++){
   V sum={};
   for(int j=0;j<8;j++)for(int i=0;i<8;i++)sum=sum+vec(ink[(y*8+j)*1024+x*8+i]);
   tiny[y*128+x]=rgb(sum*(1.f/64));
 }
}
V shadePaper(float u,float v,V color){
 int x=min(1023,max(0,u*1024)),y=min(1197,max(0,v*1198));
 V tex=vec(ink[y*1024+x]);
 if(mode==2){
  V soft=vec(tiny[int(min(148,y>>3))*128+(x>>3)]);
  tex=mix(soft,tex,S(56,258,paperWidth));
  color=color*mix({1,.83,.71},white,S(32,185,paperWidth));
 }
 int row=(y-324)/82;
 if(progress<7&&y>=324&&row<7&&row+u>progress)tex={255,241,211};
 float shade=1;
 if(mode==1){
  float a=u-inkX,b=v-inkY;
  shade-=.42f*sat(1-(sq(a-.26f)*5+sq(b-.11f)*13))+.37f*sat(1-31*(a*a+b*b));
  shade-=.13f*sat(1-(sq(u+.08f)*30+sq(v-.56f)*18));
 }
 return tex*color*shade;
}
// Perspective-correct triangle rasterizer. Positive reciprocal depth is nearest.
template<Shading shader>
void triangle(const Point& a,const Point& b,const Point& c,int side=0){
 if(a.iz<=0||b.iz<=0||c.iz<=0)return;
 int x0=max(0,min(a.x,min(b.x,c.x))),x1=min(W-1,max(a.x,max(b.x,c.x)));
 int y0=max(0,min(a.y,min(b.y,c.y))),y1=min(H-1,max(a.y,max(b.y,c.y)));
 if(x1<x0||y1<y0)return;
 float bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
 float det=bx*cy-by*cx;if(abs(det)<.0001f)return;
 if(shader==Globe&&det>0)return;
 float r=1/det;
 float du=cy*r,dv=-by*r;
 for(int y=y0;y<=y1;y++){
  float u=((x0-a.x)*cy-(y-a.y)*cx)*r,v=((y-a.y)*bx-(x0-a.x)*by)*r;
  for(int x=x0;x<=x1;++x,u+=du,v+=dv){
   float w=1-u-v;
   if(u<-.00002f||v<-.00002f||w<-.00002f)continue;
   int i=y*W+x;float k1=w*a.iz,k2=u*b.iz,k3=v*c.iz;
   float z=k1+k2+k3;if(z<=depth[i])continue;
   depth[i]=z;float f=1/z;
   V col=(a.col*k1+b.col*k2+c.col*k3)*f;
   if(shader!=Solid){
    float U=(a.u*k1+b.u*k2+c.u*k3)*f,Vv=(a.v*k1+b.v*k2+c.v*k3)*f;
    if(shader==Globe)col=shadeEarth(U,Vv,col,side);
    if(shader==Letter)col=shadePaper(U,Vv,col);
    if(shader==Building)col=shadeWall(U,Vv,col);
   }
   pixels[i]=rgb(col);
  }
 }
}
template<Shading kind> void raster(ID id,int side=0){
 Object mesh=obj[id];auto p=mesh.index;
 for(U i=0;i<mesh.ni;i+=3)triangle<kind>(points[p[i]],points[p[i+1]],points[p[i+2]],side);
}
void page(V origin,Mat rot,float scale,float bend){
 paperWidth=project(origin).iz*focus*scale;
 for(U i=0;i<obj[Page].nv;i++){
  Vertex vert=obj[Page].data[i];
  V p=vert.pos;
  float k=5.6f*p.y+t*5+2*p.x;
  p.z+=bend*(.075f*sin(k)+.046f*sin(p.x*5.9f+t*3.6f)+.14f*p.y*p.y);
  Point q=project(origin+rot*(p*scale));
  float bright=.97f+bend*(.18f*cos(k)+.105f*sin(p.x*6+t*3));
  q.col=(mode==1?V{1.01,.94,.79}:V{1,.99,.95})*bright;
  q.u=vert.u;q.v=vert.v;points[i]=q;
 }
 raster<Letter>(Page);
}
