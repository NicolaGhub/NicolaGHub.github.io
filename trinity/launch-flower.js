// Trinity launch opening. A drone circles the launch field; scrolling makes the
// rocket climb, and the light it leaves behind becomes the flower of the poster.
// Usage: mountLaunch(section, {assets:'assets/'})  -> {seek(0..1), play(), theme()}
// Colours come from CSS variables on the section: --tr-bg (ground after dark) and --tr-accent (flower and paths, optional).
export async function mountLaunch(root,{assets='assets/'}={}){
const q=s=>root.querySelector(s),cv=q('canvas'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){root.classList.add('no3d');return null}
// ---------- constants from the poster: K = poster millimetres per metre; sway drawn x27.6, rays x240
const K=3.78,ARM=9.40317,RAY=6.08466,ARM0=.341,SC=ARM/ARM0,SIZE=.84,BIG=SC*SIZE,DECK=.164*BIG,HOLD=.250*BIG,STEP=5.0043,NF=1400,NU=12;
const AZ=-60*Math.PI/180,EL=31*Math.PI/180,DIST=235,AIM=[2,0,45];
const lerp=(a,b,f)=>a+(b-a)*f,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
const s_=Math.sin,c_=Math.cos,RH=[-s_(AZ),c_(AZ),0],FH=[-c_(AZ),-s_(AZ),0];
// the drone: turn is its angle around the pad, 0 where the flower reads best. The poster's own frame (RH, FH) never moves
let pos=0,R,U,W,CAM,turn=0,tilt=0,view=0;const look=()=>{const a=AZ+turn,e=EL-(calm?0:.13*(1-ss(.3,.8,pos)))+tilt;R=[-s_(a),c_(a),0];U=[-s_(e)*c_(a),-s_(e)*s_(a),c_(e)];W=[c_(e)*c_(a),c_(e)*s_(a),s_(e)];CAM=add(AIM,W,DIST);view++};look();
const get=(f,k)=>fetch(assets+f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r[k]()});
const image=f=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=assets+f});
// F: poster flight, 0-6.3 s (time, position, attitude, motors, drawing weights). J: flight rebuilt from both videos, to landing.
const [F,J,mesh,fil,field,near,plants,pad]=await Promise.all([get('other/trinity-3d/trinity-flower-flight.json','json'),get('other/trinity-3d/trinity-trajectory.json','json'),get('other/trinity-3d/trinity-rocket-v3.bin','arrayBuffer'),get('other/trinity-3d/trinity-descents.json','json'),image('other/trinity-3d/launch-ground.webp'),image('other/trinity-3d/launch-ground-near.webp'),get('other/trinity-3d/launch-plants.bin','arrayBuffer'),get('other/trinity-3d/launch-pad-v2.bin','arrayBuffer')]);
const N=F.length,END=F[N-1][0],LAND=J[J.length-1][0];
const rot=([w,x,y,z])=>(a,b,c)=>[(1-2*(y*y+z*z))*a+2*(x*y-w*z)*b+2*(x*z+w*y)*c,2*(x*y+w*z)*a+(1-2*(x*x+z*z))*b+2*(y*z-w*x)*c,2*(x*z-w*y)*a+2*(y*z+w*x)*b+(1-2*(x*x+y*y))*c];
const nlerp=(a,b,f)=>{const s=a.reduce((t,v,i)=>t+v*b[i],0)<0?-1:1,o=a.map((v,i)=>lerp(v,b[i]*s,f)),n=Math.hypot(...o);return o.map(v=>v/n)};
const pick=(A,t)=>{let a=0,b=A.length-1;while(b-a>1){const c=a+b>>1;A[c][0]<=t?a=c:b=c}return[A[a],A[b],clamp((t-A[a][0])/(A[b][0]-A[a][0]))]};
function inA(A,t,q0,sp){const[a,b,f]=pick(A,t);return{p:[1,2,3].map(i=>lerp(a[i],b[i],f)),q:nlerp(a.slice(q0,q0+4),b.slice(q0,q0+4),f),v:lerp(a[sp],b[sp],f),a,b,f}}
const gap=(()=>{const a=inA(F,END,4,15),b=inA(J,END,4,8);return add(a.p,b.p,-1)})();
function state(t){
  if(t<=END){const o=inA(F,t,4,15);return{p:o.p,q:o.q,v:o.v,m:[8,9,10].map(i=>lerp(o.a[i],o.b[i],o.f)),w:lerp(o.a[11],o.b[11],o.f)}}
  const o=inA(J,t,4,8),e=inA(F,END,4,15);return{p:add(o.p,gap,1-ss(END,END+9,t)),q:nlerp(e.q,o.q,ss(END,END+1,t)),v:o.v,m:[0,0,0],w:0}
}
// From the opening of the nose on, the screen shows a calmed version of the measured attitude: the descent runs about
// seven times faster than it was, and the real swing and spin would look like a tremor. The data files are untouched.
const NOSE=2.85,HOLDT=2.5,DT=1/60,calmT=(()=>{const n=Math.ceil((LAND-HOLDT)/DT)+1,raw=[],mean=(A,i,sg)=>{const w=Math.ceil(sg*2.5/DT),st=Math.max(1,w>>5),o=[0,0,0];let k=0;for(let j=-w;j<=w;j+=st){const a=A[Math.min(n-1,Math.max(0,i+j))],g=Math.exp(-.5*(j*DT/sg)**2);k+=g;for(let c=0;c<3;c++)o[c]+=a[c]*g}return o.map(v=>v/k)};
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  for(let i=0;i<n;i++){const t=HOLDT+i*DT,o=state(t),Q=rot(o.q);raw.push({p:o.p,X:Q(1,0,0),Z:Q(0,0,1)})}
  const P=raw.map(a=>a.p),Zr=raw.map(a=>a.Z),V=P.map((p,i)=>add(P[Math.min(n-1,i+1)],P[Math.max(0,i-1)],-1).map(v=>v/DT/2)),out=[];let X=raw[0].X;
  for(let i=0;i<n;i++){const t=HOLDT+i*DT,sg=.004+.1*ss(NOSE-.2,3.2,t)+.35*ss(4.2,5.2,t)+2.6*ss(5,9,t),Z=unit(mean(Zr,i,sg)),v=mean(V,i,.12+.5*ss(4.4,6,t));
    // spin about the long axis: the real one until the nose opens, then it dies out
    if(i){const a=raw[i-1],b=raw[i],lev=(x,z)=>unit(add(x,z,-dot(x,z))),from=lev(a.X,b.Z),w=Math.atan2(dot(cr(from,b.X),b.Z),dot(from,b.X))*(1-ss(NOSE-.1,3.3,t))+.07*DT*ss(4.5,6,t);X=lev(X,Z);X=add(X.map(q=>q*c_(w)),cr(Z,X),s_(w))}
    // the canopy trails behind the motion through the air: below the rocket while it still climbs nose down, above it after
    out.push({X:unit(add(X,Z,-dot(X,Z))),Z,D:unit(add(unit(add(v.map(q=>-q),[0,0,.6*ss(3.9,4.6,t)*6])),Z,.8+1.5*ss(4.6,6,t)))})}
  return t=>{const x=clamp((t-HOLDT)/DT,0,n-1.001),i=Math.floor(x),a=out[i],b=out[i+1],m=k=>unit(a[k].map((v,c)=>lerp(v,b[k][c],x-i))),Z=m('Z'),X=unit(add(m('X'),Z,-dot(m('X'),Z)));return{X,Y:cr(Z,X),Z,D:m('D')}}})();
