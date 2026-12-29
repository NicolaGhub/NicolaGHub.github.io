// The reel, drawn live: each scene is a function of time, in the reel's 720 x 972 frame.
import{makeGL,unpack,motions,turn,at,prog,HEADER,V}from'./film-gl.js';import{VIEWS}from'./film-views.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
// smooth curve through keys [time, values…]
function key(K,t){const n=K.length;if(t<=K[0][0])return K[0].slice(1);if(t>=K[n-1][0])return K[n-1].slice(1);let i=0;while(K[i+1][0]<t)i++;const a=K[i],b=K[i+1],p=K[i-1]||a,q=K[i+2]||b,h=b[0]-a[0],s=(t-a[0])/h,s2=s*s,s3=s2*s,o=[];
  for(let k=1;k<a.length;k++){const d=(b[k]-a[k])/h,l=a===p?d:(a[k]-p[k])/(a[0]-p[0]),r=b===q?d:(q[k]-b[k])/(q[0]-b[0]),m0=l*d<=0?0:2*l*d/(l+d),m1=r*d<=0?0:2*r*d/(r+d);o.push((2*s3-3*s2+1)*a[k]+(s3-2*s2+s)*h*m0+(3*s2-2*s3)*b[k]+(s3-s2)*h*m1)}return o}
