// Three stages share the same camera-space light direction and flare time.
export const vs=`
varying vec2 vUv;
varying vec3 n;
void main(){
  vUv=uv;
  n=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const earthFS=`
varying vec2 vUv;
varying vec3 n;
uniform sampler2D surface,lights,clouds;
uniform float t,energy,side,merger;
uniform vec2 axis;
void main(){
  vec3 N=normalize(n);
  vec3 L=normalize(vec3(-side*axis+vec2(.28,.1),.27+merger*.15));
  vec2 uv=vec2(vUv.x,1.-vUv.y);
  vec3 color=texture2D(surface,uv).rgb;
  vec3 grid=texture2D(lights,uv).rgb;
  float vapor=texture2D(clouds,uv+vec2(t*.002,0.)).r;
  float shadow=texture2D(clouds,uv+vec2(t*.002,0.)+.003*L.xy).r;
  float rim=1.-clamp(N.z,0.,1.);
  float lum=dot(L,N);
  float sunrise=smoothstep(-.32,.62,lum);
  color=pow(color,vec3(1.38))*vec3(.77,.97,1.25);
  color*=1.-shadow*.63;
  color=mix(color,vec3(.94,.96,1.),vapor*.94);
  color*=.092+1.03*sunrise;
  color+=pow(max(grid.r-.076,0.),1.05)*vec3(2.9,1.37,.45)*(1.-.87*sunrise)*(1.-.84*vapor);
  color+=vec3(.012,.026,.065)+vec3(.02,.17,.46)*pow(rim,2.)*(.3+sunrise);
  color+=pow(rim,5.)*vec3(.24,.81,1.)*(.24+sunrise);
  float heat=pow(max(0.,dot(N,vec3(-side*axis,0.))),7.);
  color+=vec3(1.54,.48,.12)*heat*(.16+energy*(.27+2.5*pow(rim,2.)))*(1.-merger);
  color+=merger*pow(rim,3.)*vec3(.8,.33,.06);
  gl_FragColor=vec4(color,1.);
}`;
export const haloFS=`
varying vec2 vUv;
uniform float energy;
void main(){
  vec2 p=(vUv-.5)*2.48;
  float d=length(p)-1.;
  float a=exp(-abs(d)*55.)+.13*exp(-abs(d)*12.);
  gl_FragColor=vec4(mix(vec3(.16,.48,1.),vec3(1.,.4,.16),energy*.62),a*.84);
}`;
export const burstFS=`
uniform float t,aspect;
varying vec2 vUv;
float hash(vec2 p){
  vec3 x=fract(p.xyx*vec3(.106,.1013,.123));
  x+=dot(x,x.yzx+19.19);
  return fract((x.x+x.y)*x.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float cloud(vec2 p){
  float v=0.,a=.5;
  for(int i=0;i<5;i++){
    v+=a*noise(p);
    p=mat2(1.8,-1.2,1.2,1.8)*p+8.31;a*=.52;
  }
  return v;
}
void main(){
  vec2 p=(vUv-.5)*vec2(aspect,1.);
  float dt=t-12.;
  float launch=max(dt,0.);
  float fade=1.-smoothstep(.58,3.5,dt);
  float grow=smoothstep(-2.,0.,dt);
  float d=length(p);
  float size=.013+grow*.079+pow(launch,.58)*.53;
  float angle=atan(p.y,p.x);
  float rays=pow(noise(vec2(angle*26.,t*.4)),4.);
  vec2 q=p/(size+.06);
  float n=cloud(q*4.+vec2(3.,-launch*.53));
  float filaments=cloud(q*10.+n*2.+t*.24);
  float radius=d/size;
  float fire=clamp(1.1-radius+.8*(n-.54)+.39*(filaments-.5)+rays*.4,0.,2.);
  float shock=exp(-abs(radius-1.32-.1*n)*45.)*.63*smoothstep(0.,.3,launch);
  vec3 col=vec3(1.,.29,.048)*(1.9*fire+shock);
  col+=vec3(.8,.74,.4)*smoothstep(.24,.77,fire);
  col+=vec3(1.,.44,.12)*(.064/(d+.014))*(.1+grow*.7);
  col+=vec3(1.,.57,.25)*exp(-abs(p.y)*154.-abs(p.x)*3.)*grow;
  col+=vec3(.6,.24,.04)*rays*exp(-radius*.9)*grow;
  gl_FragColor=vec4(col,fade*smoothstep(-2.5,-.08,dt));
}`;
export const pageVS=`
varying vec2 vUv;
varying float light;
uniform float t,bend;
void main(){
  vUv=uv;
  vec3 p=position;
  float a=p.y*6.+t*5.2+p.x*2.3;
  p.z+=bend*(sin(a)*.093+cos(6.*p.x+t*4.)*.055+.11*p.y*p.y);
  p.x+=.018*bend*sin(a);
  light=1.+bend*(.16*cos(a)-.14*sin(p.x*6.+t*4.));
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
export const pageFS=`
varying vec2 vUv;
varying float light;
uniform sampler2D ink;
uniform float progress;
void main(){
  vec2 u=vec2(vUv.x,1.-vUv.y);
  vec3 c=texture2D(ink,u).rgb;
  float row=floor((u.y*1198.-324.)/82.);
  if(row>=0.&&row<7.&&row+u.x>progress && progress<7.)
    c=vec3(1.,.943,.828);
  float shade=1.-.135*length(u-.5);
  gl_FragColor=vec4(c*shade*light,1.);
}`;