// parachute, timed on the ground video: out at 2.85 s, open at 3.2, limp around 4.3, taut from 4.7
const slack=t=>ss(3.75,4.1,t)*(1-ss(4.45,4.75,t)),fill=t=>ss(2.93,3.24,t)*(1-.72*slack(t));
// relief of the cost surface: a map of heights, 1 texel per unit
const RN=512,RS=1.05,RA=.21,uv0=[-4.0506*Math.PI/180,2.8307*Math.PI/180],ca_=c_(-116.01606*Math.PI/180),sa_=s_(-116.01606*Math.PI/180);
const cost=(x,y)=>{x/=23.464;y/=23.464;const u=(t,g)=>[s_(g),-s_(t)*c_(g),c_(t)*c_(g)],a=u(x*ca_+y*sa_+uv0[0],-x*sa_+y*ca_+uv0[1]),b=u(...uv0),d=add(a,b,-1),A=[.021031,-.013732,-.2975],T=[A[1]*d[2]-A[2]*d[1],A[2]*d[0]-A[0]*d[2],A[0]*d[1]-A[1]*d[0]],r=Math.hypot(x,y)*23.464;return 487.7*dot(T,T)*RA*ss(250,110,r)};
const relief=p=>cost(dot(p,RH),dot(p,FH));
const EH=new Float32Array(RN*RN*4);let HMAX=0;for(let j=0;j<RN;j++)for(let i=0;i<RN;i++){const h=cost(i+.5-256,j+.5-256);HMAX=Math.max(HMAX,h);EH[(j*RN+i)*4]=h}HMAX+=.5;
// ---------- shaders
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D D;uniform vec3 R,U,W,cam;uniform vec2 res,org;uniform float foc;
const float arm=${ARM},ray=${RAY};
vec4 T(int r,int i){return texelFetch(D,ivec2(i,r),0);}
uniform float lift;
vec3 axis(int i){vec3 p=T(0,i).xyz;p.z+=lift*exp(-p.z/${(HOLD*1.25).toFixed(4)});return p+arm*(vec3(0,0,1)-T(1,i).xyz);}
vec3 spoke(int i,int m){return T(2+m,i).xyz*ray*T(1,i).w;}
float dep(vec3 p){return dot(W,cam-p);}
vec2 scr(vec3 p){p-=cam;return org+foc*vec2(dot(R,p),dot(U,p))/max(-dot(W,p),1.);}
vec4 ndc(vec2 s){return vec4(s/res*2.-1.,0,1);}
`;
const VSHEET=HEAD+`uniform int m;out float t,u,on,bc,A,C;out vec3 nn;
void main(){int i=gl_VertexID/${NU+1},j=gl_VertexID%${NU+1};u=float(j)/${NU}.;int a=max(i-1,0),b=min(i+1,${NF-1});float n=float(b-a)*${STEP};
vec3 e=spoke(i,m),dp=(axis(b)-axis(a))/n,de=(spoke(b,m)-spoke(a,m))/n,q=normalize(e);
gl_Position=ndc(scr(axis(i)+u*e));nn=normalize(cross(q,dp+de)+1e-12);
float adv=max(length(cross(dp+u*de,q))*${K},.004),ae=max(length(cross(dp+de,q))*${K},.004);vec4 g=T(5,i);
t=T(0,i).w;on=T(2+m,i).w;bc=g.y;A=g.x*g.z*.36/adv;C=g.z*.36/adv*pow(clamp(ae/.20,.25,3.),.8)*.7;}`;
const FSHEET=`#version 300 es
precision highp float;precision highp int;in float t,u,on,bc,A,C;in vec3 nn;uniform float head,amp;uniform vec3 W;uniform vec4 ac;out vec4 o;
vec3 heat(float x){vec3 a=vec3(1.,.66,.26),b=vec3(1.,.50,.14),c=vec3(1.,.26,.12),d=vec3(.95,.08,.13),e=vec3(.66,.03,.10);
if(ac.w>.5)return x<.45?mix(mix(ac.rgb,vec3(1),.45),ac.rgb,x/.45):mix(ac.rgb,ac.rgb*.65,(x-.45)/.55);
return x<.16?mix(a,b,x/.16):x<.46?mix(b,c,(x-.16)/.30):x<.78?mix(c,d,(x-.46)/.32):mix(d,e,(x-.78)/.22);}
void main(){if(t>head)discard;vec3 n=normalize(nn),L=normalize(vec3(.30,-.72,.62)),H=normalize(L+W);
float s=mix(.14,.10,bc)+.80*pow(abs(dot(n,L)),1.7)+.75*pow(abs(dot(n,H)),26.);vec3 w=vec3(.95,.97,1.);
vec3 c=w*mix(.62,.80,on)*(s*A*(1.-bc))+heat(u)*(s*C*bc*(1.25-.70*u));
c*=1.+1.6*exp(-(head-t)/.05);o=vec4(c*amp,1.);}`;
const VCURVE=HEAD+`uniform int kind;uniform float lw;out float t,x,bc,k0,on;
vec3 at(int i){return kind==0?axis(i):axis(i)+spoke(i,kind-1);}
void main(){int i=gl_InstanceID,v=gl_VertexID;float e=v==1||v==2||v==4?1.:0.,s=v==2||v==4||v==5?1.:-1.;
vec2 a=scr(at(i)),b=scr(at(i+1)),d=b-a;float l=length(d);d=l>1e-4?d/l:vec2(0,1);
x=s*(lw*.5+1.);gl_Position=ndc(mix(a,b,e)+vec2(-d.y,d.x)*x+d*(e*2.-1.)*.3);int j=i+int(e);vec4 g=T(5,j);t=T(0,j).w;bc=g.y;
k0=kind==0?g.z*(1.-smoothstep(1.9,2.6,t))*.35:g.z*.8*(.35+.65*smoothstep(0.,1.1,t));on=kind>0?T(1+kind,j).w:1.;}`;
const FCURVE=`#version 300 es
precision highp float;precision highp int;in float t,x,bc,k0,on;uniform float head,lw,amp;uniform int kind;out vec4 o;
void main(){if(t>head)discard;float a=clamp(lw*.5+.5-abs(x),0.,1.);vec3 w=vec3(.95,.97,1.);
o=vec4(mix(w*mix(.62,.80,on),vec3(1.,.72,.62)*1.06,kind==0?0.:bc)*(a*k0*amp),1.);}`;
// smoke: soft puffs, lit by the sun and by the flames
const VPUFF=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec2 q;flat out vec4 k;out vec3 p;void main(){int v=gl_VertexID;q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.);k=b;p=a.xyz+(R*q.x+U*q.y)*a.w;gl_Position=ndc(scr(p));}`;
const FPUFF=`#version 300 es
precision highp float;in vec2 q;in vec3 p;flat in vec4 k;uniform vec3 R,U,W,sun;out vec4 o;
float h(vec2 p){p=fract(p*vec2(.1031,.1131));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(q);if(r>1.)discard;vec2 s=q*1.7+k.y*57.;float f=n(s)*.55+n(s*2.3+7.)*.3+n(s*5.1)*.15;float d=smoothstep(1.,.25,r+(f-.5)*.95),a=k.x*d;
vec3 m=normalize(R*(q.x+(f-.5)*.8)+U*(q.y+(f-.5)*.8)+W*sqrt(max(1.-r*r,0.)));float l=dot(m,sun)*.5+.5;
vec3 c=mix(vec3(.55,.62,.74),vec3(.97,.97,.98),l*.85+f*.3)+vec3(1.,.42,.08)*k.z*(1.-.4*r);o=vec4(min(c,1.)*k.w,1.)*a;}`;
// free segments: flame, descent path, parachute cords
const VSEG=HEAD+`layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec4 col;layout(location=3)in float lw;out vec4 c;out float x,w;
void main(){int v=gl_VertexID;float e=v==1||v==2||v==4?1.:0.,s=v==2||v==4||v==5?1.:-1.;vec2 p=scr(a),q=scr(b),d=q-p;float l=length(d);d=l>1e-4?d/l:vec2(0,1);
x=s*(lw*.5+1.);w=lw;c=col;gl_Position=ndc(mix(p,q,e)+vec2(-d.y,d.x)*x);}`;
const FSEG=`#version 300 es
precision highp float;precision highp int;in vec4 c;in float x,w;uniform float amp;out vec4 o;void main(){float f=abs(x)/(w*.5+1.),a=w>4.?exp(-f*f*3.5)*(1.-f):clamp(w*.5+.5-abs(x),0.,1.);a*=c.a;o=vec4(c.rgb*a*amp,a);}`;
// descents of the control algorithm, lying on the ground
const VFIL=HEAD+`layout(location=0)in vec4 ab;layout(location=1)in vec3 k;uniform float lw,go,rise;uniform vec3 Fh,Rh;uniform sampler2D E;vec3 on(vec2 p){return Rh*p.x+Fh*p.y+vec3(0,0,textureLod(E,p*.5/256.+.5,0.).r*rise+.12);}uniform vec4 ac;out vec4 c;out float x;
void main(){int v=gl_VertexID;float e=v==1||v==2||v==4?1.:0.,s=v==2||v==4||v==5?1.:-1.;
vec2 p=scr(on(ab.xy)),q=scr(on(ab.zw)),d=q-p;float l=length(d);d=l>1e-4?d/l:vec2(0,1);x=s*(lw*.5+1.);gl_Position=ndc(mix(p,q,e)+vec2(-d.y,d.x)*x);
float u=mix(k.x,k.y,e),r=length(mix(ab.xy,ab.zw,e)),h=go*1.15;float f=smoothstep(h,h-.12,u)*smoothstep(135.,60.,r);
c=vec4(mix(vec3(.30,.31,.33)*.34,mix(vec3(1.,.17,.07),ac.rgb,ac.w)*.42*(1.+1.2*exp(-r/9.)),k.z)*f*(1.+3.*exp(-abs(h-u)/.05)*step(go,.99)),1.);}`;
const FFIL=`#version 300 es
precision highp float;in vec4 c;in float x;uniform float lw,amp;out vec4 o;void main(){o=vec4(c.rgb*clamp(lw*.5+.5-abs(x),0.,1.)*amp,1.);}`;
const VROCK=HEAD+`layout(location=0)in vec3 a;layout(location=1)in vec3 n0;layout(location=2)in vec4 c0;uniform vec3 X,Y,Z,cm;uniform float sc;out vec3 n,c;
void main(){vec3 l=(a*32767./20000.-vec3(0,0,.305))*sc,p=cm+l.x*X+l.y*Y+l.z*Z;n=n0.x*X+n0.y*Y+n0.z*Z;c=c0.rgb;gl_Position=ndc(scr(p));gl_Position.z=(dep(p)-120.)/140.;}`;
const FROCK=`#version 300 es
precision highp float;in vec3 n,c;uniform vec3 W,sun;uniform float al,night,fire,cloth;uniform vec3 Z;out vec4 o;
void main(){vec3 m=normalize(n);float d=max(dot(m,sun),0.),f=pow(1.-abs(dot(m,W)),2.5),s=pow(max(dot(m,normalize(sun+W)),0.),40.);
vec3 day=c*c*(.42+1.25*d)*vec3(1.,.97,.92)+s*.16,ni=c*c*(.3+.8*d)+vec3(.62,.66,.72)*f*1.1+s*.2;vec3 k=mix(day,ni,night)+vec3(1.,.42,.12)*fire*max(-dot(m,Z),0.)*.5;
if(cloth>.5){float q=dot(gl_FrontFacing?m:-m,sun);k=c*c*mix(vec3(.60,.62,.66)+.42*max(dot(m,sun),0.)+.16*max(-dot(m,sun),0.),vec3(.34,.36,.40)+.62*max(dot(m,sun),0.)+.14*max(m.z,0.),night)*(1.-.25*f);}
o=vec4(sqrt(k),1.)*al;}`;
const VQ=`#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(v*2.-1.,0,1);}`;
const FBLUR=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D A;uniform vec2 d;out vec4 o;void main(){vec4 s=vec4(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);s+=min(texture(A,v+d*float(i)),4.)*g;w+=g;}o=s/w;}`;
// ground (launch field by day, cost surface of the control algorithm by night), then the light on top
// the launch scene: ground photo, plants and pad, lit by the sun of the day of the launch
const SUN=[-.5693,-.4777,.6691],SR=[.6428,-.7660,0],SU=[.5125,.4301,.7431];
const LIT=`uniform highp sampler2DShadow M;const vec3 SN=vec3(${SUN}),SX=vec3(${SR}),SY=vec3(${SU});
float shade(vec3 p){vec3 q=vec3(dot(p,SX),dot(p,SY),-dot(p,SN))/vec3(150.,150.,200.)*.5+.5;if(any(greaterThan(abs(q-.5),vec3(.5))))return 1.;float s=0.;for(int i=0;i<4;i++)s+=texture(M,vec3(q.xy+(vec2(i&1,i>>1)-.5)/1400.,q.z-.004));return s/4.;}
`;
const VPLANT=HEAD+`layout(location=0)in vec3 a;layout(location=1)in vec2 sz;layout(location=2)in vec4 n0;layout(location=3)in vec4 c0;uniform int sunv;
const vec3 SN=vec3(${SUN}),SX=vec3(${SR}),SY=vec3(${SU});out vec2 q;out vec3 c,p,n;flat out float kind,seed;
void main(){int v=gl_VertexID;q=vec2(v==1||v==2||v==4?1.:-1.,v==2||v==4||v==5?1.:-1.);vec3 o=a*327.67;vec2 h=sz*255./40.;kind=n0.w*127.;seed=c0.w;c=c0.rgb;n=n0.xyz;
vec3 X=sunv==1?SX:R,Y=kind>.5?vec3(0,0,1):sunv==1?SY:U;p=o+X*q.x*h.x+Y*q.y*h.y;
if(sunv==1)gl_Position=vec4(dot(p,SX)/150.,dot(p,SY)/150.,-dot(p,SN)/200.,1.);else{float z=dep(p);gl_Position=vec4((scr(p)/res*2.-1.)*z,(z/900.-1.)*z,z);}}`;
const FPLANT=`#version 300 es
precision highp float;precision highp int;in vec2 q;in vec3 c,p,n;flat in float kind,seed;uniform int sunv;uniform vec3 W;out vec4 o;
`+LIT+`void main(){float s=seed*40.,a=atan(q.y,q.x),r=length(q),k;
if(kind<.5)k=.80+.16*sin(a*5.+s)+.12*sin(a*9.-s*2.)-r;
else if(kind<1.5){float y=q.y*.5+.5,x=abs(q.x+.12*sin(y*5.+s));k=max(.14-x,.16-abs(x*.55-.42+abs(fract(y*2.6+(q.x>0.?.5:0.)+s)-.5)*.9))*step(y,.96);}
else k=.95-abs(q.x);
if(k<0.||(sunv==1&&kind>1.5))discard;if(sunv==1){o=vec4(1);return;}
float al=clamp(k/max(fwidth(k),1e-4)+.5,0.,1.),d=dot(normalize(n),SN),l=shade(p+SN*.7);
vec3 e=c*c*(vec3(.50,.56,.66)*(.75+.35*n.z)+vec3(1.55,1.42,1.18)*max(d*.75+.25,0.)*l);e+=c*c*vec3(.5,.55,.15)*pow(max(dot(-W,SN),0.),2.)*l;
o=vec4(sqrt(e),al);}`;
const FLAND=`#version 300 es
precision highp float;precision highp int;in vec2 v;uniform sampler2D P,Q;uniform vec3 R,U,W,cam;uniform vec2 res,org;uniform float foc;out vec4 o;
`+LIT+`void main(){vec2 s=(v*res-org)/foc;vec3 r=normalize(R*s.x+U*s.y-W);vec3 hz=vec3(.66,.72,.78);vec3 sky=mix(hz,vec3(.20,.40,.70),smoothstep(0.,.35,r.z));
float k=-cam.z/min(r.z,-1e-4);vec2 p=(cam+r*k).xy;vec2 e=abs(p)/140.;float d=max(e.x,e.y);
vec2 uv=vec2(.5+p.x/280.,.5-p.y/280.);vec3 f=texture(P,uv,smoothstep(.95,2.2,d)*3.5).rgb;
vec2 w=(p-vec2(12.,0.))/48.+.5;vec2 b=smoothstep(vec2(0.),vec2(.18),w)*smoothstep(vec2(1.),vec2(.82),w);f=mix(f,texture(Q,vec2(w.x,1.-w.y)).rgb,b.x*b.y);
f=pow(f,vec3(1.12))*1.1;f*=mix(vec3(.40,.44,.54),vec3(1.),shade(vec3(p,0.)));f=mix(f,hz,1.-exp(-max(k-260.,0.)/1500.));
o=vec4(r.z<0.?mix(sky,f,smoothstep(0.,-.004,r.z)):sky,1.);}`;
// the pad: seen by the camera (0), by the sun (1), or only as something in front of the rocket (2)
const VPAD=HEAD+`layout(location=0)in vec3 a;layout(location=1)in vec3 n0;layout(location=2)in vec4 c0;uniform int sunv;out vec3 n,p,c;
const vec3 SN=vec3(${SUN}),SX=vec3(${SR}),SY=vec3(${SU});
void main(){n=n0;c=c0.rgb;p=a*(32767./20000.*${BIG.toFixed(5)});float z=dep(p);
if(sunv==1)gl_Position=vec4(dot(p,SX)/150.,dot(p,SY)/150.,-dot(p,SN)/200.,1.);
else if(sunv==2){gl_Position=ndc(scr(p));gl_Position.z=(z-120.)/140.;}
else gl_Position=vec4((scr(p)/res*2.-1.)*z,(z/900.-1.)*z,z);}`;
const FPAD=`#version 300 es
precision highp float;precision highp int;in vec3 n,p,c;uniform int sunv;out vec4 o;
`+LIT+`void main(){if(sunv>0){o=vec4(0);return;}vec3 m=normalize(n),b=c;if(abs(m.z)<.5&&b.r>.8&&b.b<.7)b*=.96+.05*sin(p.z*9.+sin((p.x+p.y)*.35)*2.5); // grain of the pine
o=vec4(sqrt(b*b*(vec3(.46,.51,.60)*(.8+.2*m.z)+vec3(1.12,1.05,.92)*max(dot(m,SN),0.)*shade(p+m*.25+SN*.1))),1.);}`;
// the relief of the cost surface, found by walking each line of sight down to it
const FHILL=`#version 300 es
#define HMAX ${HMAX.toFixed(2)}
precision highp float;in vec2 v;uniform vec3 R,U,W,cam,Fh,Rh;uniform vec2 res,org;uniform float foc,night;out vec4 o;
const vec3 a_=vec3(.021031,-.013732,-.2975);const float TH=${-4.0506*Math.PI/180},GA=${2.8307*Math.PI/180},CA=${c_(-116.01606*Math.PI/180)},SA=${s_(-116.01606*Math.PI/180)};
float silk(vec2 p){float t=p.x*CA+p.y*SA+TH,g=-p.x*SA+p.y*CA+GA;vec3 u0=vec3(sin(GA),-sin(TH)*cos(GA),cos(TH)*cos(GA)),u=vec3(sin(g),-sin(t)*cos(g),cos(t)*cos(g))-u0;
vec3 T=cross(a_,u),dt=cross(a_,vec3(0.,-cos(t)*cos(g),-sin(t)*cos(g))),dg=cross(a_,vec3(cos(g),sin(t)*sin(g),-cos(t)*sin(g)));vec2 h=41.568*vec2(dot(T,dt),dot(T,dg));
vec3 n=normalize(vec3(-(h.x*CA-h.y*SA),-(h.x*SA+h.y*CA),1.));float k=max(dot(n,vec3(-.5367,.1328,.8339)),0.),f=max(1.+n.y*.588-n.z*.809,0.);return (4.08+39.5*pow(k,1.732)+11.66*pow(f,2.07))/255.;}
uniform sampler2D E;uniform float rise;float hgt(vec2 p){return textureLod(E,vec2(dot(p,Rh.xy),dot(p,Fh.xy))*.5/256.+.5,0.).r*rise;}
void main(){vec2 s=(v*res-org)/foc;vec3 r=normalize(R*s.x+U*s.y-W);o=vec4(0,0,0,1);if(r.z>=-.02)return;float k=-cam.z/r.z,d=length((cam+r*k).xy);float g=0.;if(night>.15){vec3 q=cam+r*k;float hi=0.;
 if(rise>0.&&d<330.){float a=k+HMAX/r.z,b=k,l=a;for(int i=0;i<36;i++){float m=mix(a,b,float(i+1)/36.);vec3 w=cam+r*m;if(w.z<hgt(w.xy)){for(int j=0;j<6;j++){float c=(l+m)*.5;vec3 y=cam+r*c;if(y.z<hgt(y.xy))m=c;else l=c;}q=cam+r*m;break;}l=m;q=w;}}
 // light from the side, with the shadow the ridges cast into the hollows
 vec3 L=normalize(vec3(-.5367*Rh.xy+.1328*Fh.xy,.42));float lit=1.;hi=hgt(q.xy);for(int i=1;i<=12&&rise>0.;i++){float m=float(i*i)*.55;vec2 w=q.xy+L.xy*m;lit=min(lit,1.-clamp((hgt(w)-hi-m*L.z)/(1.2+m*.10),0.,1.));}
 float e=3.;vec3 n=normalize(vec3(hgt(q.xy-vec2(e,0))-hgt(q.xy+vec2(e,0)),hgt(q.xy-vec2(0,e))-hgt(q.xy+vec2(0,e)),2.*e));float o3=(hgt(q.xy+vec2(14,0))+hgt(q.xy-vec2(14,0))+hgt(q.xy+vec2(0,14))+hgt(q.xy-vec2(0,14)))*.25-hi;
 float dq=length(q.xy);g=(silk(vec2(dot(q.xy,Rh.xy),dot(q.xy,Fh.xy))/23.464)*.34+.30*pow(max(dot(n,L),0.),1.6)+.02*n.z)*mix(.16,1.,lit)*exp(-max(o3,0.)*.12)*smoothstep(250.,90.,dq)+.10*pow(max(1.+dot(n,r),0.),3.)*smoothstep(250.,90.,dq);}
o.r=g;}`;
const FTONE=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D A,B,P;uniform vec3 R,U,W,cam,Fh,Rh,sa,sb,dark;uniform vec2 res,org;uniform float foc,night,inv,sr,glow;out vec4 o;
uniform sampler2D S,N;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),1e-4),0.,1.));}
void main(){vec2 s=(v*res-org)/foc;vec3 r=normalize(R*s.x+U*s.y-W);vec3 f=texture(P,v).rgb,bg=mix(f,dark,smoothstep(.15,1.,night));
if(r.z<-.02){float k=-cam.z/r.z;vec2 p=(cam+r*k).xy;float d=length(p);
 vec2 pd=(cam+r*((${DECK.toFixed(4)}-cam.z)/r.z)).xy;vec2 g0=max(abs(pd.x),abs(pd.y))<${(.255*BIG).toFixed(4)}?pd-vec2(${SUN[0]},${SUN[1]})*${(DECK/SUN[2]).toFixed(5)}:p;
 float sh=smoothstep(sr*1.5,sr*.55,seg(g0,sa.xy,sb.xy))*sa.z;f*=1.-.62*sh;
 float g=texture(N,v).r;
 bg=mix(f*mix(vec3(1.),vec3(.35,.42,.62),min(night*1.6,1.)),dark+vec3(g)*(1.-dark),smoothstep(.15,1.,night));
 bg+=f*vec3(1.,.5,.2)*glow*exp(-d*d/160.)*(1.-night);}
vec4 sm=texture(S,v);bg=bg*(1.-sm.a)+sm.rgb;
vec3 im=(texture(A,v).rgb+texture(B,v).rgb*.30)*inv;float L=max(im.r,max(im.g,im.b));bg*=1.-mix(.86,.5,night)*clamp(L*1.6,0.,1.);
im=im/max(L,1e-5)*pow(1.-exp(-L*1.35),.93);float gr=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
o=vec4(bg+(1.-bg)*clamp(im,0.,1.)+gr/255.,1.);}`;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
const Ps=prog(VSHEET,FSHEET),Pc=prog(VCURVE,FCURVE),Pg=prog(VSEG,FSEG),Pf=prog(VFIL,FFIL),Pr=prog(VROCK,FROCK),Pb=prog(VQ,FBLUR),Pt=prog(VQ,FTONE),Pl=prog(VPLANT,FPLANT),Pd=prog(VQ,FLAND),Pp=prog(VPAD,FPAD),Pq=prog(VPUFF,FPUFF),Ph=prog(VQ,FHILL);
// ---------- buffers
const par=(a,b=a)=>{for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,a],[gl.TEXTURE_MAG_FILTER,b],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
const hdr=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')?[gl.RGBA16F,gl.HALF_FLOAT]:[gl.RGBA8,gl.UNSIGNED_BYTE],amp=hdr[0]===gl.RGBA8?.3:1;
const TX=new Float32Array(N*24);F.forEach((a,i)=>{const put=(r,v)=>TX.set(v,(r*N+i)*4),Q=rot(a.slice(4,8));put(0,[a[1],a[2],a[3],a[0]]);put(1,[...Q(0,0,1),a[11]]);for(let m=0;m<3;m++){const k=m*2*Math.PI/3;put(2+m,[...Q(c_(k),s_(k),0),a[8+m]])}put(5,[a[12],a[14],a[13],a[15]])});
const dTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,N,6,0,gl.RGBA,gl.FLOAT,TX);par(gl.NEAREST);
const eTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,eTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,RN,RN,0,gl.RGBA,gl.FLOAT,EH);par(gl.LINEAR);
const an=gl.getExtension('EXT_texture_filter_anisotropic'),photo=(im,wrap)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);par(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,wrap);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);return t};
const pTex=photo(field,gl.MIRRORED_REPEAT),qTex=photo(near,gl.CLAMP_TO_EDGE);
const buf=(d,t=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);if(d)gl.bufferData(t,d,gl.STATIC_DRAW);return b},vao=()=>{const a=gl.createVertexArray();gl.bindVertexArray(a);return a};
const attr=(l,n,t,nz,st,o,dv=0)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,nz,st,o);gl.vertexAttribDivisor(l,dv)};
const vE=vao(),vS=vao(),I=new Uint32Array((NF-1)*NU*6);let k=0;for(let i=0;i<NF-1;i++)for(let j=0;j<NU;j++){const a=i*(NU+1)+j,b=a+NU+1;I.set([a,b,a+1,a+1,b,b+1],k);k+=6}buf(I,gl.ELEMENT_ARRAY_BUFFER);const nIdx=k;
const vG=vao(),bG=buf();attr(0,3,gl.FLOAT,false,44,0,1);attr(1,3,gl.FLOAT,false,44,12,1);attr(2,4,gl.FLOAT,false,44,24,1);attr(3,1,gl.FLOAT,false,44,40,1);
const vQ=vao(),bQ=buf();attr(0,4,gl.FLOAT,false,32,0,1);attr(1,4,gl.FLOAT,false,32,16,1);
const vF=vao(),fd=[];for(const p of fil)for(let i=0;i<25;i++)fd.push(p[1+i*2],p[2+i*2],p[3+i*2],p[4+i*2],i/25,(i+1)/25,p[0]);buf(new Float32Array(fd));attr(0,4,gl.FLOAT,false,28,0,1);attr(1,3,gl.FLOAT,false,28,16,1);const nF=fd.length/7;
const solid=()=>{attr(0,3,gl.SHORT,true,16,0);attr(1,3,gl.BYTE,true,16,8);attr(2,4,gl.UNSIGNED_BYTE,true,16,12)};
const vP=vao();buf(plants);attr(0,3,gl.SHORT,true,16,0,1);attr(1,2,gl.UNSIGNED_BYTE,true,16,6,1);attr(2,4,gl.BYTE,true,16,8,1);attr(3,4,gl.UNSIGNED_BYTE,true,16,12,1);const nP=plants.byteLength/16;
const vB=vao();buf(pad);attr(0,3,gl.SHORT,true,16,0);attr(1,3,gl.BYTE,true,16,8);attr(2,4,gl.UNSIGNED_BYTE,true,16,12);const nB=pad.byteLength/16;
const vR=vao();buf(mesh);solid();const nR=mesh.byteLength/16,SHB=4474*3,SHG=3158*3,GREY=-1.0660484; // the two shells of the nose come last: black, then grey, which faces GREY in the rocket's axes
// parachute: a flat octagon of cloth, 1 m between parallel sides, lines sewn at the eight corners (black patches), so that the
// hem arches up between them. Full, it is 0.8 m wide and 0.29 m deep: a nearly flat crown, then steep flat panels. Measured on a photo of the descent. open 0: folded lengthwise, 1: full. The crown fills first.
const SHED=.05; // seconds from the opening to when the halves come off; Infinity keeps them attached
const CU=[0,.1,.2,.32,.44,.56,.68,.79,.88,.94,1],CE=[-1,-.91,-.75,-.5,-.25,0,.25,.5,.75,.91,1],LINE=.89,DN=8*(CU.length-1)*(CE.length-1)*6,DB=new ArrayBuffer(DN*16),dv=new DataView(DB),hem=[];
function canopy(open){const row=[];for(const e of CE){const w=Math.abs(e),R0=.5/c_(e*Math.PI/8),pt=[];let r=0,z=0,u0=0;for(const u of CU){for(let k=0;k<4;k++){const v=lerp(u0,u,(k+.5)/4),o=ss(0,1,open*1.9-v*.9),full=.21+.70*ss(.4,.56,v)+lerp(-.42,.36,w*w)*ss(.74,.9,v),fold=Math.min(1.5,v*9),a=lerp(fold,full,o),d=R0*(u-u0)/4;r+=d*c_(a);z-=d*s_(a)}u0=u;const o=ss(0,1,open*1.9-u*.9),pleat=lerp(lerp(.30,1.25,w),1,o),bil=1+.02*o*u*(1-w*w);pt.push([r*pleat*bil,z])}row.push(pt)}
  const h=row[0][CU.length-1];hem[0]=h[0];hem[1]=h[1];
  const at=(g,i,j)=>{const a=(g+.5+CE[j]/2)*Math.PI/4,q=row[j][i];return[q[0]*c_(a),q[0]*s_(a),q[1]]},J=CE.length,I=CU.length;let k=0;
  const grid=[];for(let g=0;g<8;g++)for(let j=0;j<J;j++)for(let i=0;i<I;i++)grid.push(at(g,i,j));const G=(g,i,j)=>grid[(((g+8)%8)*J+j)*I+i],nor=[];
  for(let g=0;g<8;g++)for(let j=0;j<J;j++)for(let i=0;i<I;i++){const a=G(g,Math.min(I-1,i+1),j),b=G(g,Math.max(0,i-1),j),c=j<J-1?G(g,Math.max(i,1),j+1):G(g,Math.max(i,1),j),d=j>0?G(g,Math.max(i,1),j-1):G(g,Math.max(i,1),j),p=add(a,b,-1),q=add(c,d,-1),n=[q[1]*p[2]-q[2]*p[1],q[2]*p[0]-q[0]*p[2],q[0]*p[1]-q[1]*p[0]],l=-Math.hypot(...n)||1;nor.push(i?n.map(v=>v/l):[0,0,1])}
  for(let g=0;g<8;g++)for(let i=0;i<I-1;i++)for(let j=0;j<J-1;j++){const patch=(j===0||j===J-2)&&i>=I-3,col=patch?26:g%2?244:250;for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){const q=((g*J+j+b)*I+i+a),p=grid[q],n=nor[q],o=k++*16;for(let c=0;c<3;c++){dv.setInt16(o+c*2,p[c]*20000,true);dv.setInt8(o+8+c,n[c]*127);dv.setUint8(o+12+c,col)}}}}
