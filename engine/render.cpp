#include "core.h"
#include "impact.h"
#include "actors.h"
API void init(){initSky();physics();cooling();}
void sky(){
 for(int i=0;i<W*H;i++)pixels[i]=0xff100703;
 __builtin_memset(depth,0,W*H*4);
 for(int i=0;i<2600;i++){
  float x=rnd(i+15)*W,y=rnd(i*3+958)*H;
  float b=sq(sq(rnd(i+3134)))*.88f;
  V color=mix({155,190,232},{255,214,154},rnd(i*7));
  if(i<80){
   float k=quiet?.72f:.77f+.23f*sin(i+t*1.62f);
   float size=max(1.6f,H*.004f)*k;
   glow(x,y,size*3,size*3,color*(b*.26f));
   glow(x,y,size,size,color*(b*1.62f));
  }
  add(int(y)*W+int(x),color*b);
 }
}
void letters(){
 if(t<14.24f)return;
 progress=10;
 float h=H*.5f*15/focus;
 float v=S(14.24,17.2,t);
 for(int i=0;i<24;i++){
  float a=pi*2*rnd(i+22)+(t-14.24f)*(.36f+rnd(i+81)*.51f);
  float r=1.28f+v*(.11f+.82f*rnd(i+13));
  V p=rz(.22f)*rx(.34f+.62f*rnd(i+23))*V{r*cos(a),.56f*(rnd(i+149)-.5f),r*sin(a)};
  float size=v*(.056f+.17f*rnd(19+i));
  page(p,ry(i+a*1.6f)*rz(a+i*2)*rx(t*2.2f+i),size,.98f);
 }
 if(t<15.07)return;
 float u=S(15.07,20.87,t),w=S(16.26,20.89,t);
 float a=pi*2.04f*(1-u);
 float z=1.53f+9.1f*w;
 V p={sin(a)*min(1.32,aspect)*(.88f-.5f*u),-.72f*sin(u*pi)+.31f*sin(a),z};
 float width=h*min(1.15,aspect*1.54f)*(15-z)/15;
 float size=lerp(.045f,width,u*u);
 Mat orient=rz(.69f*sin(1.6f*a)-.031f)*ry(1.93f*a)*rx(.56f*sin(a));
 page(p,orient,size,.98f-.90f*w);
}
API void render(int w,int h,float time,int scene,int reduced){
 if(w<=0||h<=0||w*h>MAX)return;
 W=w;H=h;px=.5f*W;py=.5f*H;aspect=float(W)/H;
 t=time;quiet=reduced;
 sky();
 if(!scene)space(true);
 else if(t<8.35)rooftop();
 else{space(false);letters();}
 for(int y=0;y<H;y++){
  float v=sq((y-py)/py);
  for(int x=0;x<W;x++){
   int k=y*W+x;
   float a=sq((x-px)/px)+v;
   float g=(float(grain[(k+y*193)&262143])*.00001526f-.5f)*5;
   pixels[k]=rgb(vec(pixels[k])*(1-.105f*sq(a))+white*g);
  }
 }
}
