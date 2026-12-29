// Drawing layer of the reel: line drawings of the CAD parts, glowing lines, ribbons.
// Everything is placed in the reel's own frame, 720 x 972 units; `view` maps it to the canvas.
const HEAD=`#version 300 es
precision highp float;precision highp int;
uniform vec4 uV;uniform vec2 uS;uniform mat3 uR;uniform vec3 uT;uniform vec4 uC;uniform float uZ; // view(ox,oy,scale) size rot target cam(cx,cy,scale,k)
vec3 cam(vec3 p){return uR*(p-uT);}
vec4 clip(vec3 q){float w=1.-q.z*uC.w;vec2 p=(uC.xy*w+vec2(q.x,-q.y)*uC.z)*uV.z+uV.xy*w;return vec4(p.x/uS.x*2.-w,w-p.y/uS.y*2.,-q.z*uZ,w);}
vec4 flat2(vec2 r){vec2 p=r*uV.z+uV.xy;return vec4(p.x/uS.x*2.-1.,1.-p.y/uS.y*2.,0,1);}
`,PART=`uniform mat4 uM[30];uniform highp sampler2D uP;uniform float uQ;
vec4 st(int i,int r){return texelFetch(uP,ivec2(i,r),0);}
`;
const TRI_V=HEAD+PART+`layout(location=0)in vec3 p;layout(location=1)in uint id;out vec4 c;void main(){int i=int(id);vec4 m=st(i,2);c=st(i,1);gl_Position=clip(cam((uM[int(m.x*255.+.5)]*vec4(p*uQ,1)).xyz));}`;
const TRI_F=`#version 300 es
precision mediump float;in vec4 c;out vec4 o;void main(){o=vec4(c.rgb*c.a,c.a);}`;
const LIN_V=HEAD+PART+`layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in uint id;layout(location=3)in vec4 na;layout(location=4)in vec4 nb;
uniform float uH,uW,uO;out vec4 c;out float d;out float hw;
void main(){int i=int(id);vec4 m=st(i,2),k=st(i,0);mat4 M=uM[int(m.x*255.+.5)];vec3 A=cam((M*vec4(a*uQ,1)).xyz),B=cam((M*vec4(b*uQ,1)).xyz);
 bool edge=na.w>.5;gl_Position=vec4(2,2,2,1);c=vec4(0);d=0.;hw=1.;
 if(edge){vec3 v=vec3(0,0,1)-(A+B)*.5*uC.w;if(dot(uR*mat3(M)*na.xyz,v)*dot(uR*mat3(M)*nb.xyz,v)>2e-6)return;}
 if(uO>1.5&&!edge)return;float al=k.a*(edge&&uO!=1.?1.:m.y)*uH;if(al<.01)return;
 vec4 P=clip(A),Q=clip(B);if(P.w<.05||Q.w<.05)return;vec2 u=(Q.xy/Q.w-P.xy/P.w)*uS*.5;float L=length(u);u=L>1e-3?u/L:vec2(1,0);
 hw=uW*(edge?(uO>1.5?2.9:uO>.5?.8:1.25):.8)*m.z*2.;if(hw<.55){al*=mix(1.,hw/.55,.75);hw=.55;}float e=hw+.8;vec2 n=vec2(-u.y,u.x);float s=(gl_VertexID&1)==0?-1.:1.;bool end=gl_VertexID>1;vec4 X=end?Q:P;
 X.xy+=(n*s*e+u*(end?.4:-.4))/uS*2.*X.w;d=s*e;c=vec4(k.rgb,al);gl_Position=X;}`;