canopy(1);const vD=vao(),bD=buf(DB);solid();gl.bindVertexArray(null);let puff=1;
const FB={};function target(n,w,h,fmt=hdr){let o=FB[n];if(o&&o.w===w&&o.h===h)return o;if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)}const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,fmt[0],w,h,0,gl.RGBA,fmt[1],null);par(gl.LINEAR);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return FB[n]={t,f,w,h}}

// shadow of the plants, drawn once from the sun
const SM=2048,mTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,mTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SM,SM,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);par(gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,mTex,0);gl.drawBuffers([gl.NONE]);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(Pl.p);const u=Pl.u;gl.uniform1i(u.sunv,1);gl.uniform1i(u.M,3);gl.bindVertexArray(vP);gl.drawArraysInstanced(gl.TRIANGLES,0,6,nP);gl.useProgram(Pp.p);gl.uniform1i(Pp.u.sunv,1);gl.uniform1i(Pp.u.M,3);gl.bindVertexArray(vB);gl.drawArrays(gl.TRIANGLES,0,nB);gl.disable(gl.DEPTH_TEST);gl.deleteFramebuffer(f)}
// the scene does not change unless the camera turns, so it is drawn once per view and kept
let ms=null,shot='',hills='';
function scene(com){const key=[Wd,Hd,view].join();if(key===shot)return;shot=key;const T=target('s',Wd,Hd,[gl.RGBA8,gl.UNSIGNED_BYTE]),n=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));
  if(!ms||ms.w!==Wd||ms.h!==Hd){if(ms){gl.deleteFramebuffer(ms.f);ms.r.forEach(r=>gl.deleteRenderbuffer(r))}const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);const r=[[gl.RGBA8,gl.COLOR_ATTACHMENT0],[gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT]].map(([k,a])=>{const b=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,b);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,k,Wd,Hd);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,a,gl.RENDERBUFFER,b);return b});ms={f,r,w:Wd,h:Hd}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,ms.f);gl.viewport(0,0,Wd,Hd);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const tex=(i,t,l)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(l,i)};let u=com(Pd);tex(1,pTex,u.P);tex(2,qTex,u.Q);tex(3,mTex,u.M);gl.bindVertexArray(vE);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);u=com(Pp);gl.uniform1i(u.sunv,0);tex(3,mTex,u.M);gl.bindVertexArray(vB);gl.drawArrays(gl.TRIANGLES,0,nB);
  u=com(Pl);tex(3,mTex,u.M);gl.uniform1i(u.sunv,0);gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.bindVertexArray(vP);gl.drawArraysInstanced(gl.TRIANGLES,0,6,nP);gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,ms.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.f);gl.blitFramebuffer(0,0,Wd,Hd,0,0,Wd,Hd,gl.COLOR_BUFFER_BIT,gl.NEAREST)}

