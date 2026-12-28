// The reel, drawn live: each scene is a function of time, in the reel's 720 x 972 frame.
import{makeGL,unpack,motions,turn,mul,at,prog,HEADER,V}from'./film-gl.js';import{VIEWS}from'./film-views.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t,TAU=Math.PI*2;
// smooth curve through keys [time, values…]
function key(K,t){const n=K.length;if(t<=K[0][0])return K[0].slice(1);if(t>=K[n-1][0])return K[n-1].slice(1);let i=0;while(K[i+1][0]<t)i++;const a=K[i],b=K[i+1],p=K[i-1]||a,q=K[i+2]||b,h=b[0]-a[0],s=(t-a[0])/h,s2=s*s,s3=s2*s,o=[];
  for(let k=1;k<a.length;k++){const d=(b[k]-a[k])/h,l=a===p?d:(a[k]-p[k])/(a[0]-p[0]),r=b===q?d:(q[k]-b[k])/(q[0]-b[0]),m0=l*d<=0?0:2*l*d/(l+d),m1=r*d<=0?0:2*r*d/(r+d);o.push((2*s3-3*s2+1)*a[k]+(s3-2*s2+s)*h*m0+(3*s2-2*s3)*b[k]+(s3-s2)*h*m1)}return o}
const line=(K,t)=>{let i=0;while(i<K.length-2&&K[i+1][0]<t)i++;const s=clamp((t-K[i][0])/(K[i+1][0]-K[i][0]));return K[i].slice(1).map((v,k)=>mix(v,K[i+1][k+1],s))};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const TEAL=hex('#2fc08f'),PINK=hex('#ee4d86'),BLUE=hex('#4a9df0'),YEL=hex('#f0b93a'),ORA=hex('#f5813a'),PUR=hex('#8f62e6'),HOT=hex('#ff7a48'),SKY=hex('#39a9e6'),WHITE=[1,1,1];
const OUT=[BLUE,PUR,TEAL],INN=[YEL,ORA,PINK]; // servo colours of the three motors
const STAGES=[[1,.93,.62],[1,.62,.22],[.95,.36,.12],[.3,.05,.02]];
export async function makeFilm(cv,ink,base){
  const get=async(f,k)=>{const r=await fetch(base+f);if(!r.ok)throw Error(f+' '+r.status);return r[k]()};
  const[mod,FL,desc]=await Promise.all([get('trinity-film.bin','arrayBuffer'),get('trinity-film-flight.json','json'),get('trinity-film-descents.bin','arrayBuffer')]);
  const H=unpack(mod),G=makeGL(cv,H),gl=G.gl,ctx=ink.getContext('2d'),parts=H.parts.map(([name,layer,motion],i)=>({name,layer,motion,i}));
  let view,W,Hh,A=1; // A: opacity of the scene being drawn
  // ---- small helpers
  const seg=(o,a,b,ca,cb,al,bl,w,halo,hs,wh=0,flat=0)=>o.push(a[0],a[1],flat?0:a[2],flat,b[0],b[1],flat?0:b[2],0,ca[0],ca[1],ca[2],al*A,cb[0],cb[1],cb[2],bl*A,w,halo,hs,wh);
  const poly=(o,P,c,al,w,halo,hs,flat=0,wh=0)=>{for(let i=0;i<P.length-1;i++)seg(o,P[i],P[i+1],c,c,typeof al==='function'?al(i/(P.length-1)):al,typeof al==='function'?al((i+1)/(P.length-1)):al,w,halo,hs,wh,flat)};
  const tri=(o,p,c,flat)=>{for(let i=0;i<3;i++)o.push(p[i][0],p[i][1],flat?0:p[i][2],flat?1:0,c[i][0]*c[i][3]*A,c[i][1]*c[i][3]*A,c[i][2]*c[i][3]*A,c[i][3]*A)};
  // ribbon colours are already multiplied by alpha: the shader multiplies by nothing else
  const quad=(o,a,b,c,d,ca,cb,cc,cd,flat=0)=>{tri(o,[a,b,c],[ca,cb,cc],flat);tri(o,[a,c,d],[ca,cc,cd],flat)};
  const smooth=(P,n=10)=>{const o=[];for(let i=0;i<P.length-1;i++){const p=P[i-1]||P[i],a=P[i],b=P[i+1],q=P[i+2]||b;for(let j=0;j<n;j++){const s=j/n,s2=s*s,s3=s2*s;o.push(a.map((_,k)=>.5*(2*a[k]+(b[k]-p[k])*s+(2*p[k]-5*a[k]+4*b[k]-q[k])*s2+(3*a[k]-p[k]-3*b[k]+q[k])*s3)))}}o.push(P[P.length-1]);return o};
  const text=(s,x,y,size,col,al,f='italic 400',fam='Georgia,"Times New Roman",serif')=>{ctx.globalAlpha=al*A;ctx.fillStyle=col;ctx.font=`${f} ${size*view[2]}px ${fam}`;ctx.fillText(s,x*view[2]+view[0],y*view[2]+view[1])};
  const tau=(n,x,y,al=1)=>{text('τ',x,y,38,'#eee',al);text(n,x+17,y+8,23,'#eee',al,'400')};
  const cross=(o,p,r=9,al=.9)=>{seg(o,[p[0]-r,p[1]],[p[0]+r,p[1]],WHITE,WHITE,al,al,.6,1,0,0,1);seg(o,[p[0],p[1]-r],[p[0],p[1]+r],WHITE,WHITE,al,al,.6,1,0,0,1)};
  const star=(o,p,r=16,al=1)=>{r*=1.45;for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]])seg(o,p,[p[0]+x*r,p[1]+y*r],WHITE,WHITE,al,0,1.7,4,.5,1,1);seg(o,p,p,WHITE,WHITE,al,al,3.4,9,.7,1,1)};
  const cable=(o,P,c,al,w,halo=5,hs=.4)=>poly(o,P,c,al,w,halo,hs);
  // a bright pulse at position s along a cable
  const pulse=(o,P,s,len,w,c=WHITE,halo=5,hs=.5)=>{const n=P.length-1;for(let i=0;i<n;i++){const f=u=>clamp(1-Math.abs(u/n-s)/len);const a=f(i),b=f(i+1);if(a>0||b>0)seg(o,P[i],P[i+1],c,c,a,b,w,halo,hs,.5)}};
  const L=(c,a)=>[c[0],c[1],c[2],a*A],lum=(v,a=1)=>[v,v,v,a*A];
  const rest=[0,0,0,0,0,0];
  // ---- where things are on the board: u to the right, v up, n out of it
  const B=H.board,pcb=(u,v,n=8.8)=>[0,1,2].map(k=>B[0][k]*u+B[1][k]*v+B[2][k]*n);
  const MCU=pcb(0,183,9.5),tip=H.mc.map(m=>[...m,-37]),disk=H.mc.map(m=>[...m,36]);
  const sense=[0,1,2,3,4,5].map(i=>{const m=(i/2)|0,s=i%2?1:-1,d=disk[m],v=163.3+m*2.54,u=i%2?-20.1:-22.6,e=pcb(u,v,17);return smooth([V.add(d,[s*3,0,2]),V.add(d,[s*3,0,26]),V.add(V.mix(d,[...pcb(-20,0,8).slice(0,2),36],.6),[s,0,52]),pcb(-21+s*.8+m,118,14+m),pcb(-21.4+s+m*.4,143,19+m),pcb(u,v-7,23),e])});
  const senseTrace=[0,1,2].map(m=>[pcb(-18.8,167.6+m*.5),pcb(-8.4-m*.12,178.2+m*.5),pcb(-6,178.2+m*.5)]);
  const BUS={sck:[[-12.2,194.5],[-1,194.5],[2.75,190.75],[2.75,189]],miso:[[-12.2,193.65],[-1.15,193.65],[2.25,190.25],[2.25,189]],mosi:[[-12.2,192.8],[-1.3,192.8],[1.75,189.75],[1.75,189]],cs:[[-13.1,191.5],[-13.1,188.6],[-7.7,183.25],[-6.25,183.25]]};for(const k in BUS)BUS[k]=BUS[k].map(p=>pcb(...p));
  // Traces as routed on the board, chip pins 42 to 37: TIM1 CH2 CH1, TIM3 CH4 CH3 CH2 CH1.
  // the six answers: purple, orange, teal, pink, blue, yellow, from top to bottom
  const THIRD=disk.map(d=>{const c=Math.cos(TAU*2/3),n=Math.sin(TAU*2/3),q=[d[0]*c-d[1]*n,d[0]*n+d[1]*c];return disk.map((e,j)=>[Math.hypot(e[0]-q[0],e[1]-q[1]),j]).sort((a,b)=>a[0]-b[0])[0][1]});
  const DROP=[17.5,18.3,19.5,18,16.3,15.6]; // purple, orange, teal, pink, blue, yellow across the bundle
  const SIX=[[1,0],[1,1],[2,0],[2,1],[0,0],[0,1]].map(([m0,inner],i)=>{const c=(inner?INN:OUT)[m0],m=THIRD[m0],v0=183.74-i*.5,v1=[197.35,194.81,191.19,188.65,185.04,182.5][i],T=[[10.15,14.4],[10.8,15.4],[11.6,15.9],[12.2,17],[13.7,17],[15.74,17]][i],y=v0+T[1]-T[0],tr=[pcb(6,v0),pcb(T[0],v0),pcb(T[1],y),...(i<3?[pcb(T[1],v1-17+T[1])]:[]),pcb(17,v1)];
    const e=(inner?[[18,16.8,52],[-23.7,7.1,52],[5.7,-24.1,52]]:[[37,-15.5,23.5],[-5,39.6,24],[-31.8,-24.2,24]])[m],a=Math.atan2(e[1],e[0]);
    return{c,m,inner,tr,out:smooth([pcb(18,v1,17),pcb(11.5,v1+1.2,24),pcb(9.5-i*.1,v1-6-i*.4,25),pcb(DROP[i]-1.5,163,24),pcb(DROP[i],150,16),pcb(DROP[i],135,13),pcb(DROP[i],115,12),pcb(DROP[i],98,12),pcb(DROP[i]-.3,87,11.5),pcb(mix(DROP[i],15,.6),79,10),[e[0]*.6,e[1]*.6,73],[e[0]*.95,e[1]*.95,e[2]+(inner?12:24)],e],9)}});
  // ---- parts of the model, by scene
  const gimbalOf=k=>p=>p.motion>=k*6+1&&p.motion<=k*6+6||p.name==='servo outer '+(k+1)&&true;
  const servo=p=>{const m=/^servo (outer|inner) (\d)/.exec(p.name);if(m)return[+m[2]-1,m[1]==='inner'?1:0];if(p.name==='new_horn'){const k=(p.motion-1)/6|0,r=(p.motion-1)%6;return[k,r===4?1:0]}return null};
  const showTail=(col,al,k={})=>i=>{const p=parts[i],ly=p.layer;if(ly==='shell')return{g:0,line:lum(.95,al*(k.shell??.75)),inner:.0};if(ly==='tubebody')return{g:1,line:lum(.9,al*(k.tube??.55)),inner:.4};if(ly==='mid')return k.mid?{g:4,line:lum(.7,al*k.mid),inner:.5}:null;if(ly!=='tail')return null;if(p.name==='ext')return{g:2,line:lum(.7,al*.3),inner:.4};
    const s=servo(p);if(s&&!k.solid){const c=(s[1]?INN:OUT)[k.who?k.who.indexOf(s[0]):s[0]],q=col?col[s[0]*2+s[1]]:0,horn=p.name==='new_horn';return{g:horn?6:4+s[1],line:[...V.mix([.9,.9,.9],c,q),al*A*mix(horn&&k.who?1:k.dim??.75,1,q)],fill:horn?[...c,.62*q*al*A]:[...c,.12*q*al*A],inner:horn?0:.16,w:horn?1.3:1}}
    return{g:3,line:lum(.92,al*(k.frame??.8)),inner:.22}};
  const board=(al,mc,im,o={})=>i=>{const p=parts[i],ly=p.layer;if(ly==='pcb')return{g:0,line:lum(1,al),inner:.45};if(ly==='comp')return{g:0,line:lum(1,al*(p.name.startsWith('Pin')||p.name.startsWith('Term')?1:.42)),inner:.3};if(ly==='mcu')return{g:0,line:[...V.mix([.95,.95,.95],[1,.62,.48],mc),al*A*mix(.8,.45,mc)],inner:.5};if(ly==='imu')return{g:0,line:[...V.mix([.9,.9,.9],SKY,im),al*A],fill:[...SKY,.8*im*al*A],inner:1,w:1.4};if(ly==='tubebody'||ly==='mid')return{g:1,line:lum(.8,al*(o.around??.2)),inner:.6};if(o.tail&&ly==='tail')return{g:2,line:lum(.8,al*o.tail),inner:.4};return null};
  const whole=(al,w=1.5)=>i=>{const p=parts[i],l=p.layer;if(l==='nose')return{g:0,line:lum(1,al),inner:0,w};if(l==='head')return{g:4,line:lum(1,al*.9),inner:0,w:w*.7};if(l==='cam')return{g:5,line:lum(1,al),inner:.35,w};if(l==='tail')return{g:1,line:lum(1,al*.9),inner:.12,w:w*.8};if(p.name==='with bat'||p.name==='with buck')return{g:2,line:lum(1,al*.9),inner:.35,w:w*.6};if(l==='tubebody'||l==='shell')return{g:5,line:lum(1,al),inner:.0,w};return null};
  const flame=(o,M,k,len,al)=>{const m=M[k*6+2],a=at(m,tip[k]),d=V.norm(V.sub(a,at(m,V.add(tip[k],[0,0,20]))));for(let i=0;i<8;i++){const s=i/8,e=(i+1)/8,c=u=>u<.35?V.mix(STAGES[0],STAGES[1],u/.35):V.mix(STAGES[1],[.75,.2,.06],(u-.35)/.65);seg(o,V.add(a,d,len*s),V.add(a,d,len*e),c(s),c(e),al*(1-s*.75)*1,al*(1-e)*.98,4.2-1.5*s,13,.42)}};
  const discs=(al,squash)=>{const o=[];for(const d of disk){for(let r=0;r<=6;r++){const R=.4+r*1.25,P=[];for(let i=0;i<=28;i++)P.push(V.add(d,[Math.cos(i/28*TAU)*R,Math.sin(i/28*TAU)*R,0]));poly(o,P,r===6?[1,.62,.42]:HOT,al*(r===6?1:.72),r===6?1.6:3.4,r===6?14:3,r===6?.45:.2)}}G.glow(o)};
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
  const SX=-1,SY=1,RH=.15,HEAT=[[0,1,.6,.17],[.22,1,.5,.17],[.42,.98,.3,.2],[.62,.9,.13,.36],[.8,.6,.13,.47],[1,.36,.13,.6]],heat=x=>line(HEAT,clamp(x)),STRIP=.14,CUT=5;
  const tilt=(t,i)=>{const x=clamp(t/D,0,FL.tilt.length-1.001),j=x|0,f=x-j,g=k=>mix(FL.tilt[j][k],FL.tilt[j+1][k],f)*Math.PI/180;return[g(i),g(i+3),mix(FL.on[j][i],FL.on[j+1][i],f)]};
  const strip=(t,i,u,rh,grow)=>{const[th,ga,on]=tilt(t,i),a=i*TAU/3,c=Math.cos(a),s=Math.sin(a),l=STRIP*PS*on*grow*u,x=rh+SX*ga*10*l,y=SY*th*10*l,p=spin(quat(t),[x*c-y*s,x*s+y*c,-.375-l]);return{p:eye([p[0],p[1],p[2]+high(t)*PXM]),off:Math.hypot(th,ga)*10*u*on*grow/1.08}};
  function flight(ft,len,tail,al,{rays,r0=0,r1=.17,lines=0,ground=0,scale=0}){
    PS=scale?scale[1]:1;PXM=scale?.042*scale[0]:16.7/420; // the path is drawn larger as the shot goes on, the rocket is not
    const org=ray(ft,0,0),px=([x,y])=>[tail[0]+(x-org[0])*len,tail[1]-(y-org[1])*len],o=[],R=[];
    if(ground){const g=px(eye([0,0,-.375]));for(const r of rays===2?[.14,.28,.42].map(v=>v*PS):[.09,.17,.24]){const P=[];for(let i=0;i<=64;i++)P.push([g[0]+Math.cos(i/64*TAU)*r*len,g[1]+Math.sin(i/64*TAU)*r*len*.34]);poly(o,P,WHITE,(rays===2?.15:.26)*al*ground,.6,1,0,1)}}
    const t0=0,n=Math.ceil((Math.min(ft,rays===2?2.46:2.36)-t0)/.012),cur=Math.max(0,n),stop=rays===2?2.46:2.36;
    if(rays===2){const P=[];for(let j=0;j<=cur;j++){const s=Math.min(ft,stop,j*.012),e=eye(V.add(spin(quat(s),[0,0,-.375]),[0,0,high(s)*PXM]));P.push(px(e))}poly(o,P.filter(p=>p[1]<1500),WHITE,.3*al,.5,1,0,1)}
    if(rays===2)for(let i=0;i<3;i++){let p0=null;for(let j=0;j<=cur;j++){const s=Math.min(ft,stop,t0+j*.012),far=clamp((high(ft)-high(s))*PXM/.4),P=[];for(let k=0;k<=CUT;k++){const q=strip(s,i,k/CUT,mix(.03,RH*PS,far**.6),clamp(far*1.3)),c=heat(q.off);P.push([px(q.p),c])}
      if(p0&&P[0][0][1]<1500)for(let k=0;k<=CUT;k++){const a=p0[k],b=P[k];if(k<CUT){const A1=[...a[1],.66],B1=[...b[1],.66];quad(R,a[0],p0[k+1][0],P[k+1][0],b[0],A1,[...p0[k+1][1],.66],[...P[k+1][1],.66],B1,1)}
        if(k===0||k===CUT)seg(o,a[0],b[0],a[1],b[1],.85*al,.85*al,.55,k?16:12,.2,.08,1)}p0=P}}
    else if(rays)for(let i=0;i<3;i++){let p0=null;for(let j=0;j<=cur;j++){const s=Math.min(ft,stop,t0+j*.012),far=clamp((high(ft)-high(s))*PXM/(rays===2?.5:.62)),op=rays===2?clamp(lean(s)/8.5):1,a=px(ray(s,i,rays===2?mix(.03,r1-.025-.15*op,far):0)),b=px(ray(s,i,mix(.035,r1,far)));const age=clamp((ft-s)/(rays===2?1.6:.9)),cA=rays===2?[1,.6,.17,.74]:[...V.mix([1,.72,.3],[.85,.2,.1],age),.62],sp=rays===2?ease(.35,1,op):0,cB=rays===2?[...V.mix([.98,.33,.16],[.5,.08,.52],sp),.72]:[...V.mix([.98,.55,.2],[.8,.16,.12],age),.62];
      if(p0){if(b[1]<1400)quad(R,p0[0],p0[1],b,a,p0[2],p0[3],cB,cA,1);if(b[1]<1200){seg(o,p0[1],b,cB,cB,.75*al,.75*al,.6,rays===2?7:10,.22,0,1);seg(o,p0[0],a,rays===2?ORA:WHITE,rays===2?ORA:WHITE,(rays===2?.6:.5)*al,(rays===2?.6:.5)*al,.6,1,0,0,1)}}p0=[a,b,cA,cB]}}
    if(lines&&ft>stop)for(let i=0;i<3;i++){const P=[];for(let s=stop;s<ft;s+=.012)P.push(px(ray(s,i,mix(.05,rays===2?.15*PS:r1,clamp((ft-s)/.12)))));P.push(px(ray(ft,i,.05)));poly(o,P,WHITE,.62*al*lines,.6,5,.1,1)}
    const sv=A;A*=al;G.ribbon(R);A=sv;G.glow(o);
    // the rocket itself
    const q=quat(ft),c=Math.cos(TURN),s=Math.sin(TURN),col=v=>eye3(spin(q,v)),X=col([c,s,0]),Y=col([-s,c,0]),Z=col([0,0,1]),k=len/925,C=G.camera([0,0,0,Math.log2(k),tail[0],tail[1],.12],[0,0,-37],1500);
    C.R=[...X,...Y,...Z];C.r=[0,1,2].map(j=>[X[j],Y[j],Z[j]]);G.model(motions(H.kin,rest),whole(al,1.7),{hidden:0,width:1.05})}
  const eye3=p=>{const e=eye(p),f=Math.cos(AZ)*p[0]+Math.sin(AZ)*p[1];return[e[0],e[1],f*Math.cos(EL)+p[2]*Math.sin(EL)]};
  // ---- scenes
  const x25=720/250;
  function lift(t){const ft=key([[0,0],[1.2,0],[2.5,.72],[3.5,1.05],[4,1.2],[4.5,1.36],[5,1.5],[5.5,1.66],[6.2,1.8],[9,1.8]],t),len=key([[0,320],[1,322],[2.5,349],[3.5,366],[4,378],[4.5,407],[5,463],[5.5,521],[6,564],[7,617],[8,629],[9,632]],t)[0],tail=line([[0,115,250],[1,115,250],[2.5,117,216],[3.5,115,186],[4,114,179],[4.5,113,186],[5,113,203],[5.5,110,224],[6,109,238],[7,110,256],[8,109,258],[9,109,258]],t).map(v=>v*x25);
    const w=ease(5.4,6.4,t);if(w>0){const c=[tail[0]+2,tail[1]-14],R=c[1]-28,a1=ft[0]>1.5?9*Math.PI/180*w:0,o=[],r=[];for(let i=0;i<10;i++){const a=a1*i/10,b=a1*(i+1)/10,p=x=>[c[0]+Math.sin(x)*R,c[1]-Math.cos(x)*R];tri(r,[c,p(a),p(b)],[[.6,.09,.08,.05],[.42,.06,.06,.62],[.42,.06,.06,.62]],1);seg(o,p(a),p(b),[.8,.14,.14],[.8,.14,.14],.9*w,.9*w,1,3,.2,0,1)}seg(o,c,[c[0],c[1]-R],[.85,.25,.25],[.85,.25,.25],.8*w,.8*w,.6,2,.1,0,1);G.ribbon(r);G.glow(o);text(Math.round(9*w)+'°',c[0]+Math.sin(a1)*R+22,c[1]-R+26,34,'#a8322f',w,'400','system-ui,sans-serif')}
    flight(ft[0],len,tail,1,{rays:1,ground:1-ease(4.6,5.6,t)})}
  function one(t){const v=key(VIEWS.one,t),k=2,T=[...H.mc[k],20],col=ease(9,9.4,t),pk=ease(11.9,12.5,t),ang=[0,0,0,0,v[7],v[8]],M=motions(H.kin,ang);G.camera(v.slice(0,7),T,400);const mine=gimbalOf(k);
    G.model(M,i=>{const p=parts[i],r=p.motion-(k*6);if(!mine(p)){if(p.layer==='tail'||p.layer==='shell'||p.layer==='tubebody')return{g:0,line:lum(.7,.05),inner:.3};return null}
      const s=servo(p),name=p.name;if(name==='new_horn')return s[1]?{g:3,line:[...V.mix([.85,.85,.85],PINK,pk),A],fill:[...PINK,.55*pk*A],w:1.4}:{g:3,line:[...V.mix([.85,.85,.85],TEAL,col),A],fill:[...TEAL,.6*col*A],w:1.4};
      if(s)return{g:2,line:[...V.mix([.75,.75,.75],s[1]?PINK:TEAL,s[1]?pk:col),.9*A],inner:.5};if(name.startsWith('bar'))return null;
      if(r===1)return{g:1,line:[...V.mix([.75,.75,.75],TEAL,col*(.35+.4*pk)),.75*A],fill:[...TEAL,.12*col*A],inner:.4};return{g:2,line:[...V.mix([.75,.75,.75],PINK,/^(motor|adapter)/.test(name)?0:pk*.75),.6*A],fill:/^tube/.test(name)?[.6,.45,.5,.16*pk*A]:null,inner:.35}},{hidden:.1});
    // the two linkages, drawn as rods between their joints
    const d=H.kin[k],P=(m,p)=>at(M[k*6+m],p),rod=(q,h,b,c,al)=>{if(al<=0)return;const o=[],a0=h===3?at(M[k*6+3],q.h):at(M[k*6+5],q.h),a1=P(h,q.A),a2=P(b,q.B),pv=at(M[h===3?0:k*6+1],V.add(d.P,q.n,V.dot(V.sub(q.B,d.P),q.n))),lk=[[a0,a1],[a1,a2],[a2,pv]];for(const[a,z]of lk)seg(o,a,z,c,c,.95*al,.95*al,1.5,3,.15);seg(o,a0,pv,c,c,.35*al,.35*al,.6,1,0);G.glow(o);const w=[];for(const p of[a0,a1,a2,pv]){const q=G.project(p);w.push(q)}ctx.lineWidth=2*view[2];for(const q of w){ctx.globalAlpha=al*A;ctx.beginPath();ctx.arc(q[0]*view[2]+view[0],q[1]*view[2]+view[1],5.2*view[2],0,TAU);ctx.fillStyle='#050505';ctx.fill();ctx.strokeStyle='#fff';ctx.stroke()}};
    rod(d.outer,3,1,TEAL,col);rod(d.inner,5,2,PINK,pk)}
  // from the three motors, along the sensor wires, to the board
  const wrap=(a,b)=>a.map((v,i)=>i===0?v+Math.round((b[0]-v)/TAU)*TAU:v);
  function tailCam(t){const v=key(VIEWS.tail,t);return{v:v.slice(0,7),ang:v.slice(7),T:[0,0,20]}}
  // free camera: eye position and attitude
  function through(t){const k=key(VIEWS.dive,t),D=100,at4=k.slice(3,7),l=Math.hypot(...at4),[x,y,z,w]=at4.map(v=>v/l),R=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]];return G.camera([0,0,0,Math.log2(k[7]/100),360,486,10],V.add(k.slice(0,3),R[2],-D),400,R)}
  const mcuAt=(()=>{let r;return()=>{if(r)return r;const v=key(VIEWS.board,37);G.camera(v,H.bc);const p=G.project(MCU);return r={v,p}}})();
  function boardCam(t){if(t>=37){const{v,p}=mcuAt(),z=line([[37,v[3]],[37.5,v[3]+.17],[37.75,4.07],[38.25,5.28],[38.5,6],[38.9,7.1]],t)[0],u=v.slice(),k=ease(37,38.2,t);u[3]=z;u[4]=mix(p[0],366,k);u[5]=mix(p[1],415,k);u[6]=v[6]*(1-k);u[0]=mix(v[0],Math.round((v[0]+2.618)/TAU)*TAU-2.618,k);u[1]*=1-k;u[2]*=1-k;return{v:u,T:MCU}}
    return{v:key(VIEWS.board,t),T:H.bc}}
  function dive(t,a,b,t0,t1,mid){const s=ease(t0,t1,t),va=a.v,vb=wrap(b.v,va),T=V.mix(a.T,b.T,s);const v=va.map((x,i)=>mix(x,vb[i],s));if(mid)mid(v,s);return{v,T}}
  // inside the tube: only the second half of the wires, along the wall and up to the header
  const run=[0,1,2,3,4,5].map(i=>{const m=(i/2)|0,u=i%2?-20.1:-22.6,v=163.3+m*2.54;return smooth([pcb(-24+i*.9,-60,21+m*1.6),pcb(-24+i*.9,40,21+m*1.6),pcb(-23.5+i*.8,120,20+m*1.4),pcb(-22.8+i*.5,146,21+m*.8),pcb(u,v-6,23.5),pcb(u,v,17)])});
  const ALONG=[[26.2,.2],[27,.42],[28,.56],[29,.74],[30.3,.97],[31,1.05]];
  // The three sensors are not in step: each signal has its own delay, and they reach the chip one after the other,
  // on the three rising notes of the film's music (31.73, 31.83, 31.93 s)
  const LAG=[0,1,2],NOTE=[31.73,31.83,31.93],woken=t=>NOTE.reduce((a,n)=>a+ease(n,n+.09,t),0)/3*(.55+.45*ease(31.93,32.25,t));
  function arrive(o,w,t,k){senseTrace.forEach((P,m)=>{const g=clamp(1-(NOTE[m]-t)/.8);if(g<=0)return;const L=grow(sub(P,24),g),n=L.length-1;poly(o,L,HOT,.95,1.3*k,6*k,.3);if(g<1){for(let i=Math.max(0,n-5);i<n;i++)seg(w,L[i],L[i+1],WHITE,WHITE,(i-n+6)/6,(i-n+7)/6,1.5*k,6*k,.55,.7)}
      else{const z=P[P.length-1],a=1-ease(0,.45,t-NOTE[m]);if(a>0){seg(w,z,z,WHITE,WHITE,a,a,1.6*k,9*k,.8,.6);seg(o,z,z,HOT,HOT,a,a,.5,26*k,.7)}}})}
  function tubeScene(t){const j=ease(30.7,31.7,t);let m,h;if(j>0){const c=boardCam(Math.max(t,31.75));G.camera(c.v,c.T,300);m=G.project(MCU);h=G.project(senseTrace[1][0])}
    const C=through(Math.max(t,27)),e=1-ease(26.4,27,t);C.x+=87*e;C.y-=173*e;
    if(j>0){const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);C.s*=mix(1,d(m,h)/d(G.project(MCU),G.project(senseTrace[1][0])),j);const q=G.project(MCU);C.x+=(m[0]-q[0])*j;C.y+=(m[1]-q[1])*j} // hands over to the view of the board without a jump
    G.model(motions(H.kin,rest),board(1,woken(t),0,{around:.42,tail:.1}),{hidden:0});const o=[],w=[],s=key(ALONG,t)[0],k=mix(2.6,1.9,ease(30,31.2,t));if(t>=30)run.forEach((P,i)=>{const z=s-LAG[i>>1]*.022;poly(o,P,HOT,u=>u<z+.02?.95:.4,k,12,.45);pulse(w,P,z,.05,1.2*k)});if(t>30.8)arrive(o,w,t,1.3);G.glow(o);G.glow(w)}
  function motorsScene(t){let c,ang=rest,al=1;if(t<=24.5){c=tailCam(t);ang=c.ang}
    const M=motions(H.kin,ang);if(c)G.camera(c.v,c.T,900);else{const C=through(Math.min(t,26));if(t>25.5){const[x,y,a,k]=line([[25.5,432,475,0,1],[26,384,602,19,1.1],[26.5,259,752,29,1.25],[26.75,132,853,36,1.35],[27,-40,960,43,1.4]],t),n=a*Math.PI/180,c0=Math.cos(n),s0=Math.sin(n),[X,Y,Q]=C.r;C.r=[X.map((v,i)=>v*c0+Y[i]*s0),Y.map((v,i)=>v*c0-X[i]*s0),Q];C.R=[0,1,2].flatMap(j=>[C.r[0][j],C.r[1][j],C.r[2][j]]);C.s*=k;const p=G.project(disk[1]),e=ease(25.5,25.8,t);C.x+=(x-p[0])*e;C.y+=(y-p[1])*e}}const on=[2,3,4,5,0,1].map(()=>0),off=1-ease(21.3,22,t);
    if(t<22){const k=[[16.9,0,0],[17.1,0,1],[17.3,1,0],[17.5,1,1],[15,2,0],[15,2,1]];for(const[a,m,i]of k)on[m*2+i]=ease(a,a+.5,t)*off}
    const far=0,lit=ease(21.6,22.2,t);G.model(M,(i)=>{const p=parts[i];if(['pcb','comp','mcu','imu'].includes(p.layer))return far>0?board(ease(25.8,27.3,t),0,0)(i):null;return showTail(on,mix(1,.55,far),{mid:ease(25,26.5,t)*.25,shell:mix(.85,.3,lit)*(1-far),frame:mix(.55,.95,lit)*(1-far*.85),tube:mix(.6,.25,far),solid:lit>.5})(i)},{hidden:.03});
    if(t>22){const f=ease(22,22.5,t)*(1-ease(24.8,25.3,t)),o=[];if(f>0)for(let k=0;k<3;k++)flame(o,M,k,46*f,1);G.glow(o);discs(ease(21.9,22.4,t),1)}}
  function wires(t){const o=[];for(const P of run)poly(o,P,HOT,.95,mix(2.6,1.9,ease(30,31.2,t)),12,.45);G.glow(o)}
  // each path is [points, which one holds the pulse]; the first three and the last three cables run in close pairs
  const C6=(()=>{const T0=[[288,58],[400,0]],off=(P,x,y=0)=>P.map(p=>[p[0]+x,p[1]+y]),mid=(P,Q,f)=>P.map((p,i)=>[mix(p[0],Q[i][0],f),mix(p[1],Q[i][1],f)]);
    const N1=12,N2=20,walk=(P,n)=>{const l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const L=l[l.length-1]||1,o=[];let i=0;for(let k=0;k<=n;k++){const d=L*k/n;while(i<P.length-2&&l[i+1]<d)i++;const f=P.length<2?0:clamp((d-l[i])/((l[i+1]-l[i])||1));o.push(P.length<2?P[0].slice(0,2):[mix(P[i][0],P[i+1][0],f),mix(P[i][1],P[i+1][1],f)])}return o};
    const round=P=>P.length<3?P:smooth(P.map(p=>[p[0],p[1]]),6),cut=([P,k])=>[...walk(round(P.slice(0,k+1)),N1),...walk(round(P.slice(k)),N2).slice(1)].flat();
    const t26=[[504,216],[576,144],[612,72],[640,0]];
    const K=[[24.5,[[[43,316],[50,250],[86,187],[172,86],[324,20],[350,0]],0],[[[52,318],[60,250],[96,187],[180,88],[326,22],[352,0]],0],[[[160,330],[200,200],[245,86],[331,20],[353,0]],0],[[[168,330],[207,202],[250,88],[333,22],[354,0]],0],[[[310,310],[280,187],[274,100],[338,29],[355,0]],0],[[[322,310],[290,187],[282,102],[341,30],[357,0]],0]],
      [25,[[[0,340],[0,238],[43,158],[130,101],[288,50],[396,0]],0],[[[39,331],[50,216],[115,130],...T0],0],[[[80,372],[160,372],[187,330],[190,230],[215,144],[300,65],[404,0]],1],[[[84,378],[166,376],[194,332],[197,232],[221,146],[304,67],[406,0]],1],[[[345,389],[314,377],[310,302],[281,202],[281,130],[331,65],[410,0]],1],[[[357,391],[326,379],[322,304],[292,204],[290,132],[336,67],[412,0]],1]],
      [25.5,[[[7,395],[14,331],[29,281],[58,216],[115,158],[187,130],[288,115],[403,79],[475,36],[525,0]],2],[[[40,395],[44,331],[59,274],[101,209],[173,151],[302,115],[410,79],[480,36],[530,0]],2],[[[150,440],[180,410],[187,360],[195,300],[209,230],[245,180],[331,130],[418,72],[482,36],[533,0]],3],[[[156,444],[188,412],[196,361],[204,301],[218,232],[252,182],[336,132],[421,74],[484,38],[535,0]],3],[[[400,480],[346,475],[338,430],[331,360],[315,290],[310,220],[331,173],[403,101],[482,43],[535,0]],4],[[[430,485],[365,475],[358,430],[356,345],[342,295],[332,225],[350,173],[410,101],[486,43],[540,0]],4]],
      [26,[[[7,425],[50,331],[115,259],[173,235],[288,238],[418,240],[490,209],[562,144],[598,72],[626,0]],3],[[[22,468],[86,353],[144,281],[202,249],[317,245],[432,238],[494,211],[566,146],[602,74],[630,0]],3],[[[101,518],[144,475],[187,360],[252,302],[346,266],[446,245],...t26],3],[[[110,524],[153,479],[196,364],[260,307],[352,270],[450,249],...off(t26,3)],3],[[[360,605],[310,576],[324,475],[314,389],[331,317],[367,295],[432,266],...t26],5],[[[382,605],[334,569],[348,475],[341,389],[353,324],[396,295],[454,259],...off(t26,4)],5]],
      [26.5,[[[0,350],[43,320],[115,307],[216,324],[302,353],[374,377],[460,367],[547,317],[605,187],[677,43],[695,0]],4],[[[0,395],[58,346],[130,328],[216,338],[317,367],[389,380],[468,369],[550,318],[608,188],[679,44],[697,0]],4],[[[0,570],[72,475],[144,410],[216,392],[346,390],[432,377],[490,353],[554,302],[612,173],[684,29],[697,0]],4],[[[0,584],[76,484],[150,418],[222,399],[352,396],[437,382],[494,357],[558,305],[615,175],[686,31],[699,0]],4],[[[274,763],[209,749],[216,691],[252,605],[254,504],[281,432],[346,406],[418,393],[490,360],[562,295],[619,166],[691,22],[700,0]],7],[[[295,763],[225,745],[240,691],[276,605],[278,504],[310,432],[374,409],[440,390],[495,362],[567,297],[624,168],[694,24],[703,0]],7]],
      [27,[[[0,345],[72,382],[158,439],[245,490],[331,504],[418,461],[475,389],[562,259],[648,144]],4],[[[0,378],[72,403],[158,454],[245,500],[340,508],[424,464],[482,390],[568,262],[655,148]],4],[[[0,458],[86,464],[173,490],[288,514],[350,505],[430,466],[488,392],[574,264],[660,150]],4],[[[0,472],[88,475],[176,498],[290,520],[354,510],[433,470],[491,395],[576,266],[662,152]],4],[[[0,800],[58,691],[79,605],[115,554],[202,533],[317,518],[396,492],[485,400],[572,266],[655,152]],6],[[[0,870],[82,691],[101,605],[137,562],[216,540],[330,524],[405,490],[492,402],[578,268],[662,155]],6]],
      [27.5,...[[[[0,570],[58,593],[130,602],[216,583],[295,536],[374,446],[490,346],[533,310],[569,288]],4],[[[0,580],[58,600],[130,608],[220,590],[302,543],[380,452],[495,350],[538,312],[575,285]],4],[[[0,645],[58,636],[130,622],[225,597],[308,550],[386,458],[500,354],[541,311],[577,283]],4],[[[0,652],[60,640],[132,625],[227,601],[311,549],[389,457],[502,353],[543,311],[578,282]],4],[[[0,660],[72,640],[144,626],[230,603],[318,545],[395,455],[505,350],[545,310],[580,280]],4],[[[0,672],[74,650],[147,634],[234,609],[322,549],[398,458],[507,352],[547,311],[582,281]],4]]]];
    const fan=(A,B)=>[0,1,2,3,4,5].map(i=>[mid(A,B,i/5),A.k]);
    let A=[[0,655],[72,634],[144,590],[216,533],[281,497],[360,432],[432,383],[465,370],[520,352]],B=[[0,703],[72,680],[144,634],[216,583],[288,520],[366,440],[438,388],[470,373],[524,354]];A.k=4;K.push([28,...fan(A,B)]);
    A=[[0,585],[130,525],[245,465],[360,418],[381,400],[400,390],[440,395],[480,400]];B=[[0,648],[130,583],[260,492],[378,428],[393,406],[404,394],[440,396],[480,401]];A.k=2;K.push([28.5,...fan(A,B)]);
    const end=[[380,395],[410,410]],two=(P,k,x,y)=>[[off(P,-x,-y),k],[off(P,x,y),k]];
    K.push([29,...two([[0,552],[144,482],[274,418],[300,395],[297,372],[330,372],...end],2,3,7),...two([[0,625],[150,525],[280,440],[308,402],[303,378],[332,374],...end],2,3,7),...two([[0,692],[150,570],[285,455],[318,410],[310,385],[334,377],...end],2,3,7)]);
    K.push([29.5,...two([[659,972],[540,778],[432,605],[346,464],[302,410],[259,346],[232,302],[221,283]],4,5,-3),...two([[713,940],[594,788],[475,637],[378,486],[329,410],[283,356],[254,313],[243,286]],4,5,-3),...two([[713,832],[605,691],[486,562],[400,454],[346,394],[297,329],[270,302],[254,283]],4,5,-3)]);
    let Z;return{N1,at(t){if(!Z){const s=key(ALONG,30)[0];const cam=through(30);Z=K.map(([k,...c])=>[k,...c.flatMap(cut)]);const L=run.map(P=>{const n=P.length-1,k=Math.round(clamp(s)*n);let a=k;while(a>0&&V.dot(cam.r[2],V.sub(P[a-1],cam.T))*cam.k<.8)a--;return[P.slice(a).map(p=>G.project(p)),k-a]}).sort((a,b)=>a[0][0][0]-b[0][0][0]);Z.push([30,...L.flatMap(cut)])}return key(Z,t)}}})();
  function cables(t){const V6=C6.at(t),n=C6.N1+20,g=ease(23.8,24.6,t),o=[],w=[],[wb,wp]=key([[24.5,1,1],[26,1.2,1.2],[27,1.3,1.3],[27.5,1.5,1.4],[28,2,1.6],[28.5,2.6,1.8],[29,4.2,2.2],[29.5,4,2.1],[30,2.6,1.9]],t),far=wp*.75,halo=key([[24.5,8],[27,9],[28.5,11],[29,20],[29.5,18],[30,12]],t)[0],DARK=[.62,.2,.1],edge=p=>p[0]<=3||p[0]>=717||p[1]<=3||p[1]>=969;
    const lagPx=key([[24.5,20],[27,30],[28,34],[29,60],[29.5,80],[30,30]],t)[0];
    for(let c=0;c<6;c++){const P=[],late=1-(c>>1);for(let i=0;i<=n;i++)P.push([V6[c*(n+1)*2+i*2],V6[c*(n+1)*2+i*2+1]]);const wd=i=>i<=C6.N1?mix(wb,wp,i/C6.N1):mix(wp,far,(i-C6.N1)/20);
      for(const[a,b,d]of[[P[0],P[1],1],[P[n],P[n-1],0]])if(edge(a)){const l=Math.hypot(a[0]-b[0],a[1]-b[1])||1,q=[a[0]+(a[0]-b[0])/l*900,a[1]+(a[1]-b[1])/l*900];seg(o,q,a,d?HOT:DARK,d?HOT:DARK,g,g,d?wb:far,halo,.5,0,1)}
      let d=0;const L=[];for(let i=0;i<=n;i++){if(i)d+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);L.push(d)}
      const tip=L[C6.N1]+late*lagPx;for(let i=0;i<n;i++){const lit=x=>clamp((tip-L[x])/6+.5);seg(o,P[i],P[i+1],V.mix(DARK,HOT,lit(i)),V.mix(DARK,HOT,lit(i+1)),g,g,wd(i+.5),halo,lit(i+.5)?.5:.3,0,1);const f=x=>clamp(1-Math.abs(L[x]-tip)/38),on=ease(24.6+(c>>1)*.12,25+(c>>1)*.12,t),a=f(i)*on,b=f(i+1)*on;if(a||b)seg(w,P[i],P[i+1],WHITE,WHITE,a,b,wd(i+.5)*1.15,halo*.45,.55,.6,1)}}
    G.glow(o);G.glow(w)}
  function boardScene(t){const c=boardCam(t);G.camera(c.v,c.T,t>37?60:300);const mc=woken(t),im=ease(31.7,32.3,t);
    const ph=read(t),answers=t>32.3&&t<38.2;G.model(motions(H.kin,rest),board(1,mc,im*(answers?mix(.8,1.2,ph<.35?1-ease(.1,.35,ph):ease(.8,1,ph)):1)),{hidden:0});const o=[],w=[],zoom=2**(c.v[3]-3.58),k=Math.min(zoom,5);wires(t);
    arrive(o,w,t,k);if(im>0)bus(o,w,t,im,k);
    chip(o,mc,zoom,answers?.72+.3*(ph>.7?ease(.7,.78,ph):1-ease(0,.35,ph)):1);G.glow(o);G.glow(w);const f=ease(38.35,38.8,t);if(f>0)wash([.47,.2,.13],f)}
  // one read of the sensor every .6 s: chip select goes low, the request leaves on MOSI under the clock, the answer comes back on MISO
  const read=t=>((t-34.1)/.6%1+1)%1;
  function bus(o,w,t,im,k){const p=read(t),dim=V.mix([0,0,0],SKY,.62),PALE=[.72,.9,1],q=n=>sub(BUS[n],30),low=ease(.98,1,p)+(1-ease(.74,.8,p));
    for(const n of['sck','mosi'])poly(o,BUS[n],dim,.75*im,.62*k,5*k,.3);
    const S=q('sck'),run=p<.7?1-ease(.62,.7,p):0;if(run)for(let i=0;i<S.length-1;i++)if(((i-p*150)%9+9)%9<4.5)seg(o,S[i],S[i+1],SKY,SKY,run*im,run*im,.75*k,6*k,.45);
    const along=(P,at,tail,c,head,wd)=>{const n=P.length-1;for(let i=0;i<n;i++){const u=1-i/n,f=x=>x>at?0:x<at-tail?0:1-(at-x)/tail,a=f(u),b=f(u-1/n);if(a||b)seg(o,P[i],P[i+1],c,c,a*im,b*im,wd*k,9*k,.6);const g=x=>clamp(1-Math.abs(x-at)/.045),d=g(u),e=g(u-1/n);if(d||e)seg(w,P[i],P[i+1],head,head,d*im,e*im,wd*1.25*k,8*k,.7,.5)}};
    if(p<.32)along(q('mosi'),p/.3,.35,SKY,WHITE,.85);
    const M=q('miso'),glow=p>.7?1-ease(.74,1,p)*.55:p<.27?.45*(1-ease(0,.25,p)):0;poly(o,BUS.miso,V.mix(dim,SKY,.35),.95*im,.8*k,6*k,.35);
    if(glow)poly(o,BUS.miso,PALE,glow*im,1.05*k,12*k,.75);
    if(p>=.27&&p<=.74){const R=M.slice().reverse();along(R,(p-.27)/.45,1.4,V.mix(SKY,WHITE,.25),WHITE,1.05)}
    poly(o,BUS.cs,V.mix(dim,SKY,low*.35),im*mix(.7,1,low),.55*k,mix(4,6,low)*k,mix(.2,.35,low));
    const at=pcb(-13.77,193.3),lit=p<.3?1-ease(0,.3,p)*.4:.6*(1-ease(.3,.5,p))+.25;seg(o,at,at,SKY,SKY,im*lit,im*lit,.1,34*k,.55)}
  const chip=(o,al,zoom,deep=1)=>{if(!al)return;const e=6.25,r=[],h=[...HOT.map(x=>x*.93),.58*deep*al],f=[[-e,-e],[e,-e],[e,e],[-e,e]].map(p=>pcb(p[0],183+p[1]));quad(r,...f,h,h,h,h);G.ribbon(r);const q=[pcb(-e,183-e),pcb(e,183-e),pcb(e,183+e),pcb(-e,183+e),pcb(-e,183-e)];poly(o,q,HOT,al,1.2*Math.min(zoom,8),7*Math.min(zoom,3),.35);if(zoom<2.5)poly(o,q,[.8,.3,.12],al*clamp(2.5-zoom),.5,36*zoom,.3)};
  const sub=(P,n)=>{const o=[];for(let i=0;i<P.length-1;i++)for(let j=0;j<n;j++)o.push(V.mix(P[i],P[i+1],j/n));o.push(P[P.length-1]);return o};
  const grow=(P,g)=>{const l=[0];for(let i=1;i<P.length;i++)l.push(l[i-1]+Math.hypot(...V.sub(P[i],P[i-1])));const e=l[l.length-1]*g,o=[P[0]];for(let i=1;i<P.length;i++){if(l[i]<=e)o.push(P[i]);else{o.push(V.mix(P[i-1],P[i],(e-l[i-1])/(l[i]-l[i-1])));break}}return o};
  const wash=(c,a)=>{const x0=-view[0]/view[2],y0=-view[1]/view[2],x1=x0+W/view[2],y1=y0+Hh/view[2],k=[...c,a],r=[];quad(r,[x0,y0],[x1,y0],[x1,y1],[x0,y1],k,k,k,k,1);G.ribbon(r)};
  // ---- three torques that chase a target
  const TARGET=[[38.7,119,165],[39.25,119,165],[39.75,130,174],[40.25,112.3,185.1],[40.75,93.0,188.6],[41,93.0,194.7],[41.5,108.8,200.9],[42,128.9,208.8],[42.5,120.2,185.1],[43,112.3,178.9],[43.25,100.0,176.3],[43.75,90.4,166.7],[44.5,87.7,157.0],[59,88,157]],START=[80*x25,72*x25];
  const J1=[[38.7,186,44],[39.25,195,23],[39.75,193,21],[40.25,163.2,51.8],[40.75,136.0,98.2],[41,147.4,89.5],[41.5,171.1,96.5],[42,204.4,92.1],[42.5,225.4,74.6],[43,233.3,66.7],[43.25,221.9,60.5],[43.75,193.0,61.4],[44.5,179.8,64.0],[45,203.5,83.3],[45.5,233.3,96.5],[46,227.2,82.5],[47,164.9,29.8],[47.5,127.2,41.2],[48,118.4,81.6],[48.5,157.9,107.0],[49,209.6,111.4],[49.5,236.8,101.8],[50,219.3,71.1],[50.5,171.9,31.6],[51.2,131.6,52.6]],J2=[[38.7,170,60],[39.25,192,55],[39.75,193,48],[40.25,182.5,82.5],[40.75,179.8,123.7],[41,182.5,117.5],[41.5,191.2,118.4],[42,200.9,111.4],[42.5,186.8,80.7],[43,177.2,63.2],[43.25,166.7,54.4],[43.75,147.4,50.0],[44.5,147.4,43.0],[45,174.6,41.2],[45.5,184.2,57.9],[46,164.0,72.8],[47,172.8,21.1],[47.5,134.2,8.8],[48,86.8,20.2],[48.5,131.6,15.8],[49,200.0,19.3],[49.5,191.2,56.1],[50,159.6,69.3],[50.5,170.2,23.7],[51.2,131.6,17.5]];
  const soft=(K,t)=>{let i=0;while(i<K.length-2&&K[i+1][0]<t)i++;const a=K[i],b=K[i+1],p=K[i-1]||a,q=K[i+2]||b,h=b[0]-a[0],s=clamp((t-a[0])/h);return[1,2].map(k=>{const m0=a===p?0:(b[k]-p[k])/(b[0]-p[0])*h,m1=b===q?0:(q[k]-a[k])/(q[0]-a[0])*h;return(2*s*s*s-3*s*s+1)*a[k]+(s*s*s-2*s*s+s)*m0+(3*s*s-2*s*s*s)*b[k]+(s*s*s-s*s)*m1})};
  const pt=(K,t)=>soft(K,t).map(v=>v*x25);
  const bowl=(c,rx,ry,al,e)=>{const m=q=>[c[0]+(e[0]-c[0])*(1-q*q),c[1]+(e[1]-c[1])*(1-q*q)];const N=48,stops=[[0,1,.9,.55],[.22,1,.7,.27],[.45,1,.42,.2],[.66,.94,.17,.28],[.84,.68,.1,.42],[1,.27,.09,.38]],r=[],o=[];for(let j=0;j<stops.length-1;j++)for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,p=(q,x)=>{const z=m(q);return[z[0]+Math.cos(x)*rx*q,z[1]+Math.sin(x)*ry*q]},s=stops[j],e=stops[j+1];quad(r,p(s[0],a),p(e[0],a),p(e[0],b),p(s[0],b),[...s.slice(1),al],[...e.slice(1),al],[...e.slice(1),al],[...s.slice(1),al],1)}G.ribbon(r);for(const q of[.36,.52,.64,.74,.83,.91,.98]){const P=[];for(let i=0;i<=N;i++){const z=m(q);P.push([z[0]+Math.cos(i/N*TAU)*rx*q,z[1]+Math.sin(i/N*TAU)*ry*q])}poly(o,P,[1,.72,.78],al*.6,.55,1,0,1)}seg(o,c,c,[.5,.03,.12],[.5,.03,.12],al,al,1,rx*.95,.62,0,1);return o};
  function torques(t){const e=pt(TARGET,t),still=t>44.4,c=still?[87*x25,145*x25]:[e[0],e[1]-12*x25],out=bowl(c,48*x25,33.5*x25,1,e);G.glow(out);
    // surface swept by the last positions
    const T0=still?Math.max(44.5,t-3.6):t-.55,n=still?Math.ceil((t-T0)/.022):24,r=[],o=[];let p=null;for(let i=0;i<=n;i++){const s=mix(T0,t,i/n),a=pt(J1,s),b=pt(J2,s),z=still?e:pt(TARGET,s),f=still?.55+.45*i/n:i/n,q=[a,b,z,f];if(p&&s>38.7){const w=(still?.17:.4)*(still?.7+.3*f:f)*(.8+.2*Math.sin(i*2.4));const k=[.86,.68,.68,w],k0=still?k:[...k.slice(0,3),w*.9];for(const[u,v,x,y]of[[START,START,a,p[0]],[p[0],a,b,p[1]],[p[1],b,z,p[2]]])quad(r,u,v,x,y,k0,k,k,k0,1);seg(o,p[0],a,WHITE,WHITE,.3*f,.3*f,.5,1,0,0,1);seg(o,p[1],b,WHITE,WHITE,.3*f,.3*f,.5,1,0,0,1)}p=q}
    G.ribbon(r);const a=pt(J1,t),b=pt(J2,t);for(const[u,v]of[[START,a],[a,b],[b,e]])seg(o,u,v,WHITE,WHITE,.95,.95,1.3,5,.25,0,1);cross(o,START);cross(o,a);cross(o,b);star(o,e,13);
    if(!still){const q=[];for(let s=Math.max(38.8,t-2.4);s<=t;s+=.06){const z=pt(TARGET,s),h=t-s;q.push([z[0]-h*(t<42?95:-60)+Math.sin(s*9)*9*h,z[1]-h*(t<42?80:-40)+Math.cos(s*7)*12*h])}q.push(e);poly(o,q,[.8,.1,.16],.75,1.3,3,.25,1)}G.glow(o);
    const l=ease(39,39.4,t),m=(p,q,dx,dy)=>[(p[0]+q[0])/2+dx,(p[1]+q[1])/2+dy];tau('1',...m(START,a,-18,-12),l);tau('2',...m(a,b,10,-6),l);tau('3',...m(b,e,14,6),l)}
  // ---- the cost of every choice, a surface with one lowest point
  const cost=prog(gl,HEADER+`layout(location=0)in vec2 a;out vec2 r;void main(){gl_Position=vec4(a,0,1);r=(vec2(a.x*.5+.5,.5-a.y*.5)*uS-uV.xy)/uV.z;}`,`#version 300 es
precision highp float;in vec2 r;out vec4 o;uniform vec4 uB,uD;uniform float uA,uTm,uX;
float B(vec2 p,vec2 c,vec2 s){p=(p-c)/s;return exp(-dot(p,p));}
float n(vec2 p){return sin(p.x*1.3+uTm*.22+1.2*sin(p.y*.9+.6))*.5+.5*sin(p.y*1.1-uTm*.17+1.4*sin(p.x*.7+2.));}
void main(){vec2 p=(r-uB.xy)/uB.zw;float tilt=uD.x; // tilt 1: oblique, 0: from above
 float d=length(p);vec2 z=(r-uB.xy)/107.;
 float ob=.43-.42*B(z,vec2(-1.3,-2.6),vec2(3.1,2.1))-.36*B(z,vec2(5.,-.5),vec2(1.5,1.7))-.42*B(z,vec2(4.2,5.6),vec2(2.4,1.7))-.12*B(z,vec2(-1.2,3.),vec2(1.2,3.))+.04*n(z*.6);
 float up=.25+.03*z.y+.02*z.x+.03*n(z*.4+uD.yz);up*=smoothstep(-4.6,-2.2,z.y-.12*z.x);
 float light=mix(up,ob,tilt)*(1.-.35*tilt*(1.-smoothstep(.9,1.9,d)));
 vec3 c=vec3(.93,.98,1.)*light;
 float k=0.;for(int i=0;i<7;i++){float R=1.2+float(i)*.2+float(i*i)*.025;vec2 q=p-vec2(0,-.35*tilt*float(i)*.22);float e=abs(length(q)-R)*uB.z*uX;k=max(k,(1.-smoothstep(.3,1.3,e))*(.12-.012*float(i))*smoothstep(1.3+tilt*.0,.2,q.y*tilt));}
 c+=k;
 vec2 b=p;float q=length(b),cut=1.-tilt*smoothstep(.55,.75,b.y+.0*b.x)*.98;vec3 f=mix(vec3(1.,.72,.25),vec3(1.,.33,.1),smoothstep(0.,.55,length(b-vec2(0,.35*tilt))));f=mix(f,vec3(1.,.1,.2),smoothstep(.45,.92,q));
 c=mix(c,f,(1.-smoothstep(.93,1.06,q))*cut);o=vec4(c*uA,uA);}`),qv=gl.createVertexArray();gl.bindVertexArray(qv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  function costScene(t){const b=key([[50.8,88,143,37,27],[51.5,88,141,37,27],[52,88,146,37,26],[53,88,147,37,28],[54,90,153,38,29],[55,108,163,38,31],[56,127,164,39,32],[57,124,163,39,33],[58,100,151,40,37],[59,83,149,40,39],[59.6,84,150,40,39]],t).map(v=>v*x25);
    gl.useProgram(cost.p);G.common(cost.u);gl.uniform4f(cost.u.uB,...b);gl.uniform4f(cost.u.uD,1-ease(51.6,54.4,t),t*.02,0,0);gl.uniform1f(cost.u.uA,A*(1-ease(58.6,59.3,t)));gl.uniform1f(cost.u.uTm,t-51);gl.uniform1f(cost.u.uX,view[2]);gl.bindVertexArray(qv);gl.drawArrays(gl.TRIANGLES,0,3);
    // the point that rolls down
    const s=key([[51.8,140,20],[52.4,134,60],[53,123,82],[53.6,100,118],[54.2,90,152],[55,108,163],[56,127,164],[57,124,166],[58,101,152],[59,88,156],[59.6,88,157]],t).map(v=>v*x25),o=[],al=ease(51.8,52.3,t);if(al>0){star(o,s,17,al);if(t<55)for(const[a,x,y]of[[52.2,140,20],[53.05,127,64]])if(t>a)cross(o,[x*x25,y*x25],5,.6*ease(a,a+.3,t)*(1-ease(54.6,55.2,t)));const q=[];for(let u=Math.max(54.5,t-1.2);u<=t;u+=.08){const k=key([[55,108,163],[56,127,164],[57,124,166],[58,101,152],[59,88,156]],u);q.push([k[0]*x25-(t-u)*13+Math.sin(u*8)*3,k[1]*x25+(t-u)*30])}if(q.length>1)poly(o,q.reverse(),[1,.5,.15],u=>.8*(1-u),.8,3,.2,1)}G.glow(o)}
  // ---- 2400 of the real searches, all ending at the same point. Light adds up in a float buffer, then bloom and tone curve
  const DN=2400,DS=54,DV=new Int16Array(desc,0,DN*DS*2),DE=new Uint8Array(desc,DN*DS*4,DN),GOAL=[250,454],DK=1050/25000,stepOf=s=>(s<20?s:2*s-19)/87;
  const HV=HEADER+`layout(location=0)in vec2 a;layout(location=1)in float e;uniform float uK,uPt;out float u,g;vec2 at(vec2 q){return vec2(${GOAL})+q*uK;}
void main(){gl_Position=flat2(at(a));gl_PointSize=max(uPt*uV.z,1.);int s=gl_VertexID%${DS};u=float(s<20?s:2*s-19)/87.;g=e;}`,
    FQ=`#version 300 es
precision highp float;in vec2 q;uniform sampler2D uT0,uT1;uniform vec2 uD;uniform float uA;out vec4 o;`,
    QV=`#version 300 es
layout(location=0)in vec2 a;out vec2 q;void main(){q=a*.5+.5;gl_Position=vec4(a,0,1);}`,
    hl=prog(gl,HV,`#version 300 es
precision highp float;in float u,g;uniform float uH,uG,uW;out vec4 o;void main(){if(u>uH)discard;float f=clamp((u-g)/.45,0.,1.);vec3 c=u<g?vec3(.93,.96,1.)*.66:mix(vec3(1.,.13,.08),vec3(1.,.31,.14),f);o=vec4(c*uG*(1.+2.6*uW*exp(-(uH-u)/.022)),1);}`),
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
  function cloud(t,al){cloudBuffers();const u=clamp((t-60.85)/3.15)**1.12,x=u*87,k=x<20?Math.min(19,Math.floor(x)):Math.min(DS-2,Math.floor((x+19)/2)),a=stepOf(k)*87,fr=clamp((x-a)/(stepOf(k+1)*87-a)),end=clamp((u-.8)/.2);
    for(let i=0;i<DN;i++){const o=(i*DS+k)*2;heads[i*2]=mix(DV[o],DV[o+2],fr);heads[i*2+1]=mix(DV[o+1],DV[o+3],fr)}
    gl.disable(gl.DEPTH_TEST);gl.bindFramebuffer(gl.FRAMEBUFFER,F.f[3]);gl.viewport(0,0,W,Hh);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendEquation(gl.FUNC_ADD);gl.blendFunc(gl.ONE,gl.ONE);
    gl.useProgram(hl.p);G.common(hl.u);gl.uniform1f(hl.u.uK,DK);gl.uniform1f(hl.u.uPt,1);gl.uniform1f(hl.u.uH,u);gl.uniform1f(hl.u.uG,GAIN*view[2]);gl.uniform1f(hl.u.uW,1-clamp((u-.85)/.15));gl.bindVertexArray(va);gl.drawElements(gl.LINES,DN*(DS-1)*2,gl.UNSIGNED_INT,0);
    gl.useProgram(hp.p);G.common(hp.u);gl.uniform1f(hp.u.uK,DK);gl.bindVertexArray(hv);gl.bindBuffer(gl.ARRAY_BUFFER,hbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,heads);const dot=(size,c,m,first,n)=>{gl.uniform1f(hp.u.uPt,size);gl.uniform3f(hp.u.uL,c[0]*m,c[1]*m,c[2]*m);gl.drawArrays(gl.POINTS,first,n)},ph=1-clamp((u-.7)/.3);
    if(ph>0)dot(3.6,[.62,.6,.57],.62*ph,0,DN);if(end>0){dot(95,[1,.74,.42],.4*end,DN,1);dot(26,[1,.74,.42],2.2*end,DN,1)}
    gl.disable(gl.BLEND);gl.bindFramebuffer(gl.READ_FRAMEBUFFER,F.f[3]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,F.f[0]);gl.blitFramebuffer(0,0,W,Hh,0,0,W,Hh,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    gl.bindVertexArray(qv);gl.activeTexture(gl.TEXTURE0);const pass=(from,to,dx,dy)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,F.f[to]);gl.viewport(0,0,F.w,F.h);gl.bindTexture(gl.TEXTURE_2D,F.t[from]);gl.uniform2f(hb.u.uD,dx,dy);gl.drawArrays(gl.TRIANGLES,0,3)},B=1.6*view[2];gl.useProgram(hb.p);gl.uniform1i(hb.u.uT0,0);pass(0,1,B/F.w,0);pass(1,2,0,B/F.h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,Hh);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);gl.useProgram(ht.p);gl.uniform1i(ht.u.uT0,0);gl.uniform1i(ht.u.uT1,1);gl.uniform1f(ht.u.uA,al);gl.bindTexture(gl.TEXTURE_2D,F.t[0]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,F.t[2]);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  const GAIN=.122;
  function searches(t){const o=[];if(t<61){const h=x=>1-(1-clamp((x-59.5)/1.2))**2.7,lag=mix(.24,.05,ease(59.8,60.4,t)),fade=ease(59.5,59.6,t)*(1-ease(60.7,61,t)),lum=mix(.09,1,ease(59.65,60.3,t)**1.3);
      if(fade>0)for(let i=0;i<DN;i++){const k=i*DS*2,x=DV[k]*DK,y=DV[k+1]*DK,d=((i*.618)%1)*.05,s=h(t-d),e=h(t-d-lag),a=lum*(.4+.6*((i*.377)%1))*fade;if(s>0)seg(o,[GOAL[0]+x*s,GOAL[1]+y*s],[GOAL[0]+x*e,GOAL[1]+y*e],[.93,.95,1],[.93,.95,1],a,a*.25,.6,1,0,0,1)}G.glow(o,true)}
    if(t>60.8)cloud(t,A*(1-ease(65.2,65.75,t))*ease(60.8,61,t));
    const k=ease(64.2,65.6,t);if(k>0){const q=[],sp=ease(66,66.9,t);for(let i=0;i<6;i++){const y=mix(GOAL[1],(93+i*19.9)*x25+(0),sp),x=mix(GOAL[0],85*x25,sp),c=V.mix([1,.85,.5],SIX[i].c,sp);seg(q,[x,y],[x,y],c,c,k,k,mix(5,2.6,sp),mix(26,9,sp),.75,.35,1)}G.glow(q)}}
  // ---- the answer leaves the chip and runs to the six servos
  function outCam(t){const face=[-2.618,0,0];if(t<=69.8){const s=line([[67,6.95],[67.6,6.85],[68,6.05],[68.5,4.42],[69,3.66],[69.8,3.6]],t)[0],edge=line([[67,85,143],[67.6,85,143],[68,84,154],[68.5,76,157],[69,91,156],[69.8,87,155]],t);return{v:[...face,s,edge[0]*x25,edge[1]*x25,0],T:pcb(6,182.5)}}
    // down along the cables: attitude, scale, where the axis stands across, height on the axis at mid frame
    const c=key([[69.8,-2.618,0,3.6,226,181],[70,-2.63,.03,3.55,205,175],[70.25,-2.7,.1,3.3,225,157.7],[70.5,-2.77,.15,3.22,275,137],[70.75,-2.85,.18,3.22,320,126],[71,-2.93,.2,3.22,335,116],[71.25,-3.02,.2,3.12,345,99],[71.5,-3.1,.17,3,352,82],[71.75,-3.17,.14,2.86,358,64],[72,-3.22,.1,2.78,360,49],[72.25,-3.24,.03,2.7,361,31],[72.5,-3.25,-.05,2.66,362,17],[73,-3.258,-.2,2.62,362,10],[73.5,-3.252,-.251,2.559,363.5,8],[74.75,-3.09,-.24,2.5,366,5.5],[75.2,-3.05,-.24,2.48,366,5]],t),j=ease(69.7,70.05,t);
    if(j<1){const T=pcb(6,182.5),q=pcb(0,c[4]);return{v:[mix(face[0],c[0],j),c[1]*j,0,mix(3.6,c[2],j),mix(87*x25,c[3],j),mix(155*x25,486,j),2.5*j],T:V.mix(T,[0,0,c[4]],j)}}
    return{v:[c[0],c[1],0,c[2],c[3],486,2.5],T:[0,0,c[4]]}}
  function answer(t){const c=outCam(t);G.camera(c.v,c.T,t<69?60:t<69.8?200:900);const zoom=2**(c.v[3]-3.6),far=ease(70,71.6,t),wob=ease(72.8,73.4,t),ang=[0,1,2,3,4,5].map(i=>wob*4*Math.sin(t*1.9+i*1.7)),M=motions(H.kin,ang);
    const on=[0,0,0,0,0,0],lit=ease(71.1,71.6,t)*(1-ease(72.3,72.7,t));const hit=i=>72.38+(5-i)*.1,flash=i=>ease(hit(i),hit(i)+.12,t)*(1-ease(hit(i)+.15,hit(i)+1,t));SIX.forEach((s,i)=>on[s.m*2+s.inner]=ease(hit(i),hit(i)+.2,t));
    G.model(M,i=>{const p=parts[i];if(['pcb','comp','mcu','imu'].includes(p.layer))return far<1?board((1-far)*(t<68.2?.45:1)*ease(67,67.4,t),1,0)(i):null;if(!far)return board(1,1,0,{around:.12})(i);const s=showTail(on,far,{mid:(1-ease(71.8,72.6,t))*.4,shell:.12,frame:.42,tube:.1,dim:.4,who:THIRD})(i);return s},{hidden:.03});
    const o=[],w=[],k=Math.min(zoom,8);if(far<1){const sv=A;A*=1-far;chip(o,ease(67,67.4,t),zoom,mix(.62,1,ease(67.9,68.6,t)));A=sv}
    const g=key([[67.6,0],[68,.07],[68.5,.3],[69,.62],[69.7,1],[70,1]],t)[0];const wait=ease(67,67.3,t)*(1-ease(67.7,68,t));SIX.forEach((s,i)=>{const tr=sub(s.tr,8);if(wait>0){const z=pcb(6,183.74-i*.5);seg(w,z,z,s.c,s.c,wait,wait,3.6,13,.8,.4)}poly(o,tr,s.c,.3*(1-far)*ease(67.3,68,t),1*Math.min(k,2.6),6,.3);if(g>0){poly(o,grow(s.tr,g),s.c,(1-far),1.25*Math.min(k,2.6),9,.5);if(g<1){const e=grow(s.tr,g),z=e[e.length-1];seg(w,V.mix(z,e[e.length-2],.25),z,WHITE,WHITE,.3,1,1.5*Math.min(k,2.6),8,.6)}}
      const late=[.6,.5,.4,.3,.1,0][i]*ease(69.9,70.6,t),h=key([[69.6,0],[70,.27],[70.25,.4],[70.5,.5],[70.75,.57],[71.25,.68],[71.6,.8],[72,.95],[72.3,1],[73.2,1]],t-late)[0],n=s.out.length;if(t>68.4){poly(o,s.out,s.c,u=>(u<h?1:.36)*ease(68.4,69,t),1.3+1.3*ease(69.8,70.4,t)*(1-ease(71.6,72.6,t)),12,.5);if(h>0&&h<1)pulse(w,s.out,h,.085,1.6+1.2*ease(69.8,70.4,t)*(1-ease(71.6,72.6,t)),WHITE,8,.5)}
      if(on[s.m*2+s.inner]>0){const e=s.out[n-1],q=on[s.m*2+s.inner];seg(o,e,e,s.c,s.c,0,0,1,1,0);const f=flash(i),g=V.mix(s.c,WHITE,.18*f);seg(o,e,e,g,g,q,q,.1,40+16*f,.72+.28*f);seg(o,e,e,g,g,q,q,.1,95+25*f,.2+.32*f);if(f>0)seg(w,e,e,g,g,.8*f,.8*f,2,24,.9)}});
    const f=ease(71.9,73.2,t);if(f>0)for(let j=0;j<3;j++)flame(o,M,j,64*f,1);G.glow(o);G.glow(w)}
  // ---- simulated launches, folded into one envelope
  const rnd=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)},SIM=Array.from({length:460},(_,i)=>[rnd(i)*TAU,rnd(i+.3)*2-1,rnd(i+.6),rnd(i+.8)]);
  // half width of the bundle of launches at 79 s, measured on the reel
  const WID=[[245,2],[290,3],[350,7],[395,3.5],[420,7],[450,20],[486,33],[520,26],[545,12],[562,5],[580,30],[610,90],[640,125],[665,134],[690,125],[715,85],[735,35],[752,10]];
  let groundLines={};
  function sims(t){const v=[4.2+(t-75)*.12,.14,0,...key([[74.7,.02,359,302*x25],[75.25,.02,359,297*x25],[76,.05,359,267*x25],[77,.1,359,180*x25],[78,.12,359,108*x25],[78.75,.13,359,88*x25],[80,.13,359,88*x25]],t),.3];G.camera(v,[0,0,-37],1500);const tp=G.project([0,0,-37]),x0=tp[0],apex=752,o=[],B=[];const f=ease(74.8,75.4,t);
    {const r=[],rings=[[0,1,.86,.84,.9],[.05,.98,.8,.78,.72],[.14,.74,.62,.62,.52],[.32,.52,.5,.52,.4],[.6,.42,.43,.45,.3],[.82,.36,.37,.39,.16],[1,.3,.31,.33,0]],at=(k,a)=>{const x=Math.cos(a)*rings[k][0]*640;return[x0+x,apex-5+(x/360)**2*36+Math.sin(a)*rings[k][0]*300]},c=k=>[...rings[k].slice(1,4),rings[k][4]*f];
      for(let k=0;k<rings.length-1;k++)for(let j=0;j<28;j++){const a=Math.PI*j/28,b=Math.PI*(j+1)/28;quad(r,at(k,a),at(k,b),at(k+1,b),at(k+1,a),c(k),c(k),c(k+1),c(k+1),1)}G.ribbon(r)}
    const same=x0.toFixed(2)+(f*A).toFixed(3);if(groundLines.key!==same){for(let i=0;i<4200;i++){const r0=rnd(i+.11)**.62,a0=Math.PI*rnd(i+.47),da=(rnd(i+.71)-.5)*1.1*(.25+r0),dr=.14+.3*rnd(i+.93),lift=(rnd(i+.37)-.62)*26*(1-Math.sin(a0)),P=[],n=8;for(let j=0;j<=n;j++){const u=j/n,q=Math.max(0,r0+dr*(u-.5)),a=clamp(a0+da*u*u,-.01,Math.PI+.01),x=Math.cos(a)*q*640;P.push([x0+x,apex-5+(x/360)**2*36+Math.sin(a)*q*300+lift*u*r0])}
        const c=V.mix([1,.78,.75],[.8,.84,.86],clamp(r0*3)),v=f*.135*mix(1,.6,r0)*(1-ease(.75,1.05,r0));for(let j=0;j<n;j++)seg(B,P[j],P[j+1],c,c,v*Math.sin(Math.PI*(j+.3)/(n+.6)),v*Math.sin(Math.PI*(j+1.3)/(n+.6)),.35,1,0,0,1)}groundLines={key:same,a:new Float32Array(B)}}
    G.glow(groundLines.a,true);if(tp[1]<apex-40){const col=y=>y<430?V.mix([1,.97,.86],[1,.86,.46],clamp((y-280)/150)):y<560?V.mix([1,.84,.42],[1,.56,.2],(y-430)/130):V.mix([1,.55,.22],[.93,.25,.13],clamp((y-560)/85)),N=64,grown=ease(720,600,tp[1]),half=y=>key(WID,y)[0]*mix(.15,1,grown)*(.08+.92*ease(-6,95,y-tp[1])),s0=[],body=[],y0=tp[1]+4;{const h=[],a=.9*grown,lo=[.62,.2,.07],mid=[.75,.36,.1];seg(h,[x0,Math.max(y0,300)],[x0,520],mid,mid,a,a,.1,48,.55,0,1);seg(h,[x0,560],[x0,735],lo,lo,a,a,.1,190,.42,0,1);seg(h,[x0,600],[x0,720],lo,lo,a,a,.1,300,.14,0,1);G.glow(h)}
      let p=null;for(let j=0;j<=N;j++){const y=mix(y0,752,j/N),w=half(y),c=col(y),q=[x0-w,x0+w,y,[...c,(y<560?.86:mix(.8,.6,clamp((y-600)/80)))*grown],[...V.mix(c,[1,.95,.8],y<470?.5:.12),(y<560?.95:mix(.85,.5,clamp((y-590)/90)))*grown]];if(p){quad(body,[p[0],p[2]],[x0,p[2]],[x0,y],[q[0],y],p[3],p[4],q[4],q[3],1);quad(body,[x0,p[2]],[p[1],p[2]],[q[1],y],[x0,y],p[4],p[3],q[3],q[4],1);for(const k of[0,1]){const h=V.mix(c,[.9,.36,.1],y<560?.7:0);seg(s0,[p[k],p[2]],[q[k],y],h,h,.9*grown,.9*grown,.7,16,.5,0,1)}}p=q}G.ribbon(body);G.glow(s0);s0.length=0;
      const at37=Array.from({length:37},(_,j)=>{const y=mix(y0,752,j/36);return[y,half(y),col(y)]});for(let i=0;i<320;i++){const[ph,,r2]=SIM[i],m=.2+.8*Math.sqrt(rnd(i+.21));let p=null;for(let j=0;j<=36;j++){const[y,hw,c]=at37[j],q=[x0+hw*m*Math.cos(ph+(y-245)/507*(1+2*r2)),Math.min(752,y+(j?r2*13:0))];if(p){const a=(y<560?.03:.06)*grown;seg(s0,p[0],q,p[1],c,a,a,.5,1,0,0,1)}p=[q,c]}}G.glow(s0,true)}
    const e=[];seg(e,[x0,apex],[x0,apex],[.85,.34,.27],[.85,.34,.27],.8*f,.8*f,.1,120,.6);for(const d of[-1,1])seg(e,[x0,apex],[x0+d*150,apex+6],[.95,.62,.56],[.5,.3,.28],.9*f,0,1,30,.85,0,1);seg(e,[x0-6,apex],[x0+6,apex],[1,.86,.8],[1,.86,.8],f,f,2,20,.9,.5,1);G.glow(e);
    G.camera(v,[0,0,-37],1500);G.model(motions(H.kin,rest),whole(1,1.7),{hidden:0,width:1.05})}
  // ---- roll, burnout, tumble: the flight log again
  function roll(t){const ft=key([[79,.78],[80,.84],[80.5,.89],[81.5,1.12],[82.25,1.3],[83,1.49],[84,2.01],[84.5,2.17],[85,2.34],[85.5,2.41],[86,2.505],[86.5,2.63],[87,2.8],[87.5,3.4],[88.5,3.76],[89,4.06],[89.5,4.45],[90,4.98],[92,4.98]],t)[0],scale=key([[79.5,.6,.62],[80.5,.76,.76],[81.5,.82,.9],[83,.89,1],[84,.88,1.08],[84.5,.92,1.1],[85.5,.95,1.1],[87,.9,1.05]],t),len=key([[79.5,415],[80,415],[80.5,426],[81.5,440],[83,447],[84,430],[85,412],[90,400],[91,400],[91.3,440],[91.6,700],[92,1500]],t)[0],tail=key([[79.5,121,177],[80,121,177],[80.5,121,174],[81.5,120,167],[83,114,166],[84,117,162],[85,136,160],[85.5,146,160],[86,174,137],[86.5,107,90],[87,90,108],[87.5,143,95],[88.5,126,95],[89,102,100],[89.5,102,170],[90,130,187],[90.9,133,188],[91.3,134,205],[91.6,142,290],[92,150,560]],t).map(v=>v*x25);
    flight(ft,len,tail,1,{rays:t<91.2?2:0,r0:.055,r1:.2,lines:1-ease(90.6,91,t),scale,ground:t<86?1-ease(84,85,t):0})}
  // ---- the nose
  const NA=149,R0=36,Z0=714,HINGE=[[NA,1],[NA+180,1]].map(([a])=>{a*=Math.PI/180;return{c:[Math.cos(a)*R0,Math.sin(a)*R0,Z0],u:[-Math.sin(a),Math.cos(a),0]}});
  function nose(t){const v=key([[91.7,1,0,0,.6,350,150,.4],[92,1.08,.01,0,.86,352,95,.5],[92.5,1.15,.08,0,1.88,366,430,.5],[93,1.32,.2,0,2,360,560,0],[93.4,1.3,.2,0,1.5,360,540,0],[93.75,1.05,.2,0,1.19,360,528,0],[94,.85,.2,0,1.06,360,508,0],[94.5,.58,.19,0,.98,360,496,0],[96.5,.52,.18,0,.98,360,496,0]],t),a=.98*key([[93.25,0],[93.6,.05],[94,.42],[94.5,.98],[95,1],[97.5,1]],t)[0];
    G.camera(v,[0,0,710],700);const M=motions(H.kin,rest,a?M=>{HINGE.forEach((h,i)=>M[19+i]=turn(a,h.u,h.c))}:null);
    G.model(M,i=>{const p=parts[i],l=p.layer;return l==='nose'?{g:3,line:lum(1,1),inner:.1,w:1.2}:l==='head'?{g:2,line:lum(1,.85),inner:.45}:l==='tubebody'?{g:1,line:lum(1,.7),inner:.8}:null},{hidden:0});
    const P=smooth([[-30,18,-100],[-30,18,200],[-30,18,560],[-29,18,640],[-18,8,672],[0,0,700]],10),o=[],w=[],on=1-ease(95.4,96.6,t)*.85;poly(o,P,[.95,.55,.15],.4*on,.6,4,.25);pulse(w,P,clamp((t-91.8)/1.7)*1.05,.08,1,[1,.8,.45]);const g=ease(93.2,93.6,t)*(1-ease(94.8,95.6,t));if(g>0)seg(o,[0,0,700],[0,0,700],[.85,.5,.2],[.85,.5,.2],g,g,.1,30,.8);G.glow(o);G.glow(w)}
  // ---- order and overlaps
  const SC=[[0,8.35,lift,0,.4],[8.35,15.5,one,.35,0],[15.25,26.55,motorsScene,.3,.4],[26.4,31.75,tubeScene,.45,.25],[23.8,30,cables,0,0],[31.75,38.75,boardScene,.25,.35],[38.75,51,torques,.35,.4],[51,59.3,costScene,.4,.1],[59.3,67.15,searches,.1,.3],[67.15,74.9,answer,.3,.45],[74.75,79.4,sims,.4,.4],[79.4,91.75,roll,.4,.2],[91.75,99,nose,.2,0]];
  return{gl,G,draw(t,v,w,h){if(F&&(t<58||t>67))dropCloud();view=v;W=w;Hh=h;ctx.clearRect(0,0,w,h);G.begin(v,w,h);for(const[a,b,f,i,o]of SC){if(t<a||t>b+o)continue;A=Math.min(i?ease(a,a+i,t):1,o?1-ease(b,b+o,t):t<b||b>97?1:0);if(A>.004)f(t)}A=1}}
}
