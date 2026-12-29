// The reel, drawn live and moved by scrolling. film.js draws it; here are the captions, the layout and the controls.
// Usage: mountReel(section, {assets:'assets/'})
import{makeFilm}from'./film.js';
export function mountReel(root,{assets='assets/'}={}){
const S=[[0,'This is a real flight.','Three motors keep it upright.'],[4.9,'It leans.','To come back, it needs a torque.'],[8.7,'One servo','tilts the outer ring.'],[11.8,'The second rides on it','and tilts the inner ring.'],[15.9,'Three motors,','six angles to choose.'],[20.5,'When a motor lights,','it pushes on a force sensor.'],[25.1,'Two wires per sensor','carry it to the computer.'],[31.4,'The IMU adds','rotation and acceleration.'],[34.9,'1800 times a second','it solves for six angles.'],[38.8,'Each motor gives one torque.','Together they chase the target.'],[43.8,'Now stop time.','Six angles, three equations.'],[47.4,'Infinitely many ways','to make the same torque.'],[51.1,'Every choice gets a cost,','and it rolls to the lowest.'],[55.3,'The rocket keeps moving,','so the minimum moves too.'],[59.4,'6000 random starts.',''],[62.8,'All end at the same point.',''],[66.2,'The answer goes back out,','one signal per servo.'],[72.2,'Six servos,','six angles.'],[75,'6000 simulated launches,','each one starting tilted.'],[79.6,'In flight, it rolls','90 degrees on command.'],[83.8,'Motors out at 54 metres.','No more control.'],[87.6,'It tumbles up to 81 metres,','then falls.'],[91,'Two falling readings','in a row.'],[93.8,'The nose opens,','deploying the parachute.']],END=97.2;
const q=s=>root.querySelector(s),cv=q('.film'),ink=q('.ink'),words=q('.words'),h=q('h3'),bar=q('.dots'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));let film=null,asked=false,cur=-1,seen=false,raf=0,pos=0,vel=0,clock=0,playT=0,last=-1,auto=0,view=[0,0,1],ratio=1,slow=0,before=0;
S.forEach(([t,a,b],i)=>{const d=document.createElement('button');d.type='button';d.style.flexGrow=(S[i+1]?.[0]??END)-t;d.setAttribute('aria-label',`${a} ${b}`);d.onclick=()=>{stop();go(t+.6)};bar.append(d)});
const len=()=>root.offsetHeight-innerHeight,top=()=>scrollY+root.getBoundingClientRect().top,go=(t,b=calm?'instant':'smooth')=>scrollTo({top:top()+len()*t/END,behavior:b});
// The scenes are composed in a 720 x 972 frame. The canvas fills the whole screen and the frame goes where the text is not:
// on the right when there is room beside it, below the text otherwise. Nothing is cut at the frame's edge.
function fit(){const w=cv.clientWidth,H=cv.clientHeight;if(!w||!H)return;const d=Math.min(devicePixelRatio||1,2,Math.sqrt(3.6e6/(w*H)))*ratio;
  for(const c of[cv,ink]){c.width=Math.round(w*d);c.height=Math.round(H*d)}
  const side=!matchMedia('(max-width:800px) and (max-aspect-ratio:1/1),(max-width:520px)').matches,t=side?14:words.offsetTop+words.offsetHeight+4,b=H-(side?48:46),left=side?words.offsetLeft+words.offsetWidth:0;
  const s=Math.min((b-t)/972,(w-left)/(side?w>800?620:560:560)),x=side?Math.min(left+(w-left)/2,w-330*s):w/2;
  view=[(x-360*s)*d,(t+(b-t)/2-486*s)*d,s*d];last=-1;if(film&&!raf)paint()}
function paint(){if(!film||last===pos)return;last=pos;film.draw(pos,view,cv.width,cv.height)}
async function load(){if(asked)return;asked=true;try{film=await makeFilm(cv,ink,assets+'other/trinity-3d/');fit();paint();root.classList.add('ready')}catch(e){console.error(e);root.classList.add('no3d');h.replaceChildren('How it stays upright');q('.words').append(...S.map(([,a,b])=>Object.assign(document.createElement('p'),{textContent:`${a} ${b}`})))}}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();film=null});cv.addEventListener('webglcontextrestored',()=>{asked=false;load()});
function tick(now){raf=0;const g=clamp(-root.getBoundingClientRect().top/Math.max(1,len()))*END;
  // the film glides after the scroll like a mass on a damped spring: a notch of the wheel never jolts it, at any refresh rate
  const want=auto?playT:g,dt=clamp((now-clock)/1000,0,.05),far=Math.abs(want-pos)>12?16:7,x=pos-want,e=Math.exp(-far*dt),k=vel+far*x;clock=now;pos=want+(x+k*dt)*e;vel=(vel-far*k*dt)*e;if(calm||(Math.abs(want-pos)<.003&&Math.abs(vel)<.02)){pos=want;vel=0}
  // lower the resolution if the device can't keep up while the picture moves
  if(film&&last>=0&&last!==pos&&before){slow=now-before>34?slow+1:Math.max(0,slow-.5);if(slow>24&&ratio>.64){ratio*=.8;slow=0;fit()}}else if(last===pos&&ratio<1){ratio=1;slow=0;fit()}before=last===pos?0:now;paint();
  let i=S.length-1;while(i&&S[i][0]>pos)i--;if(i!==cur&&!root.classList.contains('no3d')){cur=i;h.replaceChildren(S[i][1],document.createElement('br'),S[i][2]);[...bar.children].forEach((d,j)=>{d.classList.toggle('on',j<=i);j===i?d.setAttribute('aria-current','step'):d.removeAttribute('aria-current')})}
  if(seen)raf=requestAnimationFrame(tick)}
new ResizeObserver(fit).observe(cv);document.fonts?.ready.then(fit);
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen){load();if(!raf)raf=requestAnimationFrame(tick)}},{rootMargin:'60%'}).observe(root);
const btn=q('.go-reel'),stop=()=>{if(auto){cancelAnimationFrame(auto);auto=0;btn.textContent='Play'}};for(const e of['wheel','touchstart','keydown'])addEventListener(e,stop,{passive:true});
btn.onclick=()=>{if(auto)return stop();btn.textContent='Pause';playT=pos;const a=clamp(-root.getBoundingClientRect().top/len())*END,t0=performance.now(),s=a>END-1?0:a;const run=n=>{const t=playT=s+(n-t0)/1000;go(Math.min(t,END),'instant');if(t<END)auto=requestAnimationFrame(run);else stop()};auto=requestAnimationFrame(run)};
}