// smoke of the motors: a low cloud that spreads from the pad, then a thin column along the climb. It thins out as night comes.
const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)},BURN=2.34;
function smoke(t,lit,night,fire,front){const L=[],age0=t+.45*lit,dim=(1-ss(.25,.9,night)),sh=1-.55*night;if(lit<=0||dim<=0)return L;
  for(let i=0;i<54;i++){const b=.45*i/54*.9,a=age0-b;if(a<=0)continue;const g=i*2.39996+rnd(i),f=1-Math.exp(-a*2.6),far=BIG*(.10+(.62*Math.sqrt(rnd(i+99))+.08)*f),z=(i%5===0?.10+.26*f*rnd(i+7):.03+.10*f*rnd(i+3))*BIG+1,s=BIG*(.055+.15*f+.035*a),al=.62*Math.min(1,a*7)*Math.exp(-Math.max(a-.5,0)*.75);
    L.push([c_(g)*far,s_(g)*far,z,s,al*dim,rnd(i+50),fire*Math.exp(-(far*far+z*z*.4)/70)*.8,sh])}
  if(!front)for(let i=0;i<150;i++){const b=.05+(BURN-.05)*i/150,a=t-b;if(a<=.015)continue;const v=inA(F,b,4,15).p,lean=1.6*a;L.push([v[0]+(rnd(i)-.5)*(.8+2*a)+lean,v[1]+(rnd(i+31)-.5)*(.8+2*a)-lean*.6,v[2]+ARM*.55+(rnd(i+77)-.5)*2-ARM*.75,1.5+3.3*Math.sqrt(a),.62*Math.min(1,a*9)*Math.exp(-a*.55)*(.45+.55*rnd(i+13))*dim,rnd(i+5),fire*Math.exp(-a*14)*.7,sh])}
  return L}