const LIN_F=`#version 300 es
precision mediump float;in vec4 c;in float d,hw;out vec4 o;void main(){float a=c.a*clamp(hw+.5-abs(d),0.,1.);o=vec4(c.rgb*a,a);}`;
const GLO_V=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 ca;layout(location=3)in vec4 cb;layout(location=4)in vec4 g;
uniform vec2 uK,uF;out vec4 c;out vec2 q;flat out vec4 G;flat out vec3 L;
void main(){vec4 P=a.w>.5?flat2(a.xy):clip(cam(a.xyz)),Q=a.w>.5?flat2(b.xy):clip(cam(b.xyz));gl_Position=vec4(2,2,2,1);const float N=.06;if(P.w<N&&Q.w<N)return;if(P.w<N)P=mix(P,Q,(N-P.w)/(Q.w-P.w));else if(Q.w<N)Q=mix(Q,P,(N-Q.w)/(P.w-Q.w));P/=P.w;Q/=Q.w;
 vec2 u=(Q.xy-P.xy)*uS*.5;float l=length(u);u=l>1e-3?u/l:vec2(1,0);G=vec4(g.x>0.?max(g.x*uV.z,.5):.001,max(g.y*uV.z,1.),g.z,g.w);float w2=a.w<.5&&b.w>0.?max(b.w*uV.z,.5):G.x;L=vec3(l,w2,max(G.y+(w2-G.x)*1.6,1.));float e=max(G.x,w2)+max(G.y,L.z)*2.2+1.;vec2 n=vec2(-u.y,u.x);float s=(gl_VertexID&1)==0?-1.:1.;bool end=gl_VertexID>1;
 q=vec2(end?l+e:-e,s*e);vec4 X=end?Q:P;X.xy+=(n*s*e+u*(end?e:-e))/uS*2.;c=end?cb:ca;c.a*=uK.y;if(uF.y>0.){float d=uF.x-((end?b.w:a.w)-1.);c.a*=clamp(d/uF.y+.5,0.,1.)*(1.+2.2*exp(-d*d/(uF.y*uF.y*4.)));}if(uK.x>.5)c.a*=uV.z*max(g.x,.5)/max(g.x*uV.z,.5);gl_Position=vec4(X.xy,0,1);}`; // lines that add up keep the same brightness at any size
const GLO_F=`#version 300 es
precision highp float;in vec4 c;in vec2 q;flat in vec4 G;flat in vec3 L;out vec4 o;
void main(){float d=length(vec2(max(max(-q.x,q.x-L.x),0.),q.y)),s=clamp(q.x/max(L.x,1e-3),0.,1.),w=mix(G.x,L.y,s),e=max(d-w,0.)/mix(G.y,L.z,s);float k=w<.01?0.:clamp(w+.5-d,0.,1.),h=exp(-e*e*1.1)*G.z;vec3 r=max(mix(c.rgb,vec3(1),G.w)*c.a*k,c.rgb*c.a*h);if(G.y>20.)r+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*smoothstep(0.,.004,max(r.r,r.g))/200.;o=vec4(r,1);}`;
const RIB_V=HEAD+`layout(location=0)in vec4 a;layout(location=1)in vec4 k;out vec4 c;void main(){c=k;gl_Position=a.w>.5?flat2(a.xy):clip(cam(a.xyz));gl_Position.z=0.;}`;
const RIB_F=`#version 300 es
precision mediump float;in vec4 c;out vec4 o;void main(){o=c;}`;
export function prog(gl,v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o)+s.split('\n').slice(0,3));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=gl.getUniformLocation(p,a.name)}return{p,u}}
export const HEADER=HEAD;
// ---- small vector maths (column-major mat4)
export const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(...a)||1;return a.map(x=>x/l)},mix:(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)};
const I4=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
export const mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
export const at=(m,p)=>[0,1,2].map(r=>m[r]*p[0]+m[4+r]*p[1]+m[8+r]*p[2]+m[12+r]);
const place=(R,c,to)=>{const m=[R[0],R[1],R[2],0,R[3],R[4],R[5],0,R[6],R[7],R[8],0,0,0,0,1],q=at(m,c);m[12]=to[0]-q[0];m[13]=to[1]-q[1];m[14]=to[2]-q[2];return m};
export const turn=(a,u,c)=>{const s=Math.sin(a),k=1-Math.cos(a),[x,y,z]=u;return place([1-k*(y*y+z*z),s*z+k*x*y,-s*y+k*x*z,-s*z+k*x*y,1-k*(x*x+z*z),s*x+k*y*z,s*y+k*x*z,-s*x+k*y*z,1-k*(x*x+y*y)],c,c)};
const rod=(a,b,a2,b2,n)=>{const f=(p,q)=>{const x=V.norm(V.sub(q,p)),z=V.norm(V.add(n,x,-V.dot(n,x)));return[x,V.cross(z,x),z]},F=f(a,b),G=f(a2,b2),R=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)R.push(G[0][r]*F[0][c]+G[1][r]*F[1][c]+G[2][r]*F[2][c]);return place(R,a,a2)};
const table=(t,a)=>{const x=Math.min(17.999,Math.max(0,a+9)),i=x|0;return t[i]+(t[i+1]-t[i])*(x-i)};
export function motions(kin,ang,nose){ // ang: six degrees, outer and inner of each motor
  const M=Array.from({length:30},I4),D=Math.PI/180;
  kin.forEach((d,k)=>{const a=ang[k*2],b=ang[k*2+1],O=turn(a*D,d.g,d.P),I=turn(b*D,d.y,d.P);M[k*6+1]=O;M[k*6+2]=mul(O,I);
    let q=d.outer,h=turn(table(q.t,a)*D,q.n,q.h);M[k*6+3]=h;M[k*6+4]=rod(q.A,q.B,at(h,q.A),at(O,q.B),q.n);
    q=d.inner;h=turn(table(q.t,b)*D,q.n,q.h);M[k*6+5]=mul(O,h);M[k*6+6]=mul(O,rod(q.A,q.B,at(h,q.A),at(I,q.B),q.n))});
  if(nose)nose(M);return M}
// ---- model file
export function unpack(buf){const n=new DataView(buf).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));let o=4+n;const s=h.parts.reduce((a,p)=>[a[0]+p[3],a[1]+p[4],a[2]+p[5],a[3]+p[6]],[0,0,0,0]);
  h.v=new Int16Array(buf.slice(o,o+=s[0]*6));h.f=new Uint16Array(buf.slice(o,o+=s[1]*6));h.l=new Int16Array(buf.slice(o,o+=s[2]*6));h.n=new Uint8Array(buf,o,s[3]);return h}
export function makeGL(cv,H){
  const gl=cv.getContext('webgl2',{antialias:true,alpha:false,stencil:true,powerPreference:'high-performance'});if(!gl)throw Error('no WebGL2');
  const N=H.parts.length,T=prog(gl,TRI_V,TRI_F),L=prog(gl,LIN_V,LIN_F),G=prog(gl,GLO_V,GLO_F),R=prog(gl,RIB_V,RIB_F);
  // triangles, with the part number on each vertex
  const nv=H.v.length/3,ids=new Uint8Array(nv),idx=new Uint32Array(H.f.length),runs=[];let vo=0,fo=0,lo=0,co=0;
  // line instances: feature lines, then the edges that can become an outline
  const cap=H.l.length/3+H.f.length,ib=new ArrayBuffer(cap*24),i16=new Int16Array(ib),i8=new Int8Array(ib),u8=new Uint8Array(ib);let ni=0;
  const put=(A,a,B,b,id,n1,n2)=>{const o=ni*12;i16.set([A[a],A[a+1],A[a+2],B[b],B[b+1],B[b+2]],o);u8[ni*24+12]=id;if(n1){for(let k=0;k<3;k++){i8[ni*24+16+k]=n1[k]*127;i8[ni*24+20+k]=n2[k]*127}i8[ni*24+19]=127}ni++};
  H.parts.forEach(([name,layer,mo,pv,pf,pl,pc],id)=>{
    // of a horn only the marks on its outer face are kept, or the holes would show twice; the shell has none
    let face=null;if(name==='new_horn'){const d=H.kin[(mo-1)/6|0][(mo-1)%6===4?'inner':'outer'].n,h=[];for(let i=vo;i<vo+pv;i++)h.push(V.dot(d,[H.v[i*3],H.v[i*3+1],H.v[i*3+2]])*H.q);const lo=Math.min(...h),hi=Math.max(...h),near=x=>h.filter(v=>Math.abs(v-x)<.4).length,e=near(lo)>near(hi)?lo:hi;face=(A,a)=>Math.abs(V.dot(d,[A[a],A[a+1],A[a+2]])*H.q-e)<.4}
    // small components were simplified: keep only their edges that run along the board
    const soft=['nose','tubebody','shell'].includes(layer)?.99995:.9985,flatPart=layer==='comp'||layer==='mcu'||layer==='pcb',okay=(A,a,B,b,line)=>{if(line&&layer==='shell')return false;if(line&&face&&!(face(A,a)&&face(B,b)))return false;if(!flatPart)return true;const e=[0,1,2].map(k=>B[b+k]-A[a+k]),l=Math.hypot(...e);return l<30||H.board.some(r=>Math.abs(V.dot(r,e))>(l>90?.99995:l>45?.9985:.985)*l)};ids.fill(id,vo,vo+pv);const r={f0:fo,fn:pf*3,l0:ni};
    // triangle fans of flat faces, left in the file as feature lines
    const fan=new Map(),pin=k=>H.l[k*3]+','+H.l[k*3+1]+','+H.l[k*3+2];for(let c=0,k=lo;c<pc;k+=H.n[co+c++])if(H.n[co+c]===2)for(const j of[k,k+1])fan.set(pin(j),(fan.get(pin(j))||0)+1);
    for(let c=0;c<pc;c++){const m=H.n[co+c],drop=m===2&&(name==='new_horn'||fan.get(pin(lo))>4||fan.get(pin(lo+1))>4);for(let j=0;j<m-1&&!drop;j++)if(okay(H.l,(lo+j)*3,H.l,(lo+j+1)*3,true))put(H.l,(lo+j)*3,H.l,(lo+j+1)*3,id);lo+=m}co+=pc;
    const E=new Map(),keep=[];for(let t=0;t<pf;t++){const q=[0,1,2].map(k=>H.f[fo+t*3+k]+vo);q.forEach((x,k)=>idx[fo+t*3+k]=x);const p=q.map(x=>[H.v[x*3],H.v[x*3+1],H.v[x*3+2]]),n=V.norm(V.cross(V.sub(p[1],p[0]),V.sub(p[2],p[0])));
      for(let k=0;k<3;k++){const a=Math.min(q[k],q[(k+1)%3]),b=Math.max(q[k],q[(k+1)%3]),key=a*65536+b,o=E.get(key);if(o){if(V.dot(o,n)<soft&&!(name.startsWith('motor')&&Math.abs(H.v[a*3+2]-H.v[b*3+2])*H.q<.5&&Math.hypot(H.v[a*3]-H.v[b*3],H.v[a*3+1]-H.v[b*3+1])*H.q>4)&&okay(H.v,a*3,H.v,b*3))keep.push([a,b,o,n]);E.delete(key)}else E.set(key,n)}}
    // holes of the horns and engraved marks of the shell are too small to carry an outline
    const small=name==='new_horn'?3.2:layer==='shell'?13:0,tiny=new Set();if(small){const up=new Map(),at3=a=>H.v[a*3]+','+H.v[a*3+1]+','+H.v[a*3+2],root=k=>{while(up.has(k)&&up.get(k)!==k)k=up.get(k);return k},sharp=keep.filter(e=>V.dot(e[2],e[3])<.8),box=new Map();
      for(const[a,b]of sharp){const p=root(at3(a)),q=root(at3(b));up.set(p,p);up.set(q,p)}for(const[a,b]of sharp)for(const k of[a,b]){const z=root(at3(k)),o=box.get(z)||box.set(z,[1e9,1e9,1e9,-1e9,-1e9,-1e9]).get(z);for(let j=0;j<3;j++){o[j]=Math.min(o[j],H.v[k*3+j]);o[j+3]=Math.max(o[j+3],H.v[k*3+j])}}
      for(const[z,o]of box){const d=[o[3]-o[0],o[4]-o[1],o[5]-o[2]].map(x=>x*H.q).sort((x,y)=>y-x);if(d[0]<small)tiny.add(z)}for(let i=keep.length;i--;){const[a,b]=keep[i];if((up.has(at3(a))&&tiny.has(root(at3(a))))||(up.has(at3(b))&&tiny.has(root(at3(b)))))keep.splice(i,1)}}
    for(const[a,b,o,n]of keep)put(H.v,a*3,H.v,b*3,id,o,n);
    r.ln=ni-r.l0;runs.push(r);vo+=pv;fo+=pf*3});
  const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
  const tv=gl.createVertexArray();gl.bindVertexArray(tv);buf(H.v);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,0,0);buf(ids);gl.enableVertexAttribArray(1);gl.vertexAttribIPointer(1,1,gl.UNSIGNED_BYTE,0,0);buf(idx,gl.ELEMENT_ARRAY_BUFFER);
  const lv=gl.createVertexArray();gl.bindVertexArray(lv);const lb=buf(new Uint8Array(ib,0,ni*24));for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}
  const lineAt=o=>{o*=24;gl.vertexAttribPointer(0,3,gl.SHORT,false,24,o);gl.vertexAttribPointer(1,3,gl.SHORT,false,24,o+6);gl.vertexAttribIPointer(2,1,gl.UNSIGNED_BYTE,24,o+12);gl.vertexAttribPointer(3,4,gl.BYTE,true,24,o+16);gl.vertexAttribPointer(4,4,gl.BYTE,true,24,o+20)};
  const gv=gl.createVertexArray();gl.bindVertexArray(gv);const five=()=>{for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(i,1)}},gb=buf(4,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);five();
  const kept=new Map(),keep=a=>{let v=kept.get(a);if(!v){v=gl.createVertexArray();gl.bindVertexArray(v);buf(a);five();kept.set(a,v)}return v}; // arrays that never change stay on the card
  const rv=gl.createVertexArray();gl.bindVertexArray(rv);const rb=buf(4,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);for(let i=0;i<2;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,32,i*16)}
  const px=new Uint8Array(N*3*4),tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  let view=[0,0,1],size=[1,1],C=null;
  const common=u=>{gl.uniform4f(u.uV,view[0],view[1],view[2],0);gl.uniform2f(u.uS,size[0],size[1]);if(C){gl.uniformMatrix3fv(u.uR,false,C.R);gl.uniform3fv(u.uT,C.T);gl.uniform4f(u.uC,C.x,C.y,C.s,C.k);gl.uniform1f(u.uZ,C.z)}};
  const api={gl,common,runs,begin(v,w,h){view=v;size=[w,h];gl.viewport(0,0,w,h);gl.clearColor(.012,.02,.016,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.BLEND)},
    camera(c,T,depth=1300,own){const[y,p,r,ls,x,cy,k]=c,s=Math.sin,q=Math.cos,Y=[[q(y),-s(y),0],[s(y),q(y),0],[0,0,1]],X=[[1,0,0],[0,s(p),q(p)],[0,-q(p),s(p)]],Z=[[q(r),-s(r),0],[s(r),q(r),0],[0,0,1]],m=(a,b)=>a.map(l=>[0,1,2].map(j=>l[0]*b[0][j]+l[1]*b[1][j]+l[2]*b[2][j])),R=own||m(Z,m(X,Y));C={R:[0,1,2].flatMap(j=>[R[0][j],R[1][j],R[2][j]]),r:R,T,x,y:cy,s:2**ls,k:k*1e-3,z:1/depth};return C},
    look(v){view=v},project(p){const d=V.sub(p,C.T),q=C.r.map(l=>V.dot(l,d)),w=1/(1-q[2]*C.k);return[C.x+q[0]*C.s*w,C.y-q[1]*C.s*w,q[2]*w]},
    // style(i) -> {g:group, line:[r,g,b,a], fill:[r,g,b,a], inner, w} or null when hidden.
    // contour(group): 1, only the outline of each part's own shape (2: of the whole group) is drawn at full strength, edges that fall inside it get `inner`
    model(M,style,{hidden=.12,width=1,contour=()=>false}={}){const groups=new Map();H.parts.forEach((p,i)=>{const s=style(i);if(!s)return;const c=(r,a)=>{for(let k=0;k<4;k++)px[(r*N+i)*4+k]=Math.round(255*Math.min(1,a[k]))};c(0,s.line);c(1,s.fill||[0,0,0,0]);c(2,[p[2]/255,s.inner??.55,(s.w??1)*.5,0]);const g=s.g||0;(groups.get(g)||groups.set(g,[]).get(g)).push(i)});
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,3,0,gl.RGBA,gl.UNSIGNED_BYTE,px);const MM=new Float32Array(M.flat());
      for(const P of[T,L]){gl.useProgram(P.p);common(P.u);gl.uniformMatrix4fv(P.u.uM,false,MM);gl.uniform1i(P.u.uP,0);gl.uniform1f(P.u.uQ,H.q)}gl.uniform1f(L.u.uW,view[2]*.62*width);
      gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.blendEquation(gl.FUNC_ADD);gl.enable(gl.DEPTH_TEST);
      for(const[g,ps]of[...groups].sort((a,b)=>a[0]-b[0])){const rr=[];for(const i of ps){const r=runs[i],q=rr[rr.length-1];if(q&&q.e===i-1){q.fn+=r.fn;q.ln+=r.ln;q.e=i}else rr.push({f0:r.f0,fn:r.fn,l0:r.l0,ln:r.ln,e:i})}
        gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(T.p);gl.bindVertexArray(tv);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(.6,2);const tri=()=>{for(const r of rr)gl.drawElements(gl.TRIANGLES,r.fn,gl.UNSIGNED_INT,r.f0*4)};
        gl.colorMask(false,false,false,false);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);const own=contour(g);if(own){gl.enable(gl.STENCIL_TEST);gl.stencilMask(255);gl.clear(gl.STENCIL_BUFFER_BIT);gl.stencilOp(gl.KEEP,gl.KEEP,gl.REPLACE);for(const i of ps){gl.stencilFunc(gl.ALWAYS,own>1?1:i+1,255);gl.drawElements(gl.TRIANGLES,runs[i].fn,gl.UNSIGNED_INT,runs[i].f0*4)}gl.disable(gl.STENCIL_TEST)}else tri();gl.colorMask(true,true,true,true);gl.depthMask(false);tri();gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.useProgram(L.p);gl.bindVertexArray(lv);gl.bindBuffer(gl.ARRAY_BUFFER,lb);const lin=()=>{for(const r of rr)if(r.ln){lineAt(r.l0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,r.ln)}};
        gl.uniform1f(L.u.uO,own?1:0);const back=typeof hidden==='function'?hidden(g):hidden;if(back){gl.depthFunc(gl.GREATER);gl.uniform1f(L.u.uH,back);lin()}gl.depthFunc(gl.LEQUAL);gl.uniform1f(L.u.uH,1);lin();
        if(own){gl.uniform1f(L.u.uO,2);gl.enable(gl.STENCIL_TEST);gl.stencilOp(gl.KEEP,gl.KEEP,gl.KEEP);for(const i of ps){const q=runs[i];if(!q.ln)continue;gl.stencilFunc(gl.NOTEQUAL,own>1?1:i+1,255);lineAt(q.l0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,q.ln)}gl.disable(gl.STENCIL_TEST)}gl.depthMask(true)}
      gl.disable(gl.DEPTH_TEST)},
    // glowing segments: [ax,ay,az,flat, bx,by,bz,half width at b (0: the same), colour a, colour b, core half width (0: halo only), halo, halo strength, whiteness]
    // front [p, softness]: only what is before p is drawn; flat segments then carry 1 + their place along the line in the two w
    glow(a,add=false,n=a.length/20,still=0,front=null){if(!n)return;gl.useProgram(G.p);common(G.u);gl.uniform2f(G.u.uK,add?1:0,still||1);gl.uniform2f(G.u.uF,front?front[0]:0,front?front[1]:0);if(still)gl.bindVertexArray(keep(a));else{gl.bindVertexArray(gv);gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.bufferData(gl.ARRAY_BUFFER,a instanceof Float32Array?a:new Float32Array(a),gl.DYNAMIC_DRAW)}if(add)gl.blendFunc(gl.ONE,gl.ONE);else gl.blendEquation(gl.MAX);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)},
    ribbon(a,add=false){if(!a.length)return;gl.useProgram(R.p);common(R.u);gl.bindVertexArray(rv);gl.bindBuffer(gl.ARRAY_BUFFER,rb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.DYNAMIC_DRAW);gl.blendFunc(gl.ONE,add?gl.ONE:gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,a.length/8);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}};
  return api}