const line=(K,t)=>{let i=0;while(i<K.length-2&&K[i+1][0]<t)i++;const s=clamp((t-K[i][0])/(K[i+1][0]-K[i][0]));return K[i].slice(1).map((v,k)=>mix(v,K[i+1][k+1],s))};
// uniform cubic B-spline {t0, h, c}: position, speed and acceleration are all continuous
const bs=(T,t)=>{const x=clamp((t-T.t0)/T.h,0,T.c.length-3-1e-6),i=x|0,s=x-i,s2=s*s,s3=s2*s,a=(1-3*s+3*s2-s3)/6,b=(3*s3-6*s2+4)/6,c=(3*s2-3*s3+3*s+1)/6,d=s3/6,p=T.c;return p[i].map((v,k)=>a*v+b*p[i+1][k]+c*p[i+2][k]+d*p[i+3][k])};
// the same motion as f between a and b without its tremor: a low-pass of g seconds
const calm=(f,a,b,g)=>{const h=.02,n=Math.round((b-a)/h),S=[];for(let i=0;i<=n;i++)S.push(f(a+i*h));const m=Math.ceil(3*g/h),w=[];for(let j=-m;j<=m;j++)w.push(Math.exp(-.5*(j*h/g)**2));const W=w.reduce((x,y)=>x+y),c=[];
  for(let i=-1;i<=n+1;i++){const o=S[0].map(()=>0);for(let j=-m;j<=m;j++){const v=S[clamp(i+j,0,n)],k=w[j+m]/W;for(let q=0;q<o.length;q++)o[q]+=v[q]*k}c.push(o)}const T={t0:a,h,c};return t=>bs(T,t)};
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*x*(x*(6*x-15)+10)}; // starts and stops without a jerk
// attitudes: rows are the camera's right, up and back on the rocket
const rot=q=>{const l=Math.hypot(...q),[x,y,z,w]=q.map(a=>a/l);return[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]};
const quatOf=r=>{const t=r[0][0]+r[1][1]+r[2][2];if(t>0){const s=2*Math.sqrt(t+1);return[(r[2][1]-r[1][2])/s,(r[0][2]-r[2][0])/s,(r[1][0]-r[0][1])/s,s/4]}const i=r[0][0]>r[1][1]?(r[0][0]>r[2][2]?0:2):(r[1][1]>r[2][2]?1:2),j=(i+1)%3,k=(i+2)%3,s=2*Math.sqrt(Math.max(1e-9,1+r[i][i]-r[j][j]-r[k][k])),q=[0,0,0,0];q[i]=s/4;q[j]=(r[j][i]+r[i][j])/s;q[k]=(r[k][i]+r[i][k])/s;q[3]=(r[k][j]-r[j][k])/s;return q};
const ypr=(y,p)=>{const s=Math.sin,c=Math.cos;return quatOf([[c(y),-s(y),0],[s(p)*s(y),s(p)*c(y),c(p)],[-c(p)*s(y),-c(p)*c(y),s(p)]])};
const slerp=(a,b,w)=>{let d=a.reduce((s,v,i)=>s+v*b[i],0),g=1;if(d<0){d=-d;g=-1}if(d>.9995)return a.map((v,i)=>mix(v,g*b[i],w));const h=Math.acos(d),s=Math.sin(h),x=Math.sin((1-w)*h)/s,y=g*Math.sin(w*h)/s;return a.map((v,i)=>x*v+y*b[i])};
// A camera: q attitude, T the point looked at, x y where it falls in the frame, ls log2 of the scale there, k 1000 over the distance.
// Two shots are joined by moving one camera from the first to the second.
const via=(a,b,w)=>w<=0?a:w>=1?b:{q:slerp(a.q,b.q,w),T:V.mix(a.T,b.T,w),x:mix(a.x,b.x,w),y:mix(a.y,b.y,w),ls:mix(a.ls,b.ls,w),k:mix(a.k,b.k,w)};
const see=v=>({q:v.slice(4,8),T:v.slice(0,3),x:360.5,y:413.8,ls:(v[8]-v[3])/Math.LN2,k:1000*Math.exp(-v[3])});
// the moving parts of the nose: horn, then rocker, short rod, long rod and swivel of each side
const LINK=[[109,21],[110,22],[111,23],[114,24],[112,25],[105,26],[117,27],[116,28],[115,29]];
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const TEAL=hex('#2fc08f'),PINK=hex('#ee4d86'),BLUE=hex('#4a9df0'),YEL=hex('#f0b93a'),ORA=hex('#f5813a'),PUR=hex('#8f62e6'),HOT=hex('#ff7a48'),WHITE=[1,1,1],WARM=[1,.94,.86];
const OUT=[PUR,TEAL,BLUE],INN=[ORA,PINK,YEL]; // servo colours of the three motors
const STAGES=[[1,.93,.62],[1,.62,.22],[.95,.36,.12],[.3,.05,.02]];
export async function makeFilm(cv,ink,base){
  const get=async(f,k)=>{const r=await fetch(base+f);if(!r.ok)throw Error(f+' '+r.status);return r[k]()};
  const[mod,FL,desc]=await Promise.all([get('trinity-film.bin','arrayBuffer'),get('trinity-film-flight.json','json'),get('trinity-film-descents.bin','arrayBuffer')]);
  const H=unpack(mod);LINK.forEach(([i,m])=>H.parts[i][2]=m);const G=makeGL(cv,H),gl=G.gl,ctx=ink.getContext('2d'),parts=H.parts.map(([name,layer,motion],i)=>({name,layer,motion,i}));
  let view,W,Hh,A=1; // A: opacity of the scene being drawn
  // ---- small helpers
  const seg=(o,a,b,ca,cb,al,bl,w,halo,hs,wh=0,flat=0)=>{const w2=w.length?w[1]:0;o.push(a[0],a[1],flat?0:a[2],flat,b[0],b[1],flat?0:b[2],w2,ca[0],ca[1],ca[2],al*A,cb[0],cb[1],cb[2],bl*A,w2?w[0]:w,halo,hs,wh)};
  const poly=(o,P,c,al,w,halo,hs,flat=0,wh=0)=>{for(let i=0;i<P.length-1;i++)seg(o,P[i],P[i+1],c,c,typeof al==='function'?al(i/(P.length-1)):al,typeof al==='function'?al((i+1)/(P.length-1)):al,w,halo,hs,wh,flat)};
  const tri=(o,p,c,flat)=>{for(let i=0;i<3;i++)o.push(p[i][0],p[i][1],flat?0:p[i][2],flat?1:0,c[i][0]*c[i][3]*A,c[i][1]*c[i][3]*A,c[i][2]*c[i][3]*A,c[i][3]*A)};
  // ribbon colours are already multiplied by alpha: the shader multiplies by nothing else
  const quad=(o,a,b,c,d,ca,cb,cc,cd,flat=0)=>{tri(o,[a,b,c],[ca,cb,cc],flat);tri(o,[a,c,d],[ca,cc,cd],flat)};
  const smooth=(P,n=10)=>{const o=[];for(let i=0;i<P.length-1;i++){const p=P[i-1]||P[i],a=P[i],b=P[i+1],q=P[i+2]||b;for(let j=0;j<n;j++){const s=j/n,s2=s*s,s3=s2*s;o.push(a.map((_,k)=>.5*(2*a[k]+(b[k]-p[k])*s+(2*p[k]-5*a[k]+4*b[k]-q[k])*s2+(3*a[k]-p[k]-3*b[k]+q[k])*s3)))}}o.push(P[P.length-1]);return o};
  const text=(s,x,y,size,col,al,f='italic 400',fam='Georgia,"Times New Roman",serif')=>{ctx.globalAlpha=al*A;ctx.fillStyle=col;ctx.font=`${f} ${size*view[2]}px ${fam}`;ctx.fillText(s,x*view[2]+view[0],y*view[2]+view[1])};
  const tau=(n,x,y,al=1)=>{text('τ',x,y,46,'#eee',al);text(n,x+20,y+9,28,'#eee',al,'400')};
  const cross=(o,p,r=9,al=.9)=>{seg(o,[p[0]-r,p[1]],[p[0]+r,p[1]],WHITE,WHITE,al,al,.6,1,0,0,1);seg(o,[p[0],p[1]-r],[p[0],p[1]+r],WHITE,WHITE,al,al,.6,1,0,0,1)};
  const star=(o,p,r=16,al=1)=>{r*=1.45;for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]])seg(o,p,[p[0]+x*r,p[1]+y*r],WHITE,WHITE,al,0,1.7,4,.5,1,1);seg(o,p,p,WHITE,WHITE,al,al,3.4,9,.7,1,1)};
  const L=(c,a)=>[c[0],c[1],c[2],a*A],lum=(v,a=1)=>[v,v,v,a*A];
  const rest=[0,0,0,0,0,0];
  // ---- where things are on the board: u to the right, v up, n out of it
  const B=H.board,pcb=(u,v,n=8.8)=>[0,1,2].map(k=>B[0][k]*u+B[1][k]*v+B[2][k]*n);
  const MCU=pcb(0,183,9.5),tip=H.mc.map(m=>[...m,-37]),disk=H.mc.map(m=>[...m,36]);
  // the traces from the sensors' header to the chip, side by side at 45 degrees
  const senseTrace=[0,1,2].map(m=>{const v=163.2+2.54*m,d=u=>178.2+m*.5+u+8.4+m*.12,u=[-18.5,-19,-19.54][m];return[pcb(-20.08,v),...(m<2?[pcb(u,v+u+20.08),pcb(u,d(u))]:[pcb(u,v)]),pcb(-8.4-m*.12,178.2+m*.5),pcb(-6,178.2+m*.5)]});  const BUS={sck:[[-12.2,194.5],[-1,194.5],[2.75,190.75],[2.75,189]],miso:[[-12.2,193.65],[-1.15,193.65],[2.25,190.25],[2.25,189]],mosi:[[-12.2,192.8],[-1.3,192.8],[1.75,189.75],[1.75,189]],cs:[[-13.1,191.5],[-13.1,188.6],[-7.7,183.25],[-6.25,183.25]]};for(const k in BUS)BUS[k]=BUS[k].map(p=>pcb(...p));
  // Traces as routed on the board, chip pins 42 to 37: TIM1 CH2 CH1, TIM3 CH4 CH3 CH2 CH1.
  // the six answers: purple, orange, teal, pink, blue, yellow, from top to bottom
  const THIRD=disk.map(d=>{const c=Math.cos(TAU*2/3),n=Math.sin(TAU*2/3),q=[d[0]*c-d[1]*n,d[0]*n+d[1]*c];return disk.map((e,j)=>[Math.hypot(e[0]-q[0],e[1]-q[1]),j]).sort((a,b)=>a[0]-b[0])[0][1]});
  const SIX=[[1,0],[1,1],[2,0],[2,1],[0,0],[0,1]].map(([m0,inner],i)=>{const m=THIRD[m0],c=(inner?INN:OUT)[m],v0=183.74-i*.5,v1=[197.35,194.81,191.19,188.65,185.04,182.5][i],T=[[10.15,14.4],[10.8,15.4],[11.6,15.9],[12.2,17],[13.7,17],[15.74,17]][i],y=v0+T[1]-T[0],tr=[pcb(6,v0),pcb(T[0],v0),pcb(T[1],y),...(i<3?[pcb(T[1],v1-17+T[1])]:[]),pcb(18.15,v1)];
    return{c,m,inner,tr}});
  // ---- wires. Each is one curve from end to end: contact, lead, pin of the header, trace on the board, pad of the chip.
  const bend=P=>{const n=P.length,Q=[P[0],P[0],...P,P[n-1],P[n-1]],o=[];for(let i=0;i<Q.length-3;i++)for(let j=0;j<12;j++)o.push(bs({t0:0,h:1,c:Q.slice(i,i+4)},j/12));o.push(P[n-1]);return o}; // goes near its points, never kinks
  const strandOf=(P,step=1.1,fine=0)=>{const p=[P[0]],l=[0];for(let i=1;i<P.length;i++){const d=Math.hypot(...V.sub(P[i],P[i-1])),n=Math.ceil(d/(i<=fine?.12:P.length-i<=-fine?.4:step));for(let j=1;j<=n;j++){p.push(V.mix(P[i-1],P[i],j/n));l.push(l[l.length-1]+d/n)}}return{p,l,L:l[l.length-1]}};
  const PIN=17;
  // sensors: a pair of leads from the slit of each holder, the three pairs gathered up the tube, then onto the 3 x 2 header
  const PAIR=[[[18.5,4.5,34.5],[15.5,-1,35.5],[13.5,-3,39],[12,-3,46],[11,-2.5,54],[12.5,-.8,62],[17,1.5,70]],[[-16.5,12,36.5],[-11.5,12,34.5],[-6,13.3,36],[-5,13.3,45],[-3,11,55],[4,7.5,62.5],[14.5,3.5,69.5]],[[-6,-19,36],[-9,-15,37],[-9.5,-11,43],[-8,-9.5,51],[-4.5,-5,58.5],[4,-.5,64],[14,2,69.5]]];
  const LEADS=PAIR.flatMap((P,m)=>[1,-1].map(s=>{const a=(90+120*m)*Math.PI/180,r=1.05,g=[r*Math.cos(a),r*Math.sin(a),0],u=-21.35+s*1.27,v=163.2+2.54*m,side=(p,h)=>V.add(p,B[0],s*h);
    return bend([...P.map((p,i)=>side(p,mix(.6,.48,i/6))),...[[22.8,.6,78.5],[26,1.8,97],[27.5,4.6,117],[28.6,7,137]].map(p=>side(V.add(p,g),.48)),side(V.add([30,10.4,151],g,.8),.7),pcb(u,v-5.5,25.4),pcb(u,v-1,26),pcb(u,v,23.6),pcb(u,v,20.5),pcb(u,v,PIN)])}));
  const SENSE=LEADS.map((P,i)=>i%2?strandOf(P):strandOf([...P,...senseTrace[i>>1]],1.1,-senseTrace[i>>1].length)),LEAD=strandOf(LEADS[0]).L;
  // servos: from the pad, along the trace and up the pin; the six leads run down the tube together and part at the bottom
  const PORT=[197.35,194.81,191.19,188.65,185.04,182.5],SPLIT=[[[13,4,65],[23,-6,54],[30,-15,40],[33,-19,26]],[[7,20,65],[15,15,62],[22,11,60],[24,11,51]],[[-4,32,62],[-1,39,44],[0,43,32],[1,38,26]],[[-19,18,62],[-21,14,60],[-22,17,58],[-21,12,52]],[[-21,7,66],[-28,-7,55],[-34,-16,41],[-35,-19,27]],[[-15,0,65],[-12,-13,62],[-5,-20,60],[-1,-24,52]]];
  const down=(i,u,w)=>{const a=(60*i+20)*Math.PI/180,g=[1.15*Math.cos(a),1.15*Math.sin(a),0],v=PORT[i],o=V.add(g,B[0],w);return bend([pcb(u,v,PIN),pcb(u,v,20),pcb(u,v-.3,23.6),pcb(u+.2,v-3.5,25.3),V.mix(pcb(u+.4,v-8,24),V.add([-8.7,28.8,v-10],o),.5),...[162,144,122,100,84].map(z=>V.add([-8.7,28.8,z],o)),V.add(V.mix([-8.7,28.8,74],SPLIT[i][0],.3),o,.8),...SPLIT[i].map((p,j)=>V.add(p,B[0],w*(j<2?1:.5)))])};
  SIX.forEach((s,i)=>{s.S=strandOf([...s.tr,...down(i,18.15,0)],1.1,s.tr.length-1);s.T=strandOf(s.tr).L});
  const SPARE=SIX.flatMap((s,i)=>[1,2].map(k=>strandOf([pcb(18.15+2.54*k,PORT[i]),...down(i,18.15+2.54*k,.42*k)],2)));
  // Draws a wire with the signal at `head` mm: dark ahead of it, lit behind, a white front that trails off. w: half width in mm.
  const strand=(o,S,head,C,{dark,lit,al,w=.12,least=.7,tail=9,front=WARM,near=1.6,lead=.92})=>{const n=S.p.length,at=S.l.map((x,i)=>{const on=clamp((head-x)/(1.25*near)+.5),g=head<=0||head>S.L+tail*2?0:x>head?Math.exp(-(((x-head)/near)**2)):Math.exp(-(head-x)/tail)*(near<1.6?ease(0,near*3,head):1);return[V.mix(V.mix(dark,lit,on),front,lead*g),wide(C,S.p[i],w*mix(.82,1,on)*(1+.35*g),least*mix(.75,1,on)),mix(mix(.14,.36,on),.6,g),typeof al==='function'?al(x):al]});
    for(let i=0;i<n-1;i++){const a=at[i],b=at[i+1];if(a[3]>.004||b[3]>.004)seg(o,S.p[i],S.p[i+1],a[0],b[0],a[3],b[3],[a[1],b[1]],5+a[1]*1.6,(a[2]+b[2])/2)}};
  // ---- parts of the model, by scene
  const gimbalOf=k=>p=>p.motion>=k*6+1&&p.motion<=k*6+6||p.name==='servo outer '+(k+1)&&true;
  const servo=p=>{const m=/^servo (outer|inner) (\d)/.exec(p.name);if(m)return[+m[2]-1,m[1]==='inner'?1:0];if(p.name==='new_horn'){const k=(p.motion-1)/6|0,r=(p.motion-1)%6;return[k,r===4?1:0]}return null};
  const board=(al,mc,im,o={})=>i=>{const p=parts[i],ly=p.layer;if(ly==='pcb')return{g:0,line:lum(1,al),inner:.45};if(ly==='comp')return{g:0,line:lum(1,al*(p.name.startsWith('Pin')||p.name.startsWith('Term')?1:.34)),inner:.3};if(ly==='mcu')return{g:0,line:[...V.mix([.95,.95,.95],[1,.62,.48],mc),al*A*mix(.8,.45,mc)],inner:.5};if(ly==='imu')return{g:0,line:[...V.mix([.9,.9,.9],V.mix(CYAN,WHITE,.12),im),al*A],fill:[...CYAN,.72*im*al*A],inner:1,w:1.9};if(ly==='tubebody'||ly==='mid')return{g:1,line:lum(.8,al*(o.around??.2)),inner:.6};if(o.tail&&ly==='tail')return{g:2,line:lum(.8,al*o.tail),inner:.4};return null};
  const whole=(al,w=1.5)=>i=>{const p=parts[i],l=p.layer;if(l==='nose')return{g:0,line:lum(1,al),inner:0,w};if(l==='head')return{g:4,line:lum(1,al*.9),inner:0,w:w*.7};if(l==='cam')return{g:5,line:lum(1,al),inner:.35,w};if(l==='tail')return{g:1,line:lum(1,al*.9),inner:.12,w:w*.8};if(p.name==='with bat'||p.name==='with buck')return{g:2,line:lum(1,al*.9),inner:.35,w:w*.6};if(l==='tubebody'||l==='shell')return{g:5,line:lum(1,al),inner:.0,w};return null};
  const flame=(o,M,k,len,al,C)=>{const m=M[k*6+2],a=at(m,tip[k]),d=V.norm(V.sub(a,at(m,V.add(tip[k],[0,0,20])))),w=C?wide(C,a,.9,2.4):4.2;for(let i=0;i<12;i++){const s=i/12,e=(i+1)/12,c=u=>u<.35?V.mix(STAGES[0],STAGES[1],u/.35):V.mix(STAGES[1],[.75,.2,.06],(u-.35)/.65);seg(o,V.add(a,d,2+len*s),V.add(a,d,2+len*e),c(s),c(e),al*(1-s)**.75,al*(1-e)**.75,w*(1-.4*s),8+w,.42)}};
  // the force sensors: discs that warm up as the motors push, from ember to nearly white
  const discs=t=>{const o=[],fill=[];[[21.15],[21.2],[21.55]].forEach(([s],m)=>{const al=ease(s,s+.9,t),h=ease(22.8,24.6,t),d=disk[m];if(al<=0)return;const c=V.mix([.86,.4,.3],[1,.86,.74],h),e=V.mix([.6,.2,.12],HOT,h),R=[];for(let i=0;i<=32;i++)R.push(V.add(d,[Math.cos(i/32*TAU)*7.5,Math.sin(i/32*TAU)*7.5,0]));for(let i=0;i<32;i++)tri(fill,[d,R[i],R[i+1]],[[...c,al],[...c,al*.82],[...c,al*.82]]);poly(o,R,e,al,.6,mix(10,20,h),mix(.3,.6,h));poly(o,R,c,al*mix(.5,1,h),.8,2,.2)});G.glow(o);G.ribbon(fill)};
  // ---- the real flight, seen from one side
  const AZ=5.18,EL=.22,TURN=5.6,D=FL.dt,nF=FL.z.length,quat=t=>{const x=clamp(t/D,0,nF-1.001),i=x|0,s=x-i,a=FL.q[i],b=FL.q[i+1],g=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,q=a.map((v,k)=>mix(v,b[k]*g,s)),l=Math.hypot(...q);return q.map(v=>v/l)},high=t=>{const x=clamp(t/D,0,nF-1.001),i=x|0;return mix(FL.z[i],FL.z[i+1],x-i)};
  const spin=([x,y,z,w],p)=>{const c=V.cross([x,y,z],p),d=V.cross([x,y,z],[c[0]+w*p[0],c[1]+w*p[1],c[2]+w*p[2]]);return[p[0]+2*d[0],p[1]+2*d[1],p[2]+2*d[2]]};
  const eye=p=>{const x=-Math.sin(AZ)*p[0]+Math.cos(AZ)*p[1],f=Math.cos(AZ)*p[0]+Math.sin(AZ)*p[1];return[x,p[2]*Math.cos(EL)-f*Math.sin(EL)]}; // right, up
  let PXM=.042,PS=1; // height of one metre, over the length of the rocket on screen
  // ray tips behind the rocket, in units of the rocket's length: r out from the axis, i which nozzle
  const ray=(t,i,r)=>{const a=-.07+i*TAU/3,p=spin(quat(t),[r*Math.cos(a),r*Math.sin(a),-.375]),e=eye([p[0],p[1],p[2]+high(t)*PXM]);return e};
  const lean=t=>{const z=spin(quat(t),[0,0,1])[2];return Math.acos(clamp(z,-1,1))*180/Math.PI};
  // One line per nozzle and instant, from the hinge down along the exhaust. The sideways part of the logged gimbal angle is drawn
  // ten times larger; the colour says how far aside a point is, amber when the nozzle is straight, violet at the servo's limit.
  const SX=-1,SY=1,RH=.15,HEAT=[[0,1,.57,.2],[.18,1,.48,.2],[.36,1,.33,.24],[.56,.93,.17,.38],[.78,.68,.14,.46],[1,.45,.14,.55]],heat=x=>line(HEAT,clamp(x)),STRIP=.14,CUT=5;
  const tilt=(t,i)=>{const x=clamp(t/D,0,FL.tilt.length-1.001),j=x|0,f=x-j,g=k=>mix(FL.tilt[j][k],FL.tilt[j+1][k],f)*Math.PI/180;return[g(i),g(i+3)]};
  const strip=(t,i,u,rh,grow)=>{const[th,ga]=tilt(Math.min(t,2.35),i),on=clamp((2.425-t)/.1),a=i*TAU/3,c=Math.cos(a),s=Math.sin(a),l=STRIP*PS*on*grow*u,x=rh+SX*ga*10*l,y=SY*th*10*l,p=spin(quat(t),[x*c-y*s,x*s+y*c,-.375-l]);return{p:eye([p[0],p[1],p[2]+high(t)*PXM]),off:Math.hypot(th,ga)*10*u*on*grow/1.08}};
  // The camera follows the rocket's centre of mass from afar; the rocket turns about it and the path it leaves stays still in space.
  const COM=310;
  const body=(ft,S,up=0)=>{const q=quat(ft),c=Math.cos(TURN),s=Math.sin(TURN),cs=Math.cos(up),sn=Math.sin(up),col=v=>{const e=eye3(spin(q,v));return[e[0]*cs+e[1]*sn,e[1]*cs-e[0]*sn,e[2]]},X=col([c,s,0]),Y=col([-s,c,0]),Z=col([0,0,1]);return{q:quatOf([0,1,2].map(j=>[X[j],Y[j],Z[j]])),T:[0,0,COM],x:S[0],y:S[1],ls:Math.log2(S[2]/925),k:.12}};
  function flight(ft,cam,al,{rays,r1=.17,lines=0,ground=0,scale=0,fade=1}){
    PS=scale?scale[1]:1;PXM=scale?.042*scale[0]:16.7/420; // the path is drawn larger as the shot goes on, the rocket is not
    const C=aim(cam,1500),mid=G.project([0,0,COM]),len=925*C.s/(1-V.dot(C.r[2],V.sub([0,0,COM],C.T))*C.k),org=eye([0,0,high(ft)*PXM]),px=([x,y])=>[mid[0]+(x-org[0])*len,mid[1]-(y-org[1])*len],o=[],R=[],A0=A;A*=fade;    if(ground){const g=px(eye([0,0,-.375]));for(const r of rays===2?[.14,.28,.42].map(v=>v*PS):[.09,.17,.24]){const P=[];for(let i=0;i<=64;i++)P.push([g[0]+Math.cos(i/64*TAU)*r*len,g[1]+Math.sin(i/64*TAU)*r*len*.34]);poly(o,P,WHITE,(rays===2?.15:.26)*al*ground,.6,1,0,1)}}
    const t0=0,n=Math.ceil((Math.min(ft,rays===2?2.42:2.36)-t0)/.012),cur=Math.max(0,n),stop=rays===2?2.42:2.36;
    if(rays===2){const P=[];for(let j=0;j<=cur;j++){const s=Math.min(ft,stop,j*.012),e=eye(V.add(spin(quat(s),[0,0,-.375]),[0,0,high(s)*PXM]));P.push(px(e))}poly(o,P.filter(p=>p[1]<1500),WHITE,.3*al*lines,.5,1,0,1)}
    if(rays===2)for(let i=0;i<3;i++){let p0=null;for(let j=0;j<=cur;j++){const s=Math.min(ft,stop,t0+j*.012),far=clamp((high(ft)-high(s))*PXM/.52),P=[];for(let k=0;k<=CUT;k++){const q=strip(s,i,k/CUT,mix(.03,RH*PS,far**.6),clamp(far*1.15)),c=heat(q.off);P.push([px(q.p),c])}
      if(p0&&P[0][0][1]<1500)for(let k=0;k<=CUT;k++){const a=p0[k],b=P[k];if(k<CUT){const A1=[...a[1],.55],B1=[...b[1],.55];quad(R,a[0],p0[k+1][0],P[k+1][0],b[0],A1,[...p0[k+1][1],.55],[...P[k+1][1],.55],B1,1)}
        if(k===0||k===CUT)seg(o,a[0],b[0],a[1],b[1],.9*al*lines,.9*al*lines,.6,k?18:12,.24,.08,1)}p0=P}}
    else if(rays)for(let i=0;i<3;i++){let p0=null;for(let j=0;j<=cur;j++){const s=Math.min(ft,stop,t0+j*.012),far=clamp((high(ft)-high(s))*PXM/(rays===2?.5:.62)),op=rays===2?clamp(lean(s)/8.5):1,a=px(ray(s,i,rays===2?mix(.03,r1-.025-.15*op,far):0)),b=px(ray(s,i,mix(.035,r1,far)));const age=clamp((ft-s)/(rays===2?1.6:.9)),cA=rays===2?[1,.6,.17,.74]:[...V.mix([1,.72,.3],[.85,.2,.1],age),.62],sp=rays===2?ease(.35,1,op):0,cB=rays===2?[...V.mix([.98,.33,.16],[.5,.08,.52],sp),.72]:[...V.mix([.98,.55,.2],[.8,.16,.12],age),.62];
      if(p0){if(b[1]<1400)quad(R,p0[0],p0[1],b,a,p0[2],p0[3],cB,cA,1);if(b[1]<1200){seg(o,p0[1],b,cB,cB,.75*al,.75*al,.6,rays===2?7:10,.22,0,1);seg(o,p0[0],a,rays===2?ORA:WHITE,rays===2?ORA:WHITE,(rays===2?.6:.5)*al,(rays===2?.6:.5)*al,.6,1,0,0,1)}}p0=[a,b,cA,cB]}}
    if(lines&&ft>stop)for(let i=0;i<3;i++){const P=[];for(let s=stop;s<ft;s+=.012)P.push(px(ray(s,i,mix(.05,rays===2?.15*PS:r1,clamp((ft-s)/.12)))));P.push(px(ray(ft,i,.05)));poly(o,P,WHITE,.62*al*lines,.6,5,.1,1)}
    const sv=A;A*=al*(rays===2?lines:1);G.ribbon(R);A=sv;G.glow(o);
    // the rocket itself
    A=A0;G.model(motions(H.kin,rest),whole(al,1.7),{hidden:0,width:1.05})}  const eye3=p=>{const e=eye(p),f=Math.cos(AZ)*p[0]+Math.sin(AZ)*p[1];return[e[0],e[1],f*Math.cos(EL)+p[2]*Math.sin(EL)]};
  // ---- scenes
  const x25=720/250;
  const tailOf=(ft,x,y,len)=>{const e=eye(spin(quat(ft),[0,0,-.375]));return[x*x25-e[0]*len,y*x25+e[1]*len,Math.log(len)]};
  const LIFT_T=calm(t=>key([[0,0],[1.2,0],[2.5,.72],[3.5,1.05],[4,1.2],[4.5,1.36],[5,1.5],[5.5,1.66],[6.2,1.8],[10,1.8]],t),0,10,.3),LIFT=calm(t=>tailOf(LIFT_T(t)[0],...line([[0,115,250],[1,115,250],[3.5,115,186],[5,113,200],[6,110,238],[7.6,109,252],[10,109,252]],t),key([[0,320],[1,322],[3.5,366],[4.5,420],[6,560],[7.6,625],[10,640]],t)[0]),0,10,.6);
  const liftCam=t=>{const S=LIFT(t);return body(LIFT_T(t)[0],[S[0],S[1],Math.exp(S[2])])};
  // the camera dives from the leaning rocket into its first motor
  const divein=t=>via(liftCam(t),see(bs(VIEWS.cam,t)),sm(7.55,9.25,t));
  function lift(t){const ft=LIFT_T(t)[0],dive=1-ease(7.6,8.35,t),cam=divein(t);aim(cam);const tail=G.project([0,0,-37]),w=ease(5.4,6.4,t)*dive;if(w>0){const c=[tail[0]+2,tail[1]-14],R=c[1]-28,a1=9*Math.PI/180*ease(5.6,6.6,t),o=[],r=[];for(let i=0;i<10;i++){const a=a1*i/10,b=a1*(i+1)/10,p=x=>[c[0]+Math.sin(x)*R,c[1]-Math.cos(x)*R];tri(r,[c,p(a),p(b)],[[.6*w,.09*w,.08*w,.05*w],[.42*w,.06*w,.06*w,.62*w],[.42*w,.06*w,.06*w,.62*w]],1);seg(o,p(a),p(b),[.8,.14,.14],[.8,.14,.14],.9*w,.9*w,1,3,.2,0,1)}seg(o,c,[c[0],c[1]-R],[.85,.25,.25],[.85,.25,.25],.8*w,.8*w,.6,2,.1,0,1);G.ribbon(r);G.glow(o);text(Math.round(9*ease(5.6,6.6,t))+'°',c[0]+Math.sin(a1)*R+22,c[1]-R+26,34,'#a8322f',w,'400','system-ui,sans-serif')}
    flight(ft,cam,1,{rays:1,ground:1-ease(4.6,5.6,t),fade:dive})}  const aim=(c,range=2000)=>{const C=G.camera([0,0,0,c.ls,c.x,c.y,c.k],c.T,range,rot(c.q));C.f=2**c.ls*1000/c.k;C.eye=V.add(c.T,C.r[2],1000/c.k);return C};  // drawn width of something w millimetres wide at p
  const wide=(C,p,w,least)=>Math.max(least,w*C.f/Math.max(V.dot(C.r[2],V.sub(C.eye,p)),5));
  const swing=(t,a)=>t<a?0:8.4*ease(a,a+.85,t)*Math.sin(TAU*(t-a)/1.64)*(1-ease(a+2.2,a+2.62,t));
  const FIRST=1; // the motor shown first
  function one(t){const k=FIRST,col=ease(9.05,9.5,t),pk=ease(11.95,12.5,t),back=ease(12,12.6,t)*.45,out=1-ease(15.2,15.75,t),ang=[0,0,0,0,0,0];ang[k*2]=swing(t,9.55);ang[k*2+1]=swing(t,12.55);const M=motions(H.kin,ang);aim(divein(t));const mine=gimbalOf(k),dim=[.72,.72,.72],near=1-ease(15.05,15.5,t);
    G.model(M,i=>{const p=parts[i],r=p.motion-k*6;if(!mine(p)){return p.layer==='tail'||p.layer==='shell'||p.layer==='tubebody'?{g:0,line:lum(.7,.05*near),inner:0}:null}
      const s=servo(p),name=p.name;if(name==='new_horn'){const c=s[1]?PINK:TEAL,q=s[1]?pk:col;return{g:s[1]?4:3,line:[...V.mix([.85,.85,.85],c,q),A],fill:[...c,.55*q*A],w:1.3,inner:.75}}
      if(s){const c=s[1]?PINK:TEAL,q=s[1]?pk:col;return{g:s[1]?2.2:2.5,line:[...V.mix(dim,c,q),A],fill:s[1]?null:[.07,.075,.075,.8*pk*A],inner:.12,w:1.15}}if(name.startsWith('bar'))return null;
      if(r===1)return{g:1,line:[...V.mix(dim,TEAL,col),.85*A*mix(1,.35,1-out)],fill:[...TEAL,.12*col*out*A],inner:.22};return{g:2,line:[...V.mix(dim,PINK,/^(motor|adapter)/.test(name)?0:pk*.8),.78*A],fill:/^tube/.test(name)?[.12,.115,.12,.85*pk*out*A]:null,inner:/^(motor|adapter)/.test(name)?0:.2}},{hidden:.1,width:.85,contour:()=>1});
    // the two linkages, drawn as rods between their joints
    const d=H.kin[k],P=(m,p)=>at(M[k*6+m],p),rod=(q,h,b,c,al)=>{if(al<=0)return;const o=[],a0=h===3?at(M[k*6+3],q.h):at(M[k*6+5],q.h),a1=P(h,q.A),a2=P(b,q.B),pv=at(M[h===3?0:k*6+1],V.add(d.P,q.n,V.dot(V.sub(q.B,d.P),q.n))),lk=[[a0,a1],[a1,a2],[a2,pv]];for(const[a,z]of lk){const b=V.mix(c,WHITE,.12);seg(o,a,z,b,b,al,al,1.9,3.5,.2)}seg(o,a0,pv,c,c,.5*al,.5*al,.7,1,0);G.glow(o);const w=[];for(const p of[a0,a1,a2,pv]){const q=G.project(p);w.push(q)}ctx.lineWidth=2*view[2];for(const q of w){ctx.globalAlpha=al*A;ctx.beginPath();ctx.arc(q[0]*view[2]+view[0],q[1]*view[2]+view[1],5.2*view[2],0,TAU);ctx.fillStyle='#050505';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke()}};
    rod(d.outer,3,1,TEAL,col*(1-back)*out);rod(d.inner,5,2,PINK,pk*out)}
  // how far the signal has come, in mm: at an even pace along the lead, down the pin and over the trace to the chip.
  // The three are not in step: they reach the chip one after the other, on the three rising notes of the film's music
  const NOTE=[31.73,31.83,31.93],woken=t=>NOTE.reduce((a,n)=>a+ease(n,n+.09,t),0)/3*(.55+.45*ease(31.93,32.25,t));
  const sensed=SENSE.map((S,i)=>{const m=i>>1,n=SENSE[m*2],K=[[24.7+m*.07,0],[30.5+m*.07,strandOf(LEADS[i]).L],[NOTE[m],n.L],[NOTE[m]+3,n.L+90]];return t=>t<K[0][0]?0:key(K,t)[0]});
  function leads(t,C,o){const al=ease(23.5,24.5,t);if(al<=0)return;const seen=ease(29,30.5,t);
    SENSE.forEach((S,i)=>{const L=i%2?S.L:strandLen[i>>1];strand(o,S,sensed[i](t),C,{dark:[.4,.13,.08],lit:[.95,.42,.26],al:x=>al*(x<=L?1:mix(1,seen,clamp((x-L-6)/4))),w:.115})})}  const strandLen=LEADS.filter((_,i)=>i%2===0).map(P=>strandOf(P).L);
  function arrive(o,w,t,k){senseTrace.forEach((P,m)=>{const z=P[P.length-1],a=ease(-.05,.03,t-NOTE[m])*(1-ease(.05,.55,t-NOTE[m]));if(a>0){seg(w,z,z,WHITE,WHITE,a,a,1.6*k,9*k,.8,.6);seg(o,z,z,HOT,HOT,a,a,.5,26*k,.7)}})}  // from the three motors, along the leads, to the board and into the chip
  function journey(t){if(t>38.8)return wash([.52,.21,.12],1);const C=aim(see(bs(VIEWS.cam,t))),M=motions(H.kin,bs(VIEWS.tail,t)),off=ease(20.8,21.35,t),gone=ease(21.35,21.9,t);
    const on=[[16.65,0,1],[17.15,0,0],[15,1,0],[15,1,1],[17.6,2,0],[17.25,2,1]].reduce((a,[s,m,i])=>(a[m*2+i]=(s===15?1:ease(s,s+.3,t))*(1-off),a),[]);
    const enter=ease(15.1,16.3,t),focus=ease(23,23.8,t),lead=1-ease(26.9,27.7,t),far=key([[15,1],[21.4,1],[22,1.4],[22.9,1.3],[23.8,.62],[25,.4],[27,.3],[28.5,.16],[29.8,0]],t)[0],skin=key([[15,1],[21.4,1],[22.6,.55],[23.4,.24],[24.5,.2],[26,.12],[27.5,0]],t)[0],tube=key([[15,.16],[21.5,.16],[23.4,.05],[25.8,.05],[27,.42],[29.5,.36],[31.5,.17],[37,.15]],t)[0],pcbs=key([[24,0],[25.5,.16],[26.8,.22],[27.6,.75],[28.2,1]],t)[0],mine=gimbalOf(0),
      mc=woken(t),im=ease(31.7,32.3,t),ph=read(t),answers=t>32.3&&t<38.2,card=pcbs>0?board(pcbs,mc,im*(answers?mix(.8,1.2,ph<.35?1-ease(.1,.35,ph):ease(.8,1,ph)):1)):null;
    G.model(M,i=>{const p=parts[i],l=p.layer,s=servo(p);if(['pcb','comp','mcu','imu'].includes(l))return card?card(i):null;
      if(l==='shell')return skin>0?{g:9,line:lum(1,.9*skin*enter),inner:.16,w:1.1}:null;if(l==='tubebody'&&skin>.3)return{g:9,line:lum(1,.9*skin*enter),inner:.16,w:1.1};if(l==='tubebody')return{g:1,line:lum(.9,tube*enter),inner:t<24?0:.45};if(l==='mid')return t>23?{g:4,line:lum(.7,.4*ease(23,25,t)*mix(1,.45,ease(29,31,t))),inner:.5}:null;if(l!=='tail')return null;
      const horn=p.name==='new_horn',fade=horn||p.name.startsWith('bar')||(s&&!s[1])?1-gone:1;if(p.name.startsWith('bar')||fade<=0)return null;
      if(s&&(horn||!s[1]||gone<1)){const body=s[1]&&!horn?gone:0;const c=(s[1]?INN:OUT)[s[0]],q=on[s[0]*2+s[1]],shown=s[0]===FIRST?1:enter;return{g:horn?8:5+s[1],line:[...V.mix(V.mix(horn?[.9,.9,.9]:[.55,.55,.55],c,q),[.92,.92,.92],body),mix((horn?1:.95)*fade*shown,.6*far*enter,body)*A],fill:horn?[...V.mix([.1,.11,.13],c,q),.6*fade*A]:null,inner:horn?.75:.14,w:horn?1.25:1}}
      if(focus>0&&mine(p))return{g:7,line:lum(1,mix(.8,1,focus)*mix(.12,1,lead)),inner:.16};
      return far>0?{g:p.name==='ext'?2:3,line:lum(.92,(p.name==='ext'?.17:.6)*far*enter),inner:p.name==='ext'?0:.12}:null},{hidden:g=>g?.1:.015,width:mix(.85,1,ease(26,28,t)),contour:g=>g===9?2:g>1&&g!==4?1:0});
    const o=[],w=[],zoom=C.f/Math.max(V.dot(C.r[2],V.sub(C.eye,MCU)),5)/11.6,k=clamp(zoom,.5,5);
    if(t>21.1&&t<27.5){const q=[];[[21.2,0],[21.3,1],[21.6,2]].forEach(([s,m])=>{const f=ease(s,s+1.9,t)*(1-ease(24.9,25.4,t));if(f>0)flame(q,M,m,54*f,1,C)});G.glow(q);discs(t)}
    leads(t,C,o);if(t>31.6)arrive(o,w,t,k);if(im>0)bus(o,w,t,im,k);if(mc>0)chip(o,mc,zoom,answers?.92+.12*(ph>.7?ease(.7,.78,ph):1-ease(0,.35,ph)):1);G.glow(o);G.glow(w);
    const f=ease(38.55,38.78,t);if(f>0)wash([.52,.21,.12],f)}
  // one read of the sensor every .6 s: chip select goes low, the request leaves on MOSI under the clock, the answer comes back on MISO
  const CYAN=[.38,.72,.88];
  const read=t=>((t-34.1)/.6%1+1)%1;
  function bus(o,w,t,im,k){const p=read(t),dim=V.mix([0,0,0],CYAN,.4),HEAD=[.72,.94,1],q=n=>even(BUS[n],90),low=ease(.98,1,p)+(1-ease(.74,.8,p));
    for(const n of['sck','mosi'])poly(o,BUS[n],dim,.75*im,.62*k,5*k,.3);
    const S=q('sck'),run=p<.7?1-ease(.62,.7,p):0;if(run)for(let i=0;i<S.length-1;i++)if(((i-p*150)%9+9)%9<4.5)seg(o,S[i],S[i+1],CYAN,CYAN,run*im*.7,run*im*.7,.6*k,4*k,.3);
    const along=(P,at,tail,c,head,wd)=>{const n=P.length-1;for(let i=0;i<n;i++){const u=1-i/n,f=x=>x>at?0:x<at-tail?0:1-(at-x)/tail,a=f(u),b=f(u-1/n);if(a||b)seg(o,P[i],P[i+1],c,c,a*im,b*im,wd*k,5*k,.4);const g=x=>clamp(1-Math.abs(x-at)/.045),d=g(u),e=g(u-1/n);if(d||e)seg(w,P[i],P[i+1],head,head,d*im,e*im,wd*1.1*k,4*k,.5,.5)}};
    if(p<.24)along(q('mosi'),p/.21,.35,CYAN,HEAD,.85);
    const M=q('miso'),glow=p>.7?1-ease(.74,1,p)*.55:p<.27?.45*(1-ease(0,.25,p)):0;poly(o,BUS.miso,V.mix(dim,CYAN,.2),.95*im,.8*k,4.5*k,.3);
    if(glow)poly(o,M,V.mix(CYAN,WHITE,.12),u=>glow*im*(.55+.9*(1-u)),1.05*k,6*k,.45);
    if(p>=.26&&p<=.72){const R=M.slice().reverse();along(R,(p-.26)/.38,1.4,V.mix(CYAN,WHITE,.18),HEAD,1.15)}
    poly(o,BUS.cs,V.mix(dim,CYAN,low*.35),im*mix(.7,1,low),.55*k,mix(4,6,low)*k,mix(.2,.35,low));
    const at=pcb(-13.77,193.3),lit=p<.3?1-ease(0,.3,p)*.4:.6*(1-ease(.3,.5,p))+.25;seg(o,at,at,CYAN,CYAN,im*(.6+.4*lit),im*(.6+.4*lit),.1,24*k,.5)}
  const chip=(o,al,zoom,deep=1)=>{if(!al)return;const e=6.25,r=[],h=[.9,.33,.18,.56*deep*al],f=[[-e,-e],[e,-e],[e,e],[-e,e]].map(p=>pcb(p[0],183+p[1]));quad(r,...f,h,h,h,h);G.ribbon(r);const q=[pcb(-e,183-e),pcb(e,183-e),pcb(e,183+e),pcb(-e,183+e),pcb(-e,183-e)];poly(o,q,V.mix(HOT,[1,.62,.36],clamp((zoom-2)/2)),al,1.6*Math.min(zoom,11),7*Math.min(zoom,3),.35);if(zoom<2.5)poly(o,q,[.8,.3,.12],al*clamp(2.5-zoom),.5,30*zoom,.17)};
  const sub=(P,n)=>{const o=[];for(let i=0;i<P.length-1;i++)for(let j=0;j<n;j++)o.push(V.mix(P[i],P[i+1],j/n));o.push(P[P.length-1]);return o};
  // the same line in n equal steps
  const even=(P,n)=>{const l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+Math.hypot(...V.sub(P[i],P[i-1])));const o=[];for(let j=0,i=1;j<=n;j++){const x=l[l.length-1]*j/n;while(i<P.length-1&&l[i]<x)i++;o.push(V.mix(P[i-1],P[i],(x-l[i-1])/(l[i]-l[i-1])))}return o};
  const grow=(P,g)=>{const l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+Math.hypot(...V.sub(P[i],P[i-1])));const e=l[l.length-1]*g,o=[P[0]];for(let i=1;i<P.length;i++){if(l[i]<=e)o.push(P[i]);else{o.push(V.mix(P[i-1],P[i],(e-l[i-1])/(l[i]-l[i-1])));break}}return o};
  const wash=(c,a)=>{const x0=-view[0]/view[2],y0=-view[1]/view[2],x1=x0+W/view[2],y1=y0+Hh/view[2],k=[...c,a],r=[];quad(r,[x0,y0],[x1,y0],[x1,y1],[x0,y1],k,k,k,k,1);G.ribbon(r)};
  // ---- three torques that chase a target
  const TARGET=[[39.13,107.5,165.9],[39.37,120,168.1],[39.5,125.3,168.6],[39.63,128.8,169.6],[39.83,130.1,176.4],[39.93,128.4,178.2],[40.23,118.3,181.6],[40.43,109.4,186.6],[40.7,99.1,187.6],[40.83,93.3,191],[40.93,91.7,194.5],[41.03,92,196.8],[41.23,94.7,202.2],[41.37,97.2,202.6],[41.77,117.4,201.3],[41.83,121,202.4],[41.93,125.9,206.1],[42,127.9,208.8],[42.07,128.7,209.7],[42.17,128,207.1],[42.43,121.1,190.8],[42.53,120,186.4],[42.63,120.9,185.3],[42.73,121.2,186],[42.83,120.4,186],[42.93,118.6,183.6],[43.03,115.2,180.7],[43.2,106.1,179.5],[43.3,102,178],[43.63,93.9,173.4],[43.83,91,166.8],[44.07,89.3,159.3],[44.33,88.4,155.6],[44.43,87.6,157.1],[59,87.8,157]],START=[80*x25,72*x25],PAST=[[38.2,55.3,115],[38.3,56.8,126.5],[38.5,66.5,130.5],[38.7,79.5,136.4],[38.85,92,136.5],[39,106,148]]; // where the target was before the scene
  const J1=[[38.7,186,44],[39.13,190.5,33.1],[39.4,196.4,24.4],[39.53,198.6,22.3],[39.83,191.9,23.5],[39.93,190.2,22.5],[40.07,185.2,21.2],[40.13,181.7,22.2],[40.2,177.8,26.1],[40.27,172.6,34.7],[40.37,162.8,52.2],[40.53,147.2,85.2],[40.6,142.7,95],[40.63,140.6,98.2],[40.7,137.3,101.4],[40.77,135.1,101.4],[40.83,135,100.2],[41,141.8,92.5],[41.1,147.5,89.8],[41.23,155.2,90.6],[41.4,160.5,96.4],[41.5,165.7,97.9],[41.73,177.8,95.3],[41.97,196.5,94.3],[42.07,203.1,93.6],[42.17,208,91],[42.5,222,77.8],[42.77,233.2,73.2],[42.93,237.3,69.7],[42.97,232.7,68.9],[43,230.7,67.9],[43.03,231.6,67.1],[43.07,235.2,66.4],[43.23,226.8,64.8],[43.5,216.2,56.6],[43.6,209.9,56.8],[43.8,196.3,60.1],[43.97,187.7,61.3],[44.2,180.3,61.7],[44.4,178.1,62],[44.63,180.8,65.4],[44.8,186.4,70.9],[45,197,79.2],[45.17,208.1,86.5],[45.4,224,94.4],[45.6,233.4,97.3],[45.77,235.7,95.9],[46.03,229.7,86.5],[46.37,215.2,68.4],[46.6,200.9,53.6],[46.9,178.8,35.6],[47.03,169.7,32.1],[47.2,156.7,29.7],[47.37,141.1,30.9],[47.53,131,38.3],[47.63,125,44.3],[47.77,119.3,54.3],[47.9,116.1,65.6],[48,115.6,74],[48.17,119.4,87.6],[48.3,126.4,96.9],[48.47,139.8,105.6],[48.67,161,111.4],[48.8,176.6,112.8],[49.03,203.5,112.2],[49.23,222,110.1],[49.43,233.8,106.7],[49.53,236.4,104.3],[49.63,237.2,100.9],[49.83,232.9,91],[50.07,219.8,73.6],[50.23,206.1,58.5],[50.43,186.6,41.6],[50.5,179.6,37.1],[50.6,168,33.1],[50.77,150.4,29.6],[50.9,140.5,31.1],[51.03,132.1,37.7],[51.17,126.1,48.7]],J2=[[38.7,170,60],[39.07,179.9,58.2],[39.3,191.1,56.9],[39.37,192.4,55.9],[39.5,190.9,49.6],[39.6,189.4,48],[39.67,187.7,49.2],[39.87,183.2,56.3],[40.1,179.8,54.5],[40.17,179.9,57.6],[40.23,180.9,64],[40.53,184.3,108.2],[40.6,184.6,115.6],[40.7,183,122.2],[40.77,181,124],[40.87,179.4,124.4],[41.07,181.9,118.2],[41.13,183.3,117.8],[41.33,184,121.8],[41.43,186.2,122.9],[41.53,190.2,120.9],[41.8,196.8,114.3],[41.97,201.3,114],[42.07,201.2,113.2],[42.17,198.8,108.6],[42.47,187.1,87.3],[42.57,186,82.2],[42.73,185.9,78.1],[42.83,184.3,75.4],[42.97,181.3,69.2],[43.03,179,67.3],[43.1,176.3,63],[43.5,161.1,51.4],[43.7,151.9,51.1],[43.9,146.6,49.2],[44.1,144.4,46.9],[44.5,144.7,44.9],[44.6,146.9,44.2],[44.73,152.3,42.7],[45.07,172.1,40.8],[45.3,183.5,45.2],[45.47,186.2,51.7],[45.63,183.4,59.7],[45.87,173,68.5],[46.03,165.7,71.7],[46.23,160.7,71.2],[46.33,160.4,68.8],[46.47,161.7,63.3],[46.8,170.3,42.4],[46.9,171.2,40.9],[46.93,171.3,39.2],[47.07,171.5,23.2],[47.13,171.2,18.9],[47.23,168.1,15.8],[47.3,164.5,13.2],[47.4,156,9.8],[47.53,142.4,8.5],[47.8,110.1,12.3],[47.93,96.3,15.9],[48.07,87.2,19.1],[48.17,84.7,20.8],[48.23,85.5,21.5],[48.3,88.3,21.9],[48.37,93.1,21.8],[48.43,100,21.2],[48.57,118.2,19.3],[48.8,158.2,15.8],[48.97,184.7,16.2],[49.1,199.6,19.7],[49.17,204.4,22.6],[49.23,207.2,26.4],[49.33,207.5,33.3],[49.47,201.7,44.3],[49.6,190.9,55.6],[49.73,178.5,65],[49.87,168,70.9],[49.97,162.7,72],[50.13,160.3,70.1],[50.23,162.5,63.7],[50.4,168.9,49.8],[50.5,172.2,40],[50.6,171.2,28.6],[50.7,168.2,17.8],[50.77,165.7,13.6],[50.87,161.2,12.9],[50.97,154.4,13.2],[51.17,135.3,16.4]];
  const soft=(K,t)=>{let i=0;while(i<K.length-2&&K[i+1][0]<t)i++;const a=K[i],b=K[i+1],p=K[i-1]||a,q=K[i+2]||b,h=b[0]-a[0],s=clamp((t-a[0])/h);return[1,2].map(k=>{const m0=a===p?0:(b[k]-p[k])/(b[0]-p[0])*h,m1=b===q?0:(q[k]-a[k])/(q[0]-a[0])*h;return(2*s*s*s-3*s*s+1)*a[k]+(s*s*s-2*s*s+s)*m0+(3*s*s-2*s*s*s)*b[k]+(s*s*s-s*s)*m1})};
  const pt=(K,t)=>K(t).map(v=>v*x25),EASED=[[TARGET,.13],[J1,.12],[J2,.12]].map(([K,g])=>calm(t=>soft(K,t),K[0][0],51.6,g));
  // ---- a surface with one lowest point, drawn in perspective: the cost of every choice.
  // The hollow is a paraboloid near its bottom and opens onto rolling ground. at: where the bottom of the first hollow falls in the frame;
  // shift: how far it has moved; ground: how much of the land around is lit
  const PITCH=.794,LAND=(x,y)=>24*Math.sin(x*.0061+.6)*Math.cos(y*.0053-.4)+15.4*Math.sin(x*.0037-y*.0069+1.9)+8.4*Math.sin(x*.0113+y*.0041),
    height=(x,y,c)=>{const a=x-c[0],b=y-c[1],r=a*a+b*b;return 200*(1-Math.exp(-r/45000))+90*(1-Math.exp(-r/2.4e5))+LAND(x,y)*(1-Math.exp(-r*r/3.2e9))};
  const cost=prog(gl,HEADER+`layout(location=0)in vec2 a;uniform vec2 uB;out vec2 p;
float land(vec2 p){return 24.*sin(p.x*.0061+.6)*cos(p.y*.0053-.4)+15.4*sin(p.x*.0037-p.y*.0069+1.9)+8.4*sin(p.x*.0113+p.y*.0041);}
void main(){p=a+uB;float r=dot(a,a),h=200.*(1.-exp(-r/45000.))+90.*(1.-exp(-r/2.4e5))+land(p)*(1.-exp(-r*r/3.2e9));gl_Position=clip(cam(vec3(p,h)));}`,`#version 300 es
precision highp float;in vec2 p;out vec4 o;uniform vec2 uB;uniform float uA,uG;
float land(vec2 p){return 24.*sin(p.x*.0061+.6)*cos(p.y*.0053-.4)+15.4*sin(p.x*.0037-p.y*.0069+1.9)+8.4*sin(p.x*.0113+p.y*.0041);}
float h(vec2 p){vec2 a=p-uB;float r=dot(a,a);return 200.*(1.-exp(-r/45000.))+90.*(1.-exp(-r/2.4e5))+land(p)*(1.-exp(-r*r/3.2e9));}
float ring(float q,float at,float w){return 1.-smoothstep(w,w+1.,abs(q-at)/fwidth(q));}
void main(){vec2 d=p-uB;float q=length(d)/139.,e=1.5,x=h(p+vec2(e,0))-h(p-vec2(e,0)),y=h(p+vec2(0,e))-h(p-vec2(0,e));
 vec3 n=normalize(vec3(-x,-y,2.*e));float light=max(dot(n,normalize(vec3(.62,.3,.62))),0.),deep=exp(-dot(d,d)/52000.);
 float grey=(.085+.42*pow(light,1.5))*(1.-.42*deep)*(1.-smoothstep(420.,980.,length(p*vec2(1.,.8))));vec3 g=vec3(.95,1.,.98)*grey;
 for(int i=1;i<8;i++)g+=vec3(.95,1.,.98)*ring(q,1.+float(i)*.36,.35)*(.1-.011*float(i));
 vec3 c=mix(mix(vec3(1.,.9,.55),vec3(1.,.66,.25),uG),mix(vec3(1.,.62,.22),vec3(1.,.5,.19),uG),smoothstep(0.,.24,q));c=mix(c,vec3(1.,.4,.17),smoothstep(.2,.46,q));c=mix(c,vec3(1.,.15,.22),smoothstep(.44,.7,q));c=mix(c,vec3(.62,.09,.4),smoothstep(.68,.88,q));c=mix(c,vec3(.24,.08,.36),smoothstep(.86,1.,q));
 c*=.8+.3*light;for(int i=0;i<7;i++)c+=vec3(1.,.72,.78)*ring(q,.36+float(i)*.105,.2)*mix(.16,.34,float(i)/6.)*(1.-.5*uG);
 float in_=1.-smoothstep(1.-fwidth(q),1.+fwidth(q),q);in_=mix(in_,1.-smoothstep(.8,1.12,q),uG);vec4 k=mix(vec4(g*uG,uG),vec4(c,1),in_);if(k.a<.01)discard;o=k*uA;}`);
  const cv3=gl.createVertexArray(),CN=190;gl.bindVertexArray(cv3);{const g=u=>Math.sign(u)*Math.abs(u)**1.7*1500,P=new Float32Array((CN+1)**2*2),I=new Uint32Array(CN*CN*6);let k=0;for(let j=0;j<=CN;j++)for(let i=0;i<=CN;i++){P[k++]=g(i/CN*2-1);P[k++]=g(j/CN*2-1)}k=0;for(let j=0;j<CN;j++)for(let i=0;i<CN;i++){const a=j*(CN+1)+i,b=a+CN+1;for(const x of[a,a+1,b,b,a+1,b+1])I[k++]=x}
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,P,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);gl.bindVertexArray(null)}
  function hollow({at,pitch,yaw=0,ground,al,k,shift=[0,0]}){const C=aim({q:ypr(yaw,pitch),T:[0,0,0],x:at[0],y:at[1],ls:0,k},3000);
    gl.useProgram(cost.p);G.common(cost.u);gl.uniform2f(cost.u.uB,shift[0],shift[1]);gl.uniform1f(cost.u.uA,al*A);gl.uniform1f(cost.u.uG,ground);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindVertexArray(cv3);gl.drawElements(gl.TRIANGLES,CN*CN*6,gl.UNSIGNED_INT,0);gl.disable(gl.DEPTH_TEST);
    const h=1-ground;if(h>0){const g=[];seg(g,at,at,[.5,.03,.12],[.5,.03,.12],h*al,h*al,1,132,.55,0,1);G.glow(g)}return C}  function torques(t){const[TARGET,J1,J2]=EASED,e=pt(TARGET,t),still=t>44.6;if(t<50.75)hollow({at:e,pitch:PITCH,ground:0,al:1,k:.2});
    // surface swept by the last positions
    const T0=still?Math.max(44.5,t-3.6):t-.55,n=still?Math.ceil((t-T0)/.022):24,r=[],o=[];let p=null;for(let i=0;i<=n;i++){const s=mix(T0,t,i/n),a=pt(J1,s),b=pt(J2,s),z=still?e:pt(TARGET,s),f=still?.55+.45*i/n:i/n,q=[a,b,z,f];if(p&&s>38.7){const w=still?(.17+.3*clamp(1-(t-s)/1.3))*(.88+.12*Math.sin(i*2.4)):.62*f*(.85+.15*Math.sin(i*2.4));const k=[...V.mix([.68,.66,.66],[1,.8,.78],f),w],k0=still?k:[...k.slice(0,3),w*.9];for(const[u,v,x,y]of[[START,START,a,p[0]],[p[0],a,b,p[1]],[p[1],b,z,p[2]]])quad(r,u,v,x,y,k0,k,k,k0,1);seg(o,p[0],a,WHITE,WHITE,.3*f,.3*f,.5,1,0,0,1);seg(o,p[1],b,WHITE,WHITE,.3*f,.3*f,.5,1,0,0,1)}p=q}
    G.ribbon(r);const a=pt(J1,t),b=pt(J2,t);for(const[u,v]of[[START,a],[a,b],[b,e]])seg(o,u,v,WHITE,WHITE,1,1,1.8,6,.3,0,1);cross(o,START);cross(o,a);cross(o,b);star(o,e,13);
    if(t<46.4){const q=PAST.filter(p=>p[0]>t-2.3).map(p=>[p[1]*x25,p[2]*x25]);for(let s=Math.max(39.15,t-2.3);s<=Math.min(t,44.5);s+=.04)q.push(pt(TARGET,s));if(q.length>1)poly(o,q,[.8,.1,.16],.8*(1-ease(44.4,46,t)),1.2,3,.25,1)}G.glow(o);
    const l=ease(39,39.4,t),m=(p,q,dx,dy)=>[(p[0]+q[0])/2+dx,(p[1]+q[1])/2+dy];tau('1',...m(START,a,-16,-26),l);tau('2',...m(a,b,12,-14),l);tau('3',...m(b,e,22,8),l)}
  const qv=gl.createVertexArray();gl.bindVertexArray(qv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  // the hollow wanders while the rocket flies on, and comes back
  const DRIFT=calm(t=>key([[54.9,0,0],[56.1,105,-34],[57.2,62,30],[58.2,-28,14],[58.9,0,0]],t),50,60,.22);
  // the point: a ball let go on the slope, with the surface's own pull and a little friction
  const ROLL0=51.55,DROP=(()=>{const h=1/240,P=[];let p=[250,330],v=[-300,-60];for(let t=ROLL0;t<60;t+=h){const c=DRIFT(t),e=1,gx=(height(p[0]+e,p[1],c)-height(p[0]-e,p[1],c))/2,gy=(height(p[0],p[1]+e,c)-height(p[0],p[1]-e,c))/2,g=1500/(1+gx*gx+gy*gy);P.push(p.slice());v=[v[0]-(g*gx+2.1*v[0])*h,v[1]-(g*gy+2.1*v[1])*h];p=[p[0]+v[0]*h,p[1]+v[1]*h]}return P})();
  const ball=t=>{const x=clamp((t-ROLL0)*240,0,DROP.length-1.001),i=x|0,s=x-i,w=1-sm(58.9,59.45,t);return[0,1].map(k=>mix(DROP[i][k],DROP[i+1][k],s)*w)};
  // one camera move: from the side, low over the rim, up and over until it looks straight down
  const OVER=calm(t=>key([[50.7,PITCH,.2,0],[51.5,.6,.5,.1],[52.6,.62,.55,.22],[54.2,1.05,.4,.3],[55.6,1.38,.3,.32],[59,1.5,.2,.32]],t),50,60,.35);
  const BURST=59.45;
  function costScene(t){const[pitch,k,yaw]=OVER(t),e=pt(EASED[0],50.75),w=sm(50.9,53,t),at=[mix(e[0],GOAL[0],w),mix(e[1],GOAL[1],w)],lit=ease(50.75,52,t)*(1-ease(58.7,59.5,t)),c=DRIFT(t),dim=1-ease(58.7,59.45,t);
    const C=hollow({at,pitch,yaw,k,ground:lit>.001||t>55?Math.max(lit,t>55?1:0):0,al:t>55?dim:1,shift:c}),on=(p,u,up=2)=>[p[0],p[1],height(p[0],p[1],DRIFT(u))+up],o=[],s=ball(t),z=G.project(on(s,t));
    // where it has been
    const from=Math.max(ROLL0,t-1.5),P=[];for(let u=t;u>from;u-=.02)P.push(on(ball(u),t));P.push(on(ball(from),t));if(t>ROLL0&&P.length>1)poly(o,P,V.mix([1,.62,.25],WHITE,.35),u=>.75*(1-u)**1.5*dim,1.1,4,.3);
    for(let i=0;i<5;i++){const u=51.95+i*.36,a=ease(u,u+.2,t)*(1-ease(55,55.8,t));if(a>0)cross(o,G.project(on(ball(u),t)),5.5,.75*a)}
    if(t>ROLL0){const h=ease(53.4,54.2,t)*dim;if(h){const g=[];seg(g,z,z,[.9,.72,.35],[.9,.72,.35],h,h,0,30,.3,0,1);G.glow(g,true)}const pull=1-.55*ease(59.05,BURST,t);star(o,z,mix(14,23,ease(52.5,54,t))*pull,ease(ROLL0,ROLL0+.25,t));if(h)star(o,z,20*pull,h);seg(o,z,z,WHITE,WHITE,1,1,4.4,9,.6,1,1)}G.glow(o)}  // ---- 2400 of the real searches, all ending at the same point. Light adds up in a float buffer, then bloom and tone curve
  const DN=2400,DS=54,DV=new Int16Array(desc,0,DN*DS*2),DE=new Uint8Array(desc,DN*DS*4,DN),GOAL=[250,454],DK=1050/25000,stepOf=s=>(s<20?s:2*s-19)/87;
  const HV=HEADER+`layout(location=0)in vec2 a;layout(location=1)in float e;uniform float uK,uPt;out float u,g;vec2 at(vec2 q){return vec2(${GOAL})+q*uK;}
void main(){gl_Position=flat2(at(a));gl_PointSize=max(uPt*uV.z,1.);int s=gl_VertexID%${DS};u=float(s<20?s:2*s-19)/87.;g=e;}`,
    FQ=`#version 300 es
precision highp float;in vec2 q;uniform sampler2D uT0,uT1;uniform vec2 uD;uniform float uA;out vec4 o;`,
    QV=`#version 300 es
layout(location=0)in vec2 a;out vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0,1);}`,
    hl=prog(gl,HV,`#version 300 es
precision highp float;in float u,g;uniform float uH,uL,uG,uW;out vec4 o;void main(){if(u>uH||u<uL-.1)discard;float f=clamp((u-g)/.45,0.,1.);vec3 c=u<g?vec3(.93,.96,1.)*.66:mix(vec3(1.,.13,.08),vec3(1.,.31,.14),f);o=vec4(c*uG*(uL>0.?smoothstep(uL-.1,uL,u):1.)*(1.+2.6*uW*exp(-(uH-u)/.022)),1);}`),
    hp=prog(gl,HV,`#version 300 es
precision highp float;uniform vec3 uL;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;o=vec4(uL*(exp(-r*4.)-.018),1);}`),
    hb=prog(gl,QV,FQ+`void main(){vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);c+=min(texture(uT0,q+uD*float(i)).rgb,vec3(3))*g;w+=g;}o=vec4(c/w,1);}`),
    ht=prog(gl,QV,FQ+`void main(){vec3 c=texture(uT0,q).rgb+texture(uT1,q).rgb*.55;c=pow(1.-exp(-c*1.35),vec3(.95));o=vec4(c*uA,1);}`);
  const vbo=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b},attr=(i,n,ty,norm)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,ty,norm,0,0)};
  const va=gl.createVertexArray();gl.bindVertexArray(va);vbo(DV);attr(0,2,gl.SHORT,false);{const e=new Uint8Array(DN*DS),x=new Uint32Array(DN*(DS-1)*2);let j=0;for(let i=0;i<DN;i++){e.fill(DE[i],i*DS,i*DS+DS);for(let k=0;k<DS-1;k++){x[j++]=i*DS+k;x[j++]=i*DS+k+1}}vbo(e);attr(1,1,gl.UNSIGNED_BYTE,true);vbo(x,gl.ELEMENT_ARRAY_BUFFER)}
  const hv=gl.createVertexArray(),heads=new Float32Array(DN*2+2);gl.bindVertexArray(hv);const hbuf=vbo(heads,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);attr(0,2,gl.FLOAT,false);gl.bindVertexArray(null);
  const half=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');let F=null;
  function dropCloud(){if(!F)return;F.t.forEach(x=>gl.deleteTexture(x));F.f.forEach(x=>gl.deleteFramebuffer(x));gl.deleteRenderbuffer(F.rb);F=null}
  function cloudBuffers(){if(F&&F.W===W&&F.H===Hh)return;dropCloud();const fm=half?gl.RGBA16F:gl.RGBA8,ty=half?gl.HALF_FLOAT:gl.UNSIGNED_BYTE,t=[],f=[],w=Math.max(1,W>>2),h=Math.max(1,Hh>>2);gl.activeTexture(gl.TEXTURE0);
    for(const[a,b]of[[W,Hh],[w,h],[w,h]]){const x=gl.createTexture(),y=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,x);gl.texImage2D(gl.TEXTURE_2D,0,fm,a,b,0,gl.RGBA,ty,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.bindFramebuffer(gl.FRAMEBUFFER,y);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,x,0);t.push(x);f.push(y)}
    const rb=gl.createRenderbuffer(),y=gl.createFramebuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,Math.min(4,(gl.getInternalformatParameter(gl.RENDERBUFFER,fm,gl.SAMPLES)||[0])[0]||0),fm,W,Hh);gl.bindFramebuffer(gl.FRAMEBUFFER,y);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rb);f.push(y);F={W,H:Hh,w,h,t,f,rb}}
  function cloud(t,al){cloudBuffers();const gone=1.1*ease(64.75,66.25,t)**1.5,u=clamp((t-60.65)/3.35)**1.45,x=u*87,k=x<20?Math.min(19,Math.floor(x)):Math.min(DS-2,Math.floor((x+19)/2)),a=stepOf(k)*87,fr=clamp((x-a)/(stepOf(k+1)*87-a)),end=clamp((u-.8)/.2);
    for(let i=0;i<DN;i++){const o=(i*DS+k)*2;heads[i*2]=mix(DV[o],DV[o+2],fr);heads[i*2+1]=mix(DV[o+1],DV[o+3],fr)}
    gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,F.f[3]);gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE);
    gl.useProgram(hl.p);G.common(hl.u);gl.uniform1f(hl.u.uK,DK);gl.uniform1f(hl.u.uPt,1);gl.uniform1f(hl.u.uH,u);gl.uniform1f(hl.u.uL,gone);gl.uniform1f(hl.u.uG,GAIN*view[2]);gl.uniform1f(hl.u.uW,1-clamp((u-.85)/.15));gl.bindVertexArray(va);gl.drawElements(gl.LINES,DN*(DS-1)*2,gl.UNSIGNED_INT,0);
    gl.useProgram(hp.p);G.common(hp.u);gl.uniform1f(hp.u.uK,DK);gl.bindVertexArray(hv);gl.bindBuffer(gl.ARRAY_BUFFER,hbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,heads);const dot=(size,c,m,first,n)=>{gl.uniform1f(hp.u.uPt,size);gl.uniform3f(hp.u.uL,c[0]*m,c[1]*m,c[2]*m);gl.drawArrays(gl.POINTS,first,n)},ph=1-clamp((u-.7)/.3);
    if(ph>0)dot(3.6+1.2*(1-ease(61,62,t)),[.62,.6,.57],.62*ph*(1+1.6*(1-ease(61,62,t))),0,DN);if(end>0){dot(95,[1,.74,.42],.4*end,DN,1);dot(26,[1,.74,.42],2.2*end,DN,1)}
    gl.disable(gl.BLEND);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.f[3]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.f[0]);gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindVertexArray(qv);gl.activeTexture(gl.TEXTURE0);const pass=(from,to,dx,dy)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,F.f[to]);gl.viewport(0,0,F.w,F.h);gl.bindTexture(gl.TEXTURE_2D,F.t[from]);gl.uniform2f(hb.u.uD,dx,dy);gl.drawArrays(gl.TRIANGLES,0,3)},B=1.6*view[2];gl.useProgram(hb.p);gl.uniform1i(hb.u.uT0,0);pass(0,1,B/F.w,0);pass(1,2,0,B/F.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);gl.useProgram(ht.p);gl.uniform1i(ht.u.uT0,0);gl.uniform1i(ht.u.uT1,1);gl.uniform1f(ht.u.uA,al);gl.bindTexture(gl.TEXTURE_2D,F.t[0]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,F.t[2]);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  const GAIN=.122;
  // the point where they all end gathers their light, then parts into the six answers. Each goes to its own pad of the chip and,
  // without stopping being the same light, on along its trace and its wire to the servo
  const onWire=(S,x)=>{x=clamp(x,0,S.L-1e-3);let a=0,b=S.l.length-1;while(b-a>1){const m=(a+b)>>1;if(S.l[m]<=x)a=m;else b=m}return V.mix(S.p[a],S.p[b],(x-S.l[a])/(S.l[b]-S.l[a]))};
  const orb=(o,p,c,a,r)=>{const w=V.mix(c,WHITE,.75);for(const[h,k,l]of[[4,.95,w],[9,.6,V.mix(c,WHITE,.25)],[21,.42,c],[46,.13,c]])seg(o,p,p,l,l,a,a,0,h*r,k,0,1)};
  function lights(t){const k=ease(64.2,65.6,t);if(k<=0)return;const q=[],full=ease(65,66.2,t);if(t>66)aim(see(bs(VIEWS.back,t)));for(let i=0;i<6;i++){const d=Math.abs(i-2.5)*.04,s=sm(66.12+d,67.05+d,t),p=s>0?G.project(onWire(SIX[i].S,sent[i](t))):GOAL,x=mix(GOAL[0],p[0],s),y=mix(GOAL[1],p[1],s),c=V.mix([1,.85,.55],SIX[i].c,sm(66.2,66.9,t)),a=k*(1-ease(HIT[i]-.03,HIT[i]+.15,t));if(a>0)orb(q,[x,y],c,a*mix(.42,1,s),mix(1+.5*full,mix(.62,.4,ease(68.2,70,t)),s))}G.glow(q,true)}
  function searches(t){const o=[];if(t<61){const x=t-BURST,lag=mix(.2,.05,ease(59.8,60.5,t)),fade=ease(0,.06,x)*(1-ease(60.35,60.95,t)),lum=mix(.05,1,ease(.08,.75,x)**1.15),hot=1-ease(.1,.8,x);
      // every search flies out at its own pace to the place where it will start
      if(fade>0)for(let i=0;i<DN;i++){const k=i*DS*2,X=DV[k]*DK,Y=DV[k+1]*DK,n=2+2.2*((i*.754)%1),h=u=>1-(1-clamp(u/1.35))**n,s=h(x),e=h(x-lag),a=lum*(.4+.6*((i*.377)%1))*fade,c=V.mix([.93,.95,1],[1,.8,.5],hot*(.35+.65*((i*.618)%1)));if(s>0)seg(o,[GOAL[0]+X*s,GOAL[1]+Y*s],[GOAL[0]+X*e,GOAL[1]+Y*e],c,V.mix(c,[1,.62,.28],hot*.6),a,a*.12,[.75,.35],1.2,.1,0,1)}
      // the flash: it opens at once and dies slowly, with four long rays
      if(x>=0&&x<1.2){const up=ease(0,.09,x),f=up*Math.exp(-x/.2),R=mix(12,1,Math.exp(-x/.16));for(const[r,k,c]of[[5,1,[1,1,1]],[13,.8,[1,.95,.86]],[30,.42,[1,.84,.58]],[62,.16,[1,.66,.36]]])seg(o,GOAL,GOAL,c,c,f,f,0,r*(1+.16*R),k,0,1);
        for(const[u,v,l]of[[1,0,1],[-1,0,1],[0,1,.8],[0,-1,.8]]){const L=(15+230*(1-Math.exp(-x/.13)))*l;seg(o,GOAL,[GOAL[0]+u*L,GOAL[1]+v*L],[1,.97,.92],[1,.86,.66],Math.exp(-x/.17),0,[1.5,.4],4,.35,0,1)}}
      G.glow(o,true)}
    if(t>60.1)cloud(t,A*(1-ease(65.95,66.35,t))*ease(60.1,60.85,t));if(t<66.1)lights(t)}  // where each signal is, in mm: off the pad, along the trace, up the pin and down the lead, never stopping
  const HIT=[72.74,72.68,72.65,72.53,72.42,72.3],sent=SIX.map((s,i)=>{const K=[[67.2+i*.03,0],[67.75+i*.02,1],[68.5,s.T*.42],[69.5,s.T+9],[HIT[i],s.S.L],[HIT[i]+2,s.S.L+90]];return t=>t<K[0][0]?0:key(K,t)[0]});
  const EARTH=[.5,.33,.2];  // ---- the answer leaves the chip and runs to the six servos
  const backCam=t=>via(see(bs(VIEWS.back,t)),simCam(t),sm(73.9,75.7,t));
  function answer(t){const C=aim(backCam(t)),zoom=C.f/Math.max(V.dot(C.r[2],V.sub(C.eye,MCU)),5)/12,far=ease(70,71.6,t),M=motions(H.kin,bs(VIEWS.answer,t));
    const on=[0,0,0,0,0,0],flash=i=>ease(HIT[i]-.02,HIT[i]+.12,t)*(1-ease(HIT[i]+.15,HIT[i]+1,t));SIX.forEach((s,i)=>on[s.m*2+s.inner]=ease(HIT[i],HIT[i]+.2,t));
    const tail=ease(70.2,71.6,t),shown=ease(67.05,67.7,t),card=board((1-far)*shown,1,0);
    if(shown)G.model(M,i=>{const p=parts[i],l=p.layer,q=servo(p);if(['pcb','comp','mcu','imu'].includes(l))return far<1?card(i):null;
      if(l==='shell')return null;if(l==='tubebody')return{g:1,line:lum(.9,mix(.17,.1,tail)*shown),inner:.45};if(l==='mid')return{g:4,line:lum(.7,.4*(1-ease(71.8,72.6,t))*shown),inner:.5};if(l!=='tail'||!tail||p.name.startsWith('bar'))return null;
      if(q){const c=(q[1]?INN:OUT)[q[0]],n=on[q[0]*2+q[1]],horn=p.name==='new_horn';return{g:horn?8:5+q[1],line:[...V.mix(horn?[.8,.8,.8]:[.5,.5,.55],c,n),(horn?mix(.72,.95,n):mix(.5,.95,n))*A*tail],fill:horn?[...V.mix([.02,.02,.03],c,n),.6*tail*A]:null,inner:horn?.6:.14,w:horn?1.1:1}}
      return{g:p.name==='ext'?2:3,line:lum(.92,(p.name==='ext'?.17:.42)*tail),inner:p.name==='ext'?0:.14}},{hidden:g=>g?.1:.015,contour:g=>g>1&&g!==4?1:0});
    const o=[],w=[];if(far<1){const sv=A;A*=1-far;chip(o,ease(67.1,67.7,t),zoom,1.15);A=sv}
    const ppm=wide(C,SIX[2].S.p[0],1,0),late=ease(71.8,73.4,t),trace=ease(67.25,67.95,t)*(1-far),lead=ease(68.2,69.1,t);
    if(lead>0){const al=lead*mix(.32,.12,late);for(const S of SPARE)strand(o,S,-9,C,{dark:EARTH,lit:EARTH,al,w:.12,least:.7})}
    SIX.forEach((s,i)=>{if(t>67.2)strand(o,s.S,sent[i](t),C,{dark:V.mix([0,0,0],s.c,.4),lit:s.c,al:x=>mix(mix(trace*.42,(1-far)*ease(0,.5,sent[i](t)),clamp((sent[i](t)-x)/(2*Math.min(1.6,7/ppm))+.5)),lead,clamp((x-s.T-6)/6))*mix(1,.85,late),w:Math.min(.15,2.4/ppm),least:.95,tail:Math.min(10,70/ppm),near:Math.min(1.6,9/ppm),front:V.mix(s.c,WHITE,.6),lead:.8});
      const q=on[s.m*2+s.inner];if(q>0){const e=s.S.p[s.S.p.length-1],f=flash(i),g=V.mix(s.c,WHITE,.18*f),b=mix(1,.62,ease(HIT[i]+.5,HIT[i]+1.6,t));seg(o,e,e,g,g,q*b,q*b,.1,40+16*f,.62+.38*f);seg(o,e,e,g,g,q*b,q*b,.1,95+25*f,.2+.32*f);if(f>0)seg(w,e,e,g,g,.7*f,.7*f,2,24,.85)}});
    const f=ease(71.9,73.2,t);if(f>0)for(let j=0;j<3;j++)flame(o,M,j,64*f,1,C);G.glow(o);G.glow(w);if(t<73.2)lights(t)}  // ---- simulated launches, folded into one envelope
  const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)},SIM=Array.from({length:460},(_,i)=>[rnd(i)*TAU,rnd(i+.3)*2-1,rnd(i+.6),rnd(i+.8)]);
  // half width of the bundle of launches at 79 s, measured on the reel
  const WID=[[245,2],[290,3],[350,7],[395,3.5],[420,7],[450,20],[486,33],[520,26],[545,12],[562,5],[580,30],[610,90],[640,125],[665,134],[690,125],[715,85],[735,35],[752,10]];
  // Each launch is one line: time goes up, tilt goes sideways. They start tilted (the dome), come upright at 745,
  // sway once (red), once more (yellow) and stay straight. The lines are sorted by time, so what is drawn ends at the rocket.
  const APEX=746,X0=360,FAN=(()=>{const N=4600,n=14,B=[];for(let j=0;j<n;j++)for(let i=0;i<N;i++){const R=.05+1.08*rnd(i+.11)**.85,a0=TAU*rnd(i+.47),sw=(rnd(i+.71)-.5)*3.6,lift=10-40*rnd(i+.37)**2.5,wait=.22*rnd(i+.93),p=u=>{const w=1-u/n,a=a0+sw*w*w,r=R*w*(1+.05*Math.sin(5*w+a0));return[X0+520*r*Math.cos(a),APEX+(215+34*rnd(i+.59))*w*w+r*86*Math.sin(a)+lift*w*(1-w)*4]},
      v=u=>{const w=1-u/n;return .046*mix(.14,1,ease(0,.72,w))*(1-ease(.9,1,w)*.4)},c=u=>V.mix([1,.68,.65],[.86,.88,.92],clamp((1-u/n)*2.1)),a=p(j),b=p(j+1),ca=c(j),cb=c(j+1);B.push(a[0],a[1],0,1+j/n+wait,b[0],b[1],0,1+(j+1)/n+wait,...ca,v(j),...cb,v(j+1),.38,1,0,0)}return new Float32Array(B)})();  const flameColour=y=>y<430?V.mix([1,.98,.9],[1,.9,.55],clamp((y-280)/150)):y<560?V.mix([1,.88,.55],[1,.6,.22],(y-430)/130):V.mix([1,.55,.22],[.97,.26,.14],clamp((y-560)/85));
  const SWAY=(()=>{const n=64,N=300,B=[],Y=j=>APEX-(APEX-246)*j/n;for(let j=0;j<n;j++){const y0=Y(j),y1=Y(j+1),h0=key(WID,y0)[0],h1=key(WID,y1)[0],c0=flameColour(y0),c1=flameColour(y1),red=y0>560,a=red?.055:.045;for(let i=0;i<N;i++){const[ph,,r2]=SIM[i],m=.12+.88*Math.sqrt(rnd(i+.21)),x=(y,h)=>X0+h*m*Math.cos(ph+(y-245)/507*(1+2*r2));if(!red&&i%2)continue;seg(B,[x(y0,h0),y0],[x(y1,h1),y1],c0,c1,a,a,.5,1,0,0,1)}}
    const rows=[];let k=0;for(let j=0;j<n;j++){k+=Y(j)>560?N:N/2;rows.push(k)}return{a:new Float32Array(B),rows,row:y=>clamp((APEX-y)/(APEX-246))*n}})();
    // where the rocket's tail is in the frame
    const CLIMB=calm(t=>key([[73.5,985],[75.3,985],[75.75,905],[76.05,800],[76.4,705],[76.8,612],[77.2,519],[77.6,425],[78,345],[78.4,288],[78.8,256],[79.2,247],[81,247]],t),73,81,.16);
    const simCam=t=>({q:ypr(4,.23),T:[0,0,-37],x:X0,y:CLIMB(t)[0]-7,ls:-.048,k:.05}),pullCam=t=>via(simCam(t),rollCam(t),sm(78.5,80.5,t));
    function sims(t){const yb=CLIMB(t)[0],C=aim(t<77?backCam(t):pullCam(t),1500),v0=view,tip=G.project([0,0,-37]),r=C.s/2**-.048,out=1-ease(79.15,79.75,t),A0=A;
    // the flights shrink with the rocket as the camera pulls back
    const own=[view[0]+(tip[0]-r*X0)*view[2],view[1]+(tip[1]-r*(yb-7))*view[2],view[2]*r],tail=tip[1]+7*r;
    // the place where the threads meet stays just under the motors until it reaches its height; then the rocket goes on alone
    const drop=t<77?18*Math.log(1+Math.exp((tail+10-APEX)/18)):0;G.look(t<77?[view[0]+(tip[0]-X0)*view[2],view[1]+drop*view[2],view[2]]:own);
    // every launch is a thread that starts tilted, below, and climbs: the threads rise together towards the point where they come upright
    A=out;const up=(t-75)/1.1,front=clamp(up,0,1)*1.32-.04,dome=ease(.45,1,up)*A,crest=ease(75.95,76.35,t)*A;
    if(up>0)G.glow(FAN,true,undefined,A+1e-6,front<1.27?[front,.07]:null);
    if(dome>0){const g=[],s=A;A=1;seg(g,[X0-170,APEX+75],[X0+170,APEX+75],[.5,.46,.47],[.5,.46,.47],.8*dome,.8*dome,0,95,.5,0,1);if(crest>0){seg(g,[X0-55,APEX+16],[X0+55,APEX+16],[.85,.62,.6],[.85,.62,.6],.45*crest,.45*crest,0,50,.7,0,1);seg(g,[X0-12,APEX+3],[X0+12,APEX+3],[1,.86,.8],[1,.86,.8],crest*.6,crest*.6,1.2,15,.8,.4,1)}A=s;G.glow(g)}
    // the sway, up to just under the rocket
    const wide=ease(12,45,key(WID,yb)[0]),top=mix(APEX,yb+mix(-30,7,wide)-drop,1-ease(0,30,drop));if(top<APEX-2){const s0=[],body=[],N=Math.max(4,Math.round((APEX-top)/6)),half=y=>{const w=key(WID,y)[0],d=clamp((y-Math.max(top,250))/(8+.32*w));return Math.max(Math.min(w,12),w*Math.sqrt(1-(1-d)**2))},jag=i=>2.2*rnd(i+.31)-9*(1-(i/45-1)**2);let p=null;
      for(let j=0;j<=N;j++){const y=mix(APEX,Math.max(top,250),j/N),w=half(y),c=flameColour(y),z=clamp((APEX-y)/18+.1),e=[...c,z*(y<560?.9:mix(.86,.72,clamp((y-600)/80)))],m=[...V.mix(c,[1,.95,.82],y<470?.6:y<560?.42:.26),z*(y<560?.97:mix(.86,.66,clamp((y-590)/90)))],q=[w,y,e,m];
        if(p){if(j<N){quad(body,[X0-p[0],p[1]],[X0,p[1]],[X0,y],[X0-w,y],p[2],p[3],m,e,1);quad(body,[X0,p[1]],[X0+p[0],p[1]],[X0+w,y],[X0,y],p[3],p[2],e,m,1)}else{const K=90;for(let k=0;k<K;k++){const a=k/K*2-1,b=(k+1)/K*2-1,r=1-Math.exp(-w/12),ya=y+jag(k)*r,yb_=y+jag(k+1)*r;quad(body,[X0+p[0]*a,p[1]],[X0+p[0]*b,p[1]],[X0+w*b,yb_],[X0+w*a,ya],p[2],p[2],e,e,1)}}
          for(const k of[-1,1])seg(s0,[X0+k*p[0],p[1]],[X0+k*w,y],V.mix(c,[.9,.36,.1],y<560?.6:0),V.mix(c,[.9,.36,.1],y<560?.6:0),.85,.85,.7,14,.42,0,1)}p=q}
      G.ribbon(body);G.glow(s0);const r=Math.floor(SWAY.row(top+10*wide));if(r>0)G.glow(SWAY.a,true,SWAY.rows[Math.min(r,SWAY.rows.length)-1],A+1e-6);
      const g=[];seg(g,[X0-10,APEX+5],[X0+10,APEX+5],[1,.8,.74],[1,.8,.74],1,1,4,26,.95,.3,1);G.glow(g)}
    G.look(own);const w0=whole(1,1.5),ink_=ease(75,75.35,t)*A,INK=[.012*ink_,.02*ink_,.016*ink_,ink_],b=[],box=(x0,x1,y0,y1)=>quad(b,[x0,y0],[x1,y0],[x1,y1],[x0,y1],INK,INK,INK,INK,1);box(319,401,yb-690,yb-100);box(311,409,yb-104,yb-37);box(330,345,yb-40,yb-8);box(346,365,yb-40,yb);box(374,393,yb-40,yb-7);G.ribbon(b);G.look(v0);A=A0;G.model(motions(H.kin,rest),i=>{const l=parts[i].layer,q=w0(i);if(l==='pcb')return{g:2,line:lum(.8,1),inner:.3,w:.8};if(l==='comp'||l==='mcu')return{g:2,line:lum(l==='mcu'?.8:.5,1),inner:.3,w:.7};if(l==='mid'&&!q)return{g:2,line:lum(.7,1),inner:.2,w:.7};return q},{hidden:0,width:1})}
  // ---- roll, burnout, tumble: the flight log again
  const ROLL_T=calm(t=>key([[79,.78],[80,.84],[80.5,.89],[81.5,1.12],[82.25,1.3],[83,1.49],[84,1.97],[84.6,2.24],[85.5,2.42],[86.2,2.55],[86.8,2.76],[87.7,3.22],[88.8,3.92],[89.6,4.45],[90.4,4.754],[93,4.754]],t),78,93,.3);
  const ROLL=calm(t=>[...key([[79.5,.6,.62],[80.5,.76,.76],[81.5,.82,.9],[83,.89,1],[85.5,.98,1.1],[87.3,1.25,1.15],[93,1.25,1.15]],t),...tailOf(.8,...line([[78,121,177],[80.5,121,175],[83,115,167],[84.2,116,163],[93,116,163]],t),415)],78,93,.5);
  // the point followed: the centre of mass, kept near the middle while the shot slowly opens and closes again
  const FOLLOW=calm(t=>{const l=key([[78,415],[80,415],[82,440],[83.4,444],[85,395],[86.4,352],[88,350],[90,385],[91,410],[93,430]],t)[0];return[mix(349,345,ease(80,84,t))+18*ease(84,86.5,t)-8*ease(88,90.5,t),key([[78,371],[80,371],[82,345],[83.4,318],[85,318],[86.5,338],[88,350],[90,372],[93,385]],t)[0],Math.log(l)]},78,93,.5);
  const rollCam=t=>{const S=FOLLOW(t);return body(ROLL_T(t)[0],[S[0],S[1],Math.exp(S[2])])},toNose=t=>via(rollCam(t),noseCam(t),sm(90.7,92.7,t));
  function roll(t){const s=ROLL(t);flight(ROLL_T(t)[0],t<85?pullCam(t):toNose(t),1,{rays:2,r1:.2,lines:1-ease(90.4,91.1,t),scale:[s[0],s[1]],ground:t<86?1-ease(84,85,t):0})}
  // ---- the nose: a servo in the middle turns a double horn; on each side a short rod turns a rocker, and the rocker, through a swivel,
  // pushes a long rod that tips the nose half about its hinge. Two four-bar linkages in a row, solved from the horn outwards
  const NA=149,R0=36,Z0=714,HINGE=[NA,NA+180].map(a=>{a*=Math.PI/180;return{c:[Math.cos(a)*R0,Math.sin(a)*R0,Z0],u:[-Math.sin(a),Math.cos(a),0]}});
  const BARS=(()=>{const d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),ca=Math.cos(NA*Math.PI/180),sa=Math.sin(NA*Math.PI/180),piv=[-15.2,9.1],S0=[-16.6,-3],T0=[-6.8,12.3],K0=[-14.45,22.9],l=d2(T0,K0),rk=d2(piv,K0),rs=d2(piv,S0),out=p=>p[0]*ca+p[1]*sa,ZA=725.1,A0=[out(S0),ZA],B0=[37.1,730.5],H0=[R0,Z0],rb=d2(B0,H0),L=d2(A0,B0),turn2=(p,c,a)=>{const x=p[0]-c[0],y=p[1]-c[1],k=Math.cos(a),s=Math.sin(a);return[c[0]+x*k-y*s,c[1]+x*s+y*k]};
    // the crossing of two circles that is nearest to p
    const meet=(a,ra,b,rb,p)=>{const d=d2(a,b),x=(d*d+ra*ra-rb*rb)/(2*d),h=Math.sqrt(Math.max(0,ra*ra-x*x)),u=[(b[0]-a[0])/d,(b[1]-a[1])/d];return[1,-1].map(s=>[a[0]+u[0]*x-u[1]*h*s,a[1]+u[1]*x+u[0]*h*s]).sort((m,n)=>d2(m,p)-d2(n,p))[0]};
    const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),dir=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]),out_=[];let K=K0,Bn=B0;
    for(let i=0;i<=80;i++){const h=-i*Math.PI/180,T=turn2(T0,[0,0],h);K=meet(T,l,piv,rk,K);const r=wrap(dir(piv,K)-dir(piv,K0)),S=turn2(S0,piv,r),A=[out(S),ZA];Bn=meet(A,L,H0,rb,Bn);out_.push({h,r,T,K,S,bar1:wrap(dir(K,T)-dir(K0,T0)),bar2:-wrap(dir(A,Bn)-dir(A0,B0)),slide:A[0]-A0[0],open:-wrap(dir(H0,Bn)-dir(H0,B0))})}
    return{at:x=>{x=clamp(x,0,79.999);const i=x|0,s=x-i,a=out_[i],b=out_[i+1],o={};for(const k in a)o[k]=typeof a[k]==='number'?mix(a[k],b[k],s):[mix(a[k][0],b[k][0],s),mix(a[k][1],b[k][1],s)];return o},piv,S0,T0,K0,A0,c:[ca,sa],list:out_}})();
  const shiftBy=(m,d)=>{m=m.slice();m[12]+=d[0];m[13]+=d[1];m[14]+=d[2];return m};
  const openNose=x=>M=>{const q=BARS.at(x),Z=[0,0,1];M[21]=turn(q.h,Z,[0,0,0]);for(const[j,s]of[[0,1],[1,-1]]){const f=(p,z)=>[p[0]*s,p[1]*s,z],df=(a,b)=>[(a[0]-b[0])*s,(a[1]-b[1])*s,0];M[19+j]=turn(q.open,HINGE[j].u,HINGE[j].c);M[22+j]=turn(q.r,Z,f(BARS.piv,720));M[24+j]=shiftBy(turn(q.bar1,Z,f(BARS.K0,720)),df(q.K,BARS.K0));M[28+j]=shiftBy(turn(0,Z,[0,0,0]),df(q.S,BARS.S0));
    const c=[BARS.c[0]*s,BARS.c[1]*s,0];M[26+j]=shiftBy(turn(q.bar2,HINGE[j].u,V.add([0,0,BARS.A0[1]],c,BARS.A0[0])),c.map(v=>v*q.slide))}};
  const NOSE=calm(t=>key([[90,.7,.2,600,.9,360,520,.2],[92,.72,.3,665,1.75,360,520,.3],[93.2,.82,.62,716,2.5,360,520,.45],[94.1,1,.6,722,2.3,360,530,.45],[94.9,1.16,.36,750,1.12,360,505,.3],[95.8,1.25,.25,772,.72,360,490,.2],[99,1.36,.22,772,.66,360,490,.2]],t),90,99,.32);
  const noseCam=t=>{const v=NOSE(t);return{q:ypr(v[0],v[1]),T:[0,0,v[2]],x:v[4],y:v[5],ls:v[3],k:v[6]}};
  const CORD=strandOf(bend([[-30,18,-100],[-30,18,200],[-30,18,560],[-30,18,620],[-27,16,660],[-12,8,684],[1.8,3,694]]),6);
  function nose(t){const C=aim(toNose(t),1500),x=74*sm(93.15,95.05,t),M=motions(H.kin,rest,openNose(x)),go=ease(93.05,93.35,t),cool=1-ease(95.2,96.6,t),gold=[1,.74,.36],moving=/^(double horn|Rot|Bar|splofz)/;
    G.model(M,i=>{const p=parts[i],l=p.layer;if(l==='nose')return{g:3,line:lum(1,mix(.5,.8,ease(93.8,95,t))),inner:.2,w:1.2};if(l==='head'){const m=moving.test(p.name);return m?{g:4,line:[...V.mix([1,1,1],gold,.85*go*cool),A],fill:[.05,.045,.035,.9*A],inner:.35,w:1.15}:{g:2,line:lum(1,.42),inner:.4}}return l==='tubebody'?{g:1,line:lum(1,.45),inner:.8}:null},{hidden:0,contour:g=>g===4?1:g===3?(x<3?2:1):0});
    const o=[],head=key([[91.3,0],[93.1,CORD.L],[94.5,CORD.L+90]],t)[0];strand(o,CORD,t<91.3?0:head,C,{dark:[.3,.18,.06],lit:[.95,.6,.2],al:.75*cool*ease(90.9,91.5,t),w:.35,least:.7,tail:60,front:[1,.9,.7]});const g=ease(92.95,93.25,t)*(1-ease(94.6,95.6,t));if(g>0)seg(o,[1.8,3,700],[1.8,3,700],[.8,.45,.17],[.8,.45,.17],g,g,.1,46,.55);G.glow(o)}  // ---- order and overlaps
  const SC=[[0,8.1,lift,0,.8],[8.05,15.3,one,.8,.35],[15.1,38.78,journey,.3,.65],[50.75,59.5,costScene,0,0],[38.75,50.85,torques,.5,.5],[59.45,66.35,searches,0,0],[66.1,74.7,answer,0,.7],[74.5,79.35,sims,.7,.5],[79.2,91.7,roll,.5,.6],[91.5,99,nose,.6,0]];  return{gl,G,draw(t,v,w,h){if(F&&(t<58||t>67))dropCloud();view=v;W=w;Hh=h;ctx.clearRect(0,0,w,h);G.begin(v,w,h);for(const[a,b,f,i,o]of SC){if(t<a||t>b+o)continue;A=Math.min(i?ease(a,a+i,t):1,o?1-ease(b,b+o,t):t<b||b>97?1:0);if(A>.004)f(t)}A=1}}
}