// ---------- scroll position -> flight time
const T0=.05,TA=.439,T1=.70,T2=.9,TF=4.9;
// the climb gives more scroll to the roll: one second after liftoff the firmware asks for a quarter turn (main.c, target_gyro[2])
const ROLL=1.09,climb=(()=>{const n=400,c=[0];for(let i=0;i<n;i++){const t=(i+.5)/n*NOSE;c.push(c[i]+.93+.12*t/NOSE+2.4*Math.exp(-(((t-ROLL)/.2)**2)))}return c.map(v=>v/c[n])})();
const time=p=>{if(p<T0)return 0;if(p<TA){const x=(p-T0)/(TA-T0);let a=0,b=climb.length-1;while(b-a>1){const c=a+b>>1;climb[c]<=x?a=c:b=c}return(a+(x-climb[a])/(climb[b]-climb[a]))/(climb.length-1)*NOSE}if(p<T1){const x=(p-TA)/(T1-TA);return lerp(NOSE,TF,x)}if(p<T2){const x=(p-T1)/(T2-T1);return TF+(LAND-TF)*(.06*x+.94*(x<.15?x*x/.3:x-.075)/.925)}return LAND};
let accent=[1,.17,.07,0],dark=[0,0,0];
function theme(){const st=getComputedStyle(root),x=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgb=n=>{const v=st.getPropertyValue(n).trim();if(!v||!CSS.supports('color',v))return null;x.clearRect(0,0,1,1);x.fillStyle=v;x.fillRect(0,0,1,1);return[...x.getImageData(0,0,1,1).data].slice(0,3).map(c=>c/255)};
  const a=rgb('--tr-accent');accent=a?[...a,1]:[1,.17,.07,0];dark=rgb('--tr-bg')||[0,0,0];dirty=true}
