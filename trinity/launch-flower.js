// Trinity launch opening. A fixed camera in the sky looks at the launch field; scrolling makes the
// rocket climb, and the light it leaves behind becomes the flower of the poster.
// Usage: mountLaunch(section, {assets:'assets/'})  -> {seek(0..1), play()}
export async function mountLaunch(root,{assets='assets/'}={}){
const q=s=>root.querySelector(s),cv=q('canvas'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!gl){root.classList.add('no3d');return null}
// ---------- constants from the poster: K = poster millimetres per metre; sway drawn x27.6, rays x240
const K=3.78,ARM=9.40317,RAY=6.08466,ARM0=.341,SC=ARM/ARM0,STEP=5.0043,NF=1400,NU=12;
const AZ=-60*Math.PI/180,EL=37*Math.PI/180,DIST=235,AIM=[2,0,45];
const lerp=(a,b,f)=>a+(b-a)*f,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s];
const s_=Math.sin,c_=Math.cos,R=[-s_(AZ),c_(AZ),0],U=[-s_(EL)*c_(AZ),-s_(EL)*s_(AZ),c_(EL)],W=[c_(EL)*c_(AZ),c_(EL)*s_(AZ),s_(EL)],FH=[-c_(AZ),-s_(AZ),0],CAM=add(AIM,W,DIST);
const get=(f,k)=>fetch(assets+f).then(r=>{if(!r.ok)throw Error(f+' '+r.status);return r[k]()});
const image=f=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=assets+f});
// F: poster flight, 0-6.3 s (time, position, attitude, motors, drawing weights). J: flight rebuilt from both videos, to landing.
const [F,J,mesh,fil,field]=await Promise.all([get('other/trinity-3d/trinity-flower-flight.json','json'),get('other/trinity-3d/trinity-trajectory.json','json'),get('other/trinity-3d/trinity-rocket.bin','arrayBuffer'),get('other/trinity-3d/trinity-descents.json','json'),image('other/trinity-3d/launch-field.webp')]);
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
// ---------- shaders
const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D D;uniform vec3 R,U,W,cam;uniform vec2 res,org;uniform float foc;
const float arm=${ARM},ray=${RAY};
vec4 T(int r,int i){return texelFetch(D,ivec2(i,r),0);}
vec3 axis(int i){return T(0,i).xyz+arm*(vec3(0,0,1)-T(1,i).xyz);}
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
precision highp float;precision highp int;in float t,u,on,bc,A,C;in vec3 nn;uniform float head,amp;uniform vec3 W;out vec4 o;
vec3 heat(float x){vec3 a=vec3(1.,.66,.26),b=vec3(1.,.50,.14),c=vec3(1.,.26,.12),d=vec3(.95,.08,.13),e=vec3(.66,.03,.10);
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
// free segments: flame, descent path, parachute cords
const VSEG=HEAD+`layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in vec4 col;layout(location=3)in float lw;out vec4 c;out float x,w;
void main(){int v=gl_VertexID;float e=v==1||v==2||v==4?1.:0.,s=v==2||v==4||v==5?1.:-1.;vec2 p=scr(a),q=scr(b),d=q-p;float l=length(d);d=l>1e-4?d/l:vec2(0,1);
x=s*(lw*.5+1.);w=lw;c=col;gl_Position=ndc(mix(p,q,e)+vec2(-d.y,d.x)*x);}`;
const FSEG=`#version 300 es
precision highp float;precision highp int;in vec4 c;in float x,w;uniform float amp;out vec4 o;void main(){float f=abs(x)/(w*.5+1.),a=w>4.?exp(-f*f*3.5)*(1.-f):clamp(w*.5+.5-abs(x),0.,1.);a*=c.a;o=vec4(c.rgb*a*amp,a);}`;
// descents of the control algorithm, lying on the ground
const VFIL=HEAD+`layout(location=0)in vec4 ab;layout(location=1)in vec3 k;uniform float lw,go;uniform vec3 Fh;out vec4 c;out float x;
void main(){int v=gl_VertexID;float e=v==1||v==2||v==4?1.:0.,s=v==2||v==4||v==5?1.:-1.;vec3 Rh=vec3(R.xy,0.);
vec2 p=scr(Rh*ab.x+Fh*ab.y),q=scr(Rh*ab.z+Fh*ab.w),d=q-p;float l=length(d);d=l>1e-4?d/l:vec2(0,1);x=s*(lw*.5+1.);gl_Position=ndc(mix(p,q,e)+vec2(-d.y,d.x)*x);
float u=mix(k.x,k.y,e),r=length(mix(ab.xy,ab.zw,e)),h=go*1.15;float f=smoothstep(h,h-.12,u)*smoothstep(135.,60.,r);
c=vec4(mix(vec3(.30,.31,.33)*.34,vec3(1.,.17,.07)*.42*(1.+1.2*exp(-r/9.)),k.z)*f*(1.+3.*exp(-abs(h-u)/.05)*step(go,.99)),1.);}`;
const FFIL=`#version 300 es
precision highp float;in vec4 c;in float x;uniform float lw,amp;out vec4 o;void main(){o=vec4(c.rgb*clamp(lw*.5+.5-abs(x),0.,1.)*amp,1.);}`;
const VROCK=HEAD+`layout(location=0)in vec3 a;layout(location=1)in vec3 n0;layout(location=2)in vec4 c0;uniform vec3 X,Y,Z,cm;uniform float sc;out vec3 n,c;
void main(){vec3 l=(a*32767./20000.-vec3(0,0,.305))*sc,p=cm+l.x*X+l.y*Y+l.z*Z;n=n0.x*X+n0.y*Y+n0.z*Z;c=c0.rgb;gl_Position=ndc(scr(p));gl_Position.z=(dep(p)-120.)/140.;}`;
const FROCK=`#version 300 es
precision highp float;in vec3 n,c;uniform vec3 W,sun;uniform float al,night,fire;uniform vec3 Z;out vec4 o;
void main(){vec3 m=normalize(n);float d=max(dot(m,sun),0.),f=pow(1.-abs(dot(m,W)),2.5),s=pow(max(dot(m,normalize(sun+W)),0.),40.);
vec3 day=c*c*(.42+1.25*d)*vec3(1.,.97,.92)+s*.16,ni=c*c*(.3+.8*d)+vec3(.62,.66,.72)*f*1.1+s*.2;vec3 k=mix(day,ni,night)+vec3(1.,.42,.12)*fire*max(-dot(m,Z),0.)*.5;
o=vec4(sqrt(k),1.)*al;}`;
const VQ=`#version 300 es
out vec2 v;void main(){v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(v*2.-1.,0,1);}`;
const FBLUR=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D A;uniform vec2 d;out vec4 o;void main(){vec4 s=vec4(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);s+=min(texture(A,v+d*float(i)),4.)*g;w+=g;}o=s/w;}`;
// ground (launch field by day, cost surface of the control algorithm by night), then the light on top
const FTONE=`#version 300 es
precision highp float;in vec2 v;uniform sampler2D A,B,P;uniform vec3 R,U,W,cam,Fh,sa,sb;uniform vec2 res,org;uniform float foc,night,inv,sr,glow;out vec4 o;
const vec3 a_=vec3(.021031,-.013732,-.2975);const float TH=${-4.0506*Math.PI/180},GA=${2.8307*Math.PI/180},CA=${c_(-116.01606*Math.PI/180)},SA=${s_(-116.01606*Math.PI/180)};
float silk(vec2 p){float t=p.x*CA+p.y*SA+TH,g=-p.x*SA+p.y*CA+GA;vec3 u0=vec3(sin(GA),-sin(TH)*cos(GA),cos(TH)*cos(GA)),u=vec3(sin(g),-sin(t)*cos(g),cos(t)*cos(g))-u0;
vec3 T=cross(a_,u),dt=cross(a_,vec3(0.,-cos(t)*cos(g),-sin(t)*cos(g))),dg=cross(a_,vec3(cos(g),sin(t)*sin(g),-cos(t)*sin(g)));vec2 h=41.568*vec2(dot(T,dt),dot(T,dg));
vec3 n=normalize(vec3(-(h.x*CA-h.y*SA),-(h.x*SA+h.y*CA),1.));float k=max(dot(n,vec3(-.5367,.1328,.8339)),0.),f=max(1.+n.y*.588-n.z*.809,0.);return (4.08+39.5*pow(k,1.732)+11.66*pow(f,2.07))/255.;}
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),1e-4),0.,1.));}
void main(){vec2 s=(v*res-org)/foc;vec3 r=normalize(R*s.x+U*s.y-W);vec3 bg=vec3(0.);
if(r.z<-.02){float k=-cam.z/r.z;vec2 p=(cam+r*k).xy;float d=length(p);
 vec3 f=texture(P,vec2(.5+p.x/280.,.5-p.y/280.)).rgb;f=pow(f,vec3(1.12))*1.12;f*=smoothstep(139.,84.,d);
 float sh=smoothstep(sr*1.5,sr*.55,seg(p,sa.xy,sb.xy))*sa.z;f*=1.-.62*sh;
 float g=silk(vec2(dot(p,R.xy),dot(p,Fh.xy))/23.464)*smoothstep(250.,70.,d);
 bg=mix(f*mix(vec3(1.),vec3(.35,.42,.62),min(night*1.6,1.)),vec3(g),smoothstep(.15,1.,night));
 bg+=f*vec3(1.,.5,.2)*glow*exp(-d*d/160.)*(1.-night);}
vec3 im=(texture(A,v).rgb+texture(B,v).rgb*.30)*inv;float L=max(im.r,max(im.g,im.b));bg*=1.-mix(.86,.5,night)*clamp(L*1.6,0.,1.);
im=im/max(L,1e-5)*pow(1.-exp(-L*1.35),.93);float gr=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
o=vec4(bg+(1.-bg)*clamp(im,0.,1.)+gr/255.,1.);}`;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}};
const Ps=prog(VSHEET,FSHEET),Pc=prog(VCURVE,FCURVE),Pg=prog(VSEG,FSEG),Pf=prog(VFIL,FFIL),Pr=prog(VROCK,FROCK),Pb=prog(VQ,FBLUR),Pt=prog(VQ,FTONE);
// ---------- buffers
const par=(a,b=a)=>{for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,a],[gl.TEXTURE_MAG_FILTER,b],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)};
const hdr=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')?[gl.RGBA16F,gl.HALF_FLOAT]:[gl.RGBA8,gl.UNSIGNED_BYTE],amp=hdr[0]===gl.RGBA8?.3:1;
const TX=new Float32Array(N*24);F.forEach((a,i)=>{const put=(r,v)=>TX.set(v,(r*N+i)*4),Q=rot(a.slice(4,8));put(0,[a[1],a[2],a[3],a[0]]);put(1,[...Q(0,0,1),a[11]]);for(let m=0;m<3;m++){const k=m*2*Math.PI/3;put(2+m,[...Q(c_(k),s_(k),0),a[8+m]])}put(5,[a[12],a[14],a[13],a[15]])});
const dTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,N,6,0,gl.RGBA,gl.FLOAT,TX);par(gl.NEAREST);
const pTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,pTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,field);gl.generateMipmap(gl.TEXTURE_2D);par(gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameteri(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);
const buf=(d,t=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);if(d)gl.bufferData(t,d,gl.STATIC_DRAW);return b},vao=()=>{const a=gl.createVertexArray();gl.bindVertexArray(a);return a};
const attr=(l,n,t,nz,st,o,dv=0)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,t,nz,st,o);gl.vertexAttribDivisor(l,dv)};
const vE=vao(),vS=vao(),I=new Uint32Array((NF-1)*NU*6);let k=0;for(let i=0;i<NF-1;i++)for(let j=0;j<NU;j++){const a=i*(NU+1)+j,b=a+NU+1;I.set([a,b,a+1,a+1,b,b+1],k);k+=6}buf(I,gl.ELEMENT_ARRAY_BUFFER);const nIdx=k;
const vG=vao(),bG=buf();attr(0,3,gl.FLOAT,false,44,0,1);attr(1,3,gl.FLOAT,false,44,12,1);attr(2,4,gl.FLOAT,false,44,24,1);attr(3,1,gl.FLOAT,false,44,40,1);
const vF=vao(),fd=[];for(const p of fil)for(let i=0;i<25;i++)fd.push(p[1+i*2],p[2+i*2],p[3+i*2],p[4+i*2],i/25,(i+1)/25,p[0]);buf(new Float32Array(fd));attr(0,4,gl.FLOAT,false,28,0,1);attr(1,3,gl.FLOAT,false,28,16,1);const nF=fd.length/7;
const solid=()=>{attr(0,3,gl.SHORT,true,16,0);attr(1,3,gl.BYTE,true,16,8);attr(2,4,gl.UNSIGNED_BYTE,true,16,12)};
const vR=vao();buf(mesh);solid();const nR=mesh.byteLength/16;
// parachute: a dome in the same vertex format, in rocket metres (kept close to the nose so it fits the frame)
const CH=1.2,cr=.42,dome=[];for(let i=0;i<6;i++)for(let j=0;j<24;j++){const v=(a,b)=>{const h=a/6*Math.PI/2,w=b/24*2*Math.PI,x=c_(w)*c_(h),y=s_(w)*c_(h),z=s_(h);return[x*cr,y*cr,CH+z*cr*.7,x,y,z,j%4<2?245:206]};for(const[a,b]of[[i,j],[i,j+1],[i+1,j],[i+1,j],[i,j+1],[i+1,j+1]])dome.push(v(a,b))}
const DB=new ArrayBuffer(dome.length*16),dv=new DataView(DB);dome.forEach((d,i)=>{for(let j=0;j<3;j++){dv.setInt16(i*16+j*2,d[j]*20000,true);dv.setInt8(i*16+8+j,d[3+j]*127);dv.setUint8(i*16+12+j,d[6])}});const vD=vao();buf(DB);solid();gl.bindVertexArray(null);
const FB={};function target(n,w,h){let o=FB[n];if(o&&o.w===w&&o.h===h)return o;if(o){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f)}const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,hdr[0],w,h,0,gl.RGBA,hdr[1],null);par(gl.LINEAR);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return FB[n]={t,f,w,h}}

// ---------- scroll position -> flight time
const T0=.05,T1=.66,T2=.84,TF=4.35;
const time=p=>p<T0?0:p<T1?TF*Math.pow((p-T0)/(T1-T0),.94):p<T2?TF+(LAND-TF)*Math.pow((p-T1)/(T2-T1),1.5):LAND;
let Wd=1,Hd=1,dpr=1,pos=0,dirty=true;
const tags=[['.t-out',2.34],['.t-top',3.6],['.t-land',LAND]].map(([s,t])=>[q(s),t]),hud={t:q('.h-t'),z:q('.h-z'),v:q('.h-v')},steps=[...root.querySelectorAll('[data-from]')];
function draw(){
  const p=pos,t=time(p),o=state(t),night=ss(.2,.6,p),wide=Wd/dpr>800,h=Hd/dpr,w=Wd/dpr;
  const sp=wide?Math.min(h/112,w/118):Math.min(h/160,w/62),foc=sp*DIST*dpr,org=[Wd*(wide?.62:.5),Hd*(wide?.455:.58)],fs=sp*dpr/K; // sp: px per metre at the pad
  const com=P=>{gl.useProgram(P.p);const u=P.u;gl.activeTexture(gl.TEXTURE0);if(u.D){gl.bindTexture(gl.TEXTURE_2D,dTex);gl.uniform1i(u.D,0)}for(const[n,v]of[['R',R],['U',U],['W',W],['cam',CAM],['Fh',FH]])if(u[n])gl.uniform3fv(u[n],v);if(u.res)gl.uniform2f(u.res,Wd,Hd);if(u.org)gl.uniform2fv(u.org,org);if(u.foc)gl.uniform1f(u.foc,foc);if(u.head)gl.uniform1f(u.head,t);if(u.amp)gl.uniform1f(u.amp,amp);return u};
  const Q=rot(o.q),X=Q(1,0,0),Y=Q(0,1,0),Z=Q(0,0,1),small=ss(4.1,6.5,t),sc=lerp(SC,8.5,small),up=lerp(ARM0*sc,.367*sc,small),cm=add(o.p,[0,0,1],up),loc=(x,y,z)=>add(add(add(cm,X,x*sc),Y,y*sc),Z,(z-.305)*sc);
  const G=[],seg=(a,b,c,al,wd)=>G.push(...a,...b,...c,al,wd),flush=()=>{if(!G.length)return;com(Pg);gl.bindVertexArray(vG);gl.bindBuffer(gl.ARRAY_BUFFER,bG);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(G),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,6,G.length/11);G.length=0};
  const project=v=>{const d=add(v,CAM,-1),z=-dot(W,d);return[(org[0]+foc*dot(R,d)/z)/dpr,h-(org[1]+foc*dot(U,d)/z)/dpr]};
  // 1. light, summed in high range
  const A=target('a',Wd,Hd);gl.bindFramebuffer(gl.FRAMEBUFFER,A.f);gl.viewport(0,0,Wd,Hd);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  let u,go=ss(.2,.78,p);if(go>0){u=com(Pf);gl.bindVertexArray(vF);const lw=Math.max(.26*fs,.9*dpr);gl.uniform1f(u.lw,lw);gl.uniform1f(u.go,go);gl.drawArraysInstanced(gl.TRIANGLES,0,6,nF)}
  if(t>0){u=com(Ps);gl.bindVertexArray(vS);for(let m=0;m<3;m++){gl.uniform1i(u.m,m);gl.drawElements(gl.TRIANGLES,nIdx,gl.UNSIGNED_INT,0)}
    u=com(Pc);gl.bindVertexArray(vE);const lw=Math.max(.26*fs,1.1*dpr);gl.uniform1f(u.lw,lw);for(let m=0;m<4;m++){gl.uniform1i(u.kind,m);gl.drawArraysInstanced(gl.TRIANGLES,0,6,NF-1)}}
  const lit=ss(.012,.045,p),on=(o.m[0]+o.m[1]+o.m[2])/3*lit;for(let m=0;m<3;m++)if(o.m[m]*lit>.05){const a=m*2*Math.PI/3,L=(.46+.06*s_(p*9000+m*2))*o.m[m]*lit;for(let i=0;i<9;i++){const f=i/9,g=(i+1)/9;seg(loc(.0254*c_(a),.0254*s_(a),-.06-L*f),loc(.0254*c_(a),.0254*s_(a),-.06-L*g),[1.6*(1-f*.4),(.95-.62*f)*(1-f*.3),.42*(1-f)**2],1.5*(1-f)**1.3,Math.max(.034*sc*sp*dpr*(1.1-.7*f),3))}}flush();
  // 2. glow
  gl.disable(gl.BLEND);gl.bindVertexArray(vE);const w4=Math.max(Wd>>2,1),h4=Math.max(Hd>>2,1),r=Math.max(fs*4.5/4/2.6,.6);u=Pb.u;gl.useProgram(Pb.p);gl.uniform1i(u.A,0);gl.viewport(0,0,w4,h4);
  for(const[n,s,x,y]of[['b',A.t,r/w4,0],['d',null,0,r/h4]]){const T=target(n,w4,h4);gl.bindFramebuffer(gl.FRAMEBUFFER,T.f);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,s||FB.b.t);gl.uniform2f(u.d,x,y);gl.drawArrays(gl.TRIANGLES,0,3)}
  // 3. ground and tone; the rocket's shadow falls on the field
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,Wd,Hd);u=com(Pt);[[A.t,u.A],[FB.d.t,u.B],[pTex,u.P]].forEach(([t,l],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(l,i)});
  const sun=[-.45,-.42,.788],drop=v=>add(v,sun,-Math.max(v[2],0)/sun[2]),a=drop(loc(0,0,-.03)),b=drop(loc(0,0,.86)),gone=ss(T2,T2+.07,p),al=1-gone;
  gl.uniform3f(u.sa,a[0],a[1],al*(1-ss(30,95,o.p[2])*.6));gl.uniform3f(u.sb,b[0],b[1],0);gl.uniform1f(u.sr,Math.max(.045*sc,.5)*(1+o.p[2]*.012));gl.uniform1f(u.night,night);gl.uniform1f(u.inv,1/amp);gl.uniform1f(u.glow,on*Math.exp(-o.p[2]/14)*.9);gl.drawArrays(gl.TRIANGLES,0,3);
  // 4. rocket, parachute, descent path
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(t>TF){let c=null;const e=Math.min(t,LAND);for(let i=0,s=TF;s<=e;s+=.35,i++){const v=state(s),d=add(v.p,[0,0,1],lerp(ARM,.367*8.5,ss(4.1,6.5,s)));if(c&&i%2)seg(c,d,[1,1,1],.5,1.3*dpr);c=d}}
  const open=ss(4.3,5.2,t)*al;if(open>0)for(let i=0;i<8;i++){const g=i*Math.PI/4;seg(loc(0,0,.86),loc(cr*c_(g)*open,cr*s_(g)*open,CH),[1,1,1],.55*open,dpr)}flush();
  if(al>0){gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);u=com(Pr);for(const[n,v]of[['X',X],['Y',Y],['Z',Z],['cm',cm],['sun',sun]])gl.uniform3fv(u[n],v);gl.uniform1f(u.sc,sc);gl.uniform1f(u.al,al);gl.uniform1f(u.night,night);gl.uniform1f(u.fire,on);gl.bindVertexArray(vR);gl.drawArrays(gl.TRIANGLES,0,nR);
    if(open>.01){gl.uniform1f(u.fire,0);gl.uniform3fv(u.X,X.map(v=>v*open));gl.uniform3fv(u.Y,Y.map(v=>v*open));gl.bindVertexArray(vD);gl.drawArrays(gl.TRIANGLES,0,dome.length)}gl.disable(gl.DEPTH_TEST)}
  // text
  for(const[el,te]of tags){const v=state(te),d=project(add(v.p,[0,0,1],te>9?1:ARM)),on=t>=te-.02;el.style.transform=`translate(${Math.min(d[0]+(te>9?14:te>3?(wide?96:62):wide?88:56),w-112)}px,${d[1]}px) translate(0,-50%)`;el.style.opacity=on&&(wide||te<9)?1:0}
  hud.t.textContent=t.toFixed(1)+' s';hud.z.textContent=Math.max(0,o.p[2]).toFixed(0)+' m';hud.v.textContent=(t>=LAND?0:o.v).toFixed(0)+' km/h';
  for(const e of steps){const a=+e.dataset.from,b=+e.dataset.to,f=.018,v=Math.min(a<=0?1:ss(a,a+f,p),b>=1?1:1-ss(b-f,b,p));e.style.opacity=v;e.style.visibility=v>.01?'visible':'hidden'}
}
// ---------- loop: runs only while the section is on screen
let seen=false,raf=0,last=0;const goal=()=>{const r=root.getBoundingClientRect();return clamp(-r.top/Math.max(1,r.height-cv.clientHeight))};
function tick(n){raf=0;const dt=Math.min((n-last)/1000,.05);last=n;const d=Math.min(devicePixelRatio||1,cv.clientWidth>1500?1.25:cv.clientWidth>800?1.5:2),w=Math.max(1,Math.round(cv.clientWidth*d)),h=Math.max(1,Math.round(cv.clientHeight*d));if(w!==Wd||h!==Hd){Wd=cv.width=w;Hd=cv.height=h;dpr=d;dirty=true}
  const g=goal();if(Math.abs(g-pos)>1e-5){pos=calm||Math.abs(g-pos)<2e-4?g:lerp(pos,g,1-Math.exp(-dt*9));dirty=true}if(dirty){dirty=false;draw()}if(seen)raf=requestAnimationFrame(tick)}
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!raf)raf=requestAnimationFrame(tick)},{rootMargin:'20%'}).observe(root);
cv.addEventListener('webglcontextlost',()=>root.classList.add('no3d'));
// ---------- Launch button: scrolls through the flight by itself, any input stops it
let auto=0;const stop=()=>{cancelAnimationFrame(auto);auto=0};for(const e of['wheel','touchstart','keydown','pointerdown'])addEventListener(e,stop,{passive:true});
function play(){stop();const y0=scrollY+root.getBoundingClientRect().top,H=root.offsetHeight-cv.clientHeight,a=scrollY-y0>H*.95?0:clamp((scrollY-y0)/H),t0=performance.now();if(calm){scrollTo({top:y0+H,behavior:'instant'});return}
  const run=n=>{const f=a+(n-t0)/17000;scrollTo({top:y0+H*Math.min(f,1),behavior:'instant'});auto=f<1?requestAnimationFrame(run):0};auto=requestAnimationFrame(run)}
q('.go-launch')?.addEventListener('click',e=>{e.stopPropagation();setTimeout(play)});
root.classList.add('ready');
return{play,seek(p){pos=p;draw()}};
}