let Wd=1,Hd=1,dpr=1,dirty=true;
const tags=[['.t-out',2.34],['.t-top',3.6],['.t-land',LAND]].map(([s,t])=>[q(s),t]),hud={t:q('.h-t'),z:q('.h-z'),v:q('.h-v')},steps=[...root.querySelectorAll('[data-from]')];
// the roll since liftoff, in degrees, measured about the body axis
const turned=(()=>{const T=[];let k=0,b=0;for(const f of F){if(f[0]>2)break;let a=2*Math.atan2(f[7],f[4])*180/Math.PI;while(a+k-b>180)k-=360;while(a+k-b<-180)k+=360;b=a+k;T.push([f[0],b])}return t=>{const[a,b,f]=pick(T,t);return lerp(a[1],b[1],f)}})();
const mark=document.createElement('div');mark.className='tag t-roll';mark.innerHTML='<b></b>90° commanded';mark.style.opacity=0;q('.stage').append(mark);const deg=mark.firstChild;
function draw(){
  const p=pos,t=time(p),o=state(t),night=ss(.2,.6,p),lift=HOLD*(1-ss(.24,.5,p)),rise=ss(.32,.7,p),wide=Wd/dpr>800,h=Hd/dpr,w=Wd/dpr;
  const near1=ss(.62,.92,t)*(1-ss(1.42,1.95,t)),sp0=wide?Math.min(h/112,w/118):Math.min(h/160,w/62),sp=sp0*(calm?1:1+1.5*near1),foc=sp*DIST*dpr,org=[Wd*(wide?.62:.5),Hd*(wide?.455:.58)],fs=sp*dpr/K; // sp: px per metre at the pad
  // the drone comes closer for the roll: the rocket slides towards the middle of the free space while it grows
  if(!calm&&near1>0){const v=add(o.p,[0,0,1],ARM+lift*Math.exp(-o.p[2]/(HOLD*1.25))),d=add(v,CAM,-1),z=-dot(W,d),x=dot(R,d)/z,y=dot(U,d)/z,f0=sp0*DIST*dpr,X0=org[0]+f0*x,Y0=org[1]+f0*y;org[0]=lerp(X0,Wd*(wide?.62:.5),near1)-foc*x;org[1]=lerp(Y0,Hd*(wide?.5:.6),near1)-foc*y}
  const com=P=>{gl.useProgram(P.p);const u=P.u;gl.activeTexture(gl.TEXTURE0);if(u.D){gl.bindTexture(gl.TEXTURE_2D,dTex);gl.uniform1i(u.D,0)}for(const[n,v]of[['R',R],['U',U],['W',W],['cam',CAM],['Fh',FH],['Rh',RH]])if(u[n])gl.uniform3fv(u[n],v);if(u.res)gl.uniform2f(u.res,Wd,Hd);if(u.org)gl.uniform2fv(u.org,org);if(u.foc)gl.uniform1f(u.foc,foc);if(u.head)gl.uniform1f(u.head,t);if(u.amp)gl.uniform1f(u.amp,amp);if(u.ac)gl.uniform4fv(u.ac,accent);if(u.dark)gl.uniform3fv(u.dark,dark);if(u.lift)gl.uniform1f(u.lift,lift);return u};
  const at=[o.p[0],o.p[1],o.p[2]+lift*Math.exp(-o.p[2]/(HOLD*1.25))+rise*relief(o.p)*Math.exp(-Math.max(o.p[2],0)/7)];
  const Q=rot(o.q),fr=t>HOLDT?calmT(t):null,X=fr?fr.X:Q(1,0,0),Y=fr?fr.Y:Q(0,1,0),Z=fr?fr.Z:Q(0,0,1),small=ss(2.55,3.6,t),sw=lerp(SC,8.5,small),sc=sw*SIZE,up=lerp(ARM0,.367,small)*sw,cm=add(add(at,[0,0,1],up),Z,-ARM0*(sw-sc)),loc=(x,y,z)=>add(add(add(cm,X,x*sc),Y,y*sc),Z,(z-.305)*sc);
  const G=[],seg=(a,b,c,al,wd)=>G.push(...a,...b,...c,al,wd),flush=()=>{if(!G.length)return;com(Pg);gl.bindVertexArray(vG);gl.bindBuffer(gl.ARRAY_BUFFER,bG);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(G),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,6,G.length/11);G.length=0};
  const project=v=>{const d=add(v,CAM,-1),z=-dot(W,d);return[(org[0]+foc*dot(R,d)/z)/dpr,h-(org[1]+foc*dot(U,d)/z)/dpr]};
  if(night<1)scene(com);
  // 1. light, summed in high range
  const A=target('a',Wd,Hd);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,Wd,Hd);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  let u,go=ss(.2,.78,p);if(go>0){u=com(Pf);gl.bindVertexArray(vF);const lw=Math.max(.26*fs,.9*dpr);gl.uniform1f(u.lw,lw);gl.uniform1f(u.go,go);gl.uniform1f(u.rise,rise);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,eTex);gl.uniform1i(u.E,3);gl.drawArraysInstanced(gl.TRIANGLES,0,6,nF)}
  if(t>0){u=com(Ps);gl.bindVertexArray(vS);for(let m=0;m<3;m++){gl.uniform1i(u.m,m);gl.drawElements(gl.TRIANGLES,nIdx,gl.UNSIGNED_INT,0)}
    u=com(Pc);gl.bindVertexArray(vE);const lw=Math.max(.26*fs,1.1*dpr);gl.uniform1f(u.lw,lw);for(let m=0;m<4;m++){gl.uniform1i(u.kind,m);gl.drawArraysInstanced(gl.TRIANGLES,0,6,NF-1)}}
  const lit=ss(.012,.045,p),on=(o.m[0]+o.m[1]+o.m[2])/3*lit;for(let m=0;m<3;m++)if(o.m[m]*lit>.05){const a=m*2*Math.PI/3,L0=(.46+.06*s_(p*9000+m*2))*o.m[m]*lit,a0=loc(.0254*c_(a),.0254*s_(a),-.036),over=Math.max(Math.abs(a0[0]),Math.abs(a0[1]))<.27*BIG,room=(a0[2]-(over?DECK:0))/Math.max(Z[2],.2)/sc,L=Math.min(L0,Math.max(room,.004)),hit=1-L/L0;
    for(let i=0;i<9;i++){const f=i/9*L/L0,g=(i+1)/9*L/L0,k=(1-f)**1.3;seg(loc(.0254*c_(a),.0254*s_(a),-.036-L0*f),loc(.0254*c_(a),.0254*s_(a),-.036-L0*g),[1.6*(1-f*.4),(.95-.62*f)*(1-f*.3),.42*(1-f)**2],1.5*k*Math.min(1,L/L0*3+.25),Math.max(.027*sc*sp*dpr*(1.1-.7*f),3))}
    if(hit>.02&&a0[2]<.6*BIG){const b=add(a0,Z,-L*sc);b[2]=(over?DECK:0)+.15;for(let i=0;i<9;i++){const g=i*.698+m+.35*s_(p*7000+i*5+m),l=(.022+.034*hit*(1+.4*s_(p*8000+i*3)))*sc,e=[b[0]+c_(g)*l,b[1]+s_(g)*l,b[2]+.03*sc*hit];seg(b,e,[1.5,.70,.24],.20*hit*o.m[m]*lit,Math.max(.034*sc*sp*dpr,4))}}}flush();
  // 2. glow
  gl.disable(gl.BLEND);gl.bindVertexArray(vE);const w4=Math.max(Wd>>2,1),h4=Math.max(Hd>>2,1),r=Math.max(fs*4.5/4/2.6,.6);u=Pb.u;gl.useProgram(Pb.p);gl.uniform1i(u.A,0);gl.viewport(0,0,w4,h4);
  for(const[n,s,x,y]of[['b',A.t,r/w4,0],['d',null,0,r/h4]]){const T=target(n,w4,h4);gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s||FB.b.t);gl.uniform2f(u.d,x,y);gl.drawArrays(gl.TRIANGLES,0,3)}
  // smoke at half size, behind the flower
  const puffs=(L,w,h,k)=>{const u=com(Pq),o2=org.map(v=>v*k);gl.uniform2f(u.res,w,h);gl.uniform2fv(u.org,o2);gl.uniform1f(u.foc,foc*k);gl.uniform3fv(u.sun,SUN);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);L.sort((a,b)=>dot(a,W)-dot(b,W));gl.bindVertexArray(vQ);gl.bindBuffer(gl.ARRAY_BUFFER,bQ);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(L.flat()),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,6,L.length);gl.disable(gl.BLEND)};
  const S2=target('m',Math.max(Wd>>1,1),Math.max(Hd>>1,1),[gl.RGBA8,gl.UNSIGNED_BYTE]),cloud=smoke(t,lit,night,on,false);gl.bindFramebuffer(gl.FRAMEBUFFER,S2.f);gl.viewport(0,0,S2.w,S2.h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);if(cloud.length)puffs(cloud,S2.w,S2.h,S2.w/Wd);
  const HL=target('h',S2.w,S2.h);if(night>.15){const key=[Wd,Hd,view,night,rise,sp].join();if(key!==hills){hills=key;gl.bindFramebuffer(gl.FRAMEBUFFER,HL.f);u=com(Ph);gl.uniform2f(u.res,HL.w,HL.h);gl.uniform2fv(u.org,org.map(v=>v*HL.w/Wd));gl.uniform1f(u.foc,foc*HL.w/Wd);gl.uniform1f(u.night,night);gl.uniform1f(u.rise,rise);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,eTex);gl.uniform1i(u.E,1);gl.bindVertexArray(vE);gl.drawArrays(gl.TRIANGLES,0,3)}}
  // 3. ground and tone; the rocket's shadow falls on the field
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,Wd,Hd);u=com(Pt);[[A.t,u.A],[FB.d.t,u.B],[night<1?FB.s.t:A.t,u.P],[S2.t,u.S],[HL.t,u.N]].forEach(([t,l],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(l,i)});
  const sun=SUN,drop=v=>add(v,sun,-Math.max(v[2],0)/sun[2]),a=drop(loc(0,0,-.03)),b=drop(loc(0,0,.86)),gone=ss(T2,T2+.07,p),al=1-gone;
  gl.uniform3f(u.sa,a[0],a[1],al*(1-ss(30,95,o.p[2])*.6));gl.uniform3f(u.sb,b[0],b[1],0);gl.uniform1f(u.sr,Math.max(.045*sc,.5)*(1+o.p[2]*.012));gl.uniform1f(u.night,night);gl.uniform1f(u.inv,1/amp);gl.uniform1f(u.glow,on*Math.exp(-o.p[2]/14)*.5);gl.drawArrays(gl.TRIANGLES,0,3);
  // 4. rocket, parachute, descent path
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(t>TF){let c=null;const e=Math.min(t,LAND);for(let i=0,s=TF;s<=e;s+=.35,i++){const v=state(s),d=add(v.p,[0,0,1],.367*8.5+rise*relief(v.p)*Math.exp(-Math.max(v.p[2],0)/7));if(c&&i%2)seg(c,d,[1,1,1],.5,1.3*dpr);c=d}}
  // the roll, drawn as an arc around the body from where it pointed at liftoff to where it points now
  const arc=ss(.8,.95,t)*(1-ss(1.5,1.75,t)),ring=side=>{const a1=turned(t)*Math.PI/180,rr=.23,zz=.44,P=g=>loc(rr*c_(g-a1),rr*s_(g-a1),zz),put=(a,b,c,al,wd)=>{const m=add(P((a+b)/2),loc(0,0,zz),-1);if((dot(m,W)>0)===side)seg(P(a),P(b),c,al*arc,wd*dpr)};
    for(let i=0;i<48;i++)put(i/48*2*Math.PI,(i+1)/48*2*Math.PI,[.8,.8,.8],.5,1.3);const n=Math.max(1,Math.ceil(Math.abs(a1)*14));for(let i=0;i<n;i++)put(a1*i/n,a1*(i+1)/n,[1,.27,.06],1,6.5);
    for(const[g,c,wd]of[[0,[1,1,1],2.2],[a1,[1,.27,.06],3.6]]){const e=P(g),b=loc(.05*c_(g-a1),.05*s_(g-a1),zz);if((dot(add(e,b,-1),W)>0)===side)seg(b,e,c,arc,wd*dpr)}flush()};
  if(arc>0)ring(false);{const d=project(loc(0,0,.44));deg.textContent=`Rolled ${Math.max(0,turned(t)).toFixed(0)}°`;mark.style.opacity=arc;mark.style.transform=`translate(${Math.min(d[0]+(.23*sc*sp+14),w-142)}px,${d[1]+(wide?0:.13*sc*sp+16)}px) translate(0,-50%)`}
  // nose, cord, lines: the cord leaves the open nose, the eight lines leave a knot on it
  const swing=ss(NOSE-.16,NOSE+.05,t)*.98,out=ss(NOSE-.02,NOSE+.13,t),op=fill(t),tight=1-.55*slack(t),nose=loc(.036,0,.72),D=fr?fr.D:Z,far=(a,q=nose)=>add(q,D,a*sc),knot=.73*out*tight,cc=[.86,.86,.86];
  if(out>0&&al>0){if(Math.abs(puff-op)>1e-3){puff=op;canopy(op);gl.bindBuffer(gl.ARRAY_BUFFER,bD);gl.bufferSubData(gl.ARRAY_BUFFER,0,DB)}}
  const hz=knot+Math.sqrt(Math.max(LINE*LINE-hem[0]*hem[0],.01))*out*tight,top=hz-hem[1]*out,DX=(()=>{const a=add(X,D,-dot(X,D)),l=Math.hypot(...a);return l>.05?a.map(v=>v/l):add(Y,D,-dot(Y,D))})(),DY=[D[1]*DX[2]-D[2]*DX[1],D[2]*DX[0]-D[0]*DX[2],D[0]*DX[1]-D[1]*DX[0]];
  if(out>0&&al>0){seg(nose,far(knot),[.55,.56,.58],.9*al,1.2*dpr);for(let i=0;i<8;i++){const g=i*Math.PI/4,h=hem[0]*out;seg(far(knot),add(add(far(hz),DX,h*c_(g)*sc),DY,h*s_(g)*sc),cc,.85*al,Math.max(1.1*dpr,.012*sc*sp*dpr))}}flush();
  if(al>0){gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
    if(o.p[2]<HOLD*2&&t<2){u=com(Pp);gl.uniform1i(u.sunv,2);gl.uniform1i(u.M,3);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,mTex);gl.colorMask(false,false,false,false);gl.bindVertexArray(vB);gl.drawArrays(gl.TRIANGLES,0,nB);gl.colorMask(true,true,true,true)}
    u=com(Pr);for(const[n,v]of[['X',X],['Y',Y],['Z',Z],['cm',cm],['sun',sun]])gl.uniform3fv(u[n],v);gl.uniform1f(u.sc,sc);gl.uniform1f(u.al,al);gl.uniform1f(u.night,night);gl.uniform1f(u.fire,on);gl.bindVertexArray(vR);gl.drawArrays(gl.TRIANGLES,0,nR-SHB-SHG);
    // each shell turns on its hinge at the rim of the body, as the double four-bar linkage opens them, then comes off and falls away (SHED)
    const shed=calmT(Math.min(NOSE+SHED,LAND)),off=Math.max(0,t-NOSE-SHED),left=1-ss(1.2,1.9,off);if(left>0)
    for(const[g,from,n]of[[GREY+Math.PI,nR-SHB-SHG,SHB],[GREY,nR-SHG,SHG]]){const e=add(X.map(v=>v*c_(g)),Y,s_(g)),f=add(X.map(v=>v*-s_(g)),Y,c_(g)),sw2=swing+off*(n===SHG?4.6:3.1),c=c_(sw2),k=s_(sw2),ze=off?shed.Z:Z,fe=off?add(shed.X.map(v=>v*-s_(g)),shed.Y,c_(g)):f,ee=off?add(shed.X.map(v=>v*c_(g)),shed.Y,s_(g)):e,e2=add(ee.map(v=>v*c),ze,-k),z2=add(ze.map(v=>v*c),ee,k),X2=add(e2.map(v=>v*c_(g)),fe,-s_(g)),Y2=add(e2.map(v=>v*s_(g)),fe,c_(g)),P=[.036,.714-.305],E0=off?add(shed.X.map(v=>v*c_(g)),shed.Y,s_(g)):e,pv=add(add(add(add(cm,e,P[0]*sc),E0,1.25*sc*(1-Math.exp(-off/.16))),off?add(Z.map(v=>v*(1-ss(0,.3,off))),shed.Z,ss(0,.3,off)):Z,P[1]*sc),[0,0,1],-(n===SHG?2.1:.8)*sc*(1-Math.exp(-off/.9)));gl.uniform1f(u.al,al*left);
      gl.uniform3fv(u.X,X2);gl.uniform3fv(u.Y,Y2);gl.uniform3fv(u.Z,z2);gl.uniform3fv(u.cm,add(add(pv,e2,-P[0]*sc),z2,-P[1]*sc));gl.drawArrays(gl.TRIANGLES,from,n)}
    gl.uniform1f(u.al,al);if(out>.01){gl.uniform1f(u.fire,0);gl.uniform1f(u.cloth,1);gl.uniform3fv(u.cm,far(top+.305*out));gl.uniform3fv(u.X,DX.map(v=>v*out));gl.uniform3fv(u.Y,DY.map(v=>v*out));gl.uniform3fv(u.Z,D.map(v=>v*out));gl.bindVertexArray(vD);gl.drawArrays(gl.TRIANGLES,0,DN);gl.uniform1f(u.cloth,0)}gl.disable(gl.DEPTH_TEST)}
  if(arc>0)ring(true);
  // the near side of the cloud passes in front of the tail
  if(t<1.3&&lit>0){const c=add(cm,Z,-ARM0*sc),L=smoke(t,lit,night,on,true).filter(a=>dot(a,W)>dot(c,W)+.5);for(const a of L)a[4]*=.8*(1-ss(.35,1.2,t));if(L.length)puffs(L,Wd,Hd,1)}
  // text
  for(const[el,te]of tags){const v=state(te),d=project(add(v.p,[0,0,1],te>9?1:ARM)),on=t>=te-.02;el.style.transform=`translate(${Math.min(d[0]+(te>9?14:te>3?(wide?96:62):wide?88:56),w-112)}px,${d[1]}px) translate(0,-50%)`;el.style.opacity=on&&(wide||te<9)?1:0}
  hud.t.textContent=t.toFixed(1)+' s';hud.z.textContent=Math.max(0,o.p[2]).toFixed(0)+' m';hud.v.textContent=(t>=LAND?0:o.v).toFixed(0)+' km/h';
  for(const e of steps){const a=+e.dataset.from,b=+e.dataset.to,f=.018,v=Math.min(a<=0?1:ss(a,a+f,p),b>=1?1:1-ss(b-f,b,p));e.style.opacity=v;e.style.visibility=v>.01?'visible':'hidden'}
}
// ---------- loop: runs only while the section is on screen
let seen=false,raf=0,last=0;const goal=()=>{const r=root.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-cv.clientHeight))};
// the drone circles by itself and moves on with the scroll; once the flower is complete it settles in front of it and only sways
let hold=null,rest=0,clock=0,fine=1,slow=0;
function fly(dt,dp){if(calm||hold||performance.now()<rest)return false;clock+=dt;const end=ss(.6,.8,pos),front=Math.round(turn/(2*Math.PI))*2*Math.PI+.2*s_(clock*.3);
  turn+=(1-end)*(.14*dt+Math.max(-.05,Math.min(.05,dp*5)))+end*clamp((front-turn)*(1-Math.exp(-dt*1.6)),-1.1*dt,1.1*dt);tilt*=1-end*Math.min(1,dt);return true}
function tick(n){raf=0;const lag=n-last,dt=Math.min(lag/1000,.05);last=n;
  // slow devices get fewer pixels
  if(lag<250){slow=slow*.95+lag*.05;if(slow>30&&fine>.55){fine*=.85;slow=16}}
  const d=fine*Math.min(devicePixelRatio||1,cv.clientWidth>1500?1.25:cv.clientWidth>800?1.5:2),w=Math.max(1,Math.round(cv.clientWidth*d)),h=Math.max(1,Math.round(cv.clientHeight*d));if(w!==Wd||h!==Hd){Wd=cv.width=w;Hd=cv.height=h;dpr=d;dirty=true}
  const g=goal(),was=pos;if(Math.abs(g-pos)>1e-5){pos=calm||Math.abs(g-pos)<2e-4?g:lerp(pos,g,1-Math.exp(-dt*9));dirty=true}if(fly(dt,pos-was))dirty=true;if(dirty){dirty=false;look();draw()}if(seen)raf=requestAnimationFrame(tick)}
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!raf)raf=requestAnimationFrame(tick)},{rootMargin:'20%'}).observe(root);
cv.addEventListener('webglcontextlost',()=>root.classList.add('no3d'));
// drag to steer the drone: it stays where it is left for a few seconds, then goes on
cv.style.touchAction='pan-y';cv.style.cursor='grab';
cv.addEventListener('pointerdown',e=>{hold=[e.clientX,e.clientY,turn,tilt];cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'});
cv.addEventListener('pointermove',e=>{if(!hold)return;turn=hold[2]-(e.clientX-hold[0])*.005;if(e.pointerType==='mouse')tilt=clamp(hold[3]+(e.clientY-hold[1])*.004,-.13,.4);look();dirty=true});
for(const e of['pointerup','pointercancel'])cv.addEventListener(e,()=>{if(hold)rest=performance.now()+4000;hold=null;cv.style.cursor='grab'});
// ---------- Launch button: scrolls through the flight by itself, any input stops it
let auto=0;const stop=()=>{cancelAnimationFrame(auto);auto=0};for(const e of['wheel','touchstart','keydown','pointerdown'])addEventListener(e,stop,{passive:true});
function play(){stop();const y0=scrollY+root.getBoundingClientRect().top,H=root.offsetHeight-cv.clientHeight,a=scrollY-y0>H*.95?0:clamp((scrollY-y0)/H),t0=performance.now();if(calm){scrollTo({top:y0+H,behavior:'instant'});return}
  const run=n=>{const f=a+(n-t0)/17000;scrollTo({top:y0+H*Math.min(f,1),behavior:'instant'});auto=f<1?requestAnimationFrame(run):0};auto=requestAnimationFrame(run)}
q('.go-launch')?.addEventListener('click',e=>{e.stopPropagation();setTimeout(play)});
theme();root.classList.add('ready');
return{play,theme,seek(p,a=turn,b=tilt){pos=p;turn=a;tilt=b;look();draw()}};
}
