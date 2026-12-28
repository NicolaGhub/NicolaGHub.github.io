// Shared by index.html and cozy.html: the launch behind the name, and the project cards.
import {mountTrinity} from './trinity/trinity.js';
const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- First screen. The launch module follows the scroll position of its section, so scrolling
// the clipped box around it from 0 to the end plays the whole flight.
{
  const SECONDS=22,box=$('fly-in'),again=$('again');
  const [ready]=mountTrinity(box,{parts:['launch']}),sec=box.firstElementChild;
  sec.removeAttribute('id');            // the full story inside the Trinity card keeps that name
  let p=0,last=0,raf=0,seen=true;
  // the module measures from the top of the window, so the box's own position is taken out
  const place=()=>{box.scrollTop=p*(sec.offsetHeight-box.clientHeight)+box.getBoundingClientRect().top};
  const tick=n=>{raf=0;p=Math.min(1,p+Math.min(.1,(n-last)/1000)/SECONDS);last=n;place();if(p<1)run();else again.hidden=false};
  const run=()=>{if(!raf&&seen&&p<1)raf=requestAnimationFrame(tick)};
  const start=()=>{p=0;again.hidden=true;last=performance.now();run()};
  again.onclick=start;
  ready.then(view=>{if(!view)return;if(calm){p=1;place()}else start()});
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;last=performance.now();run()}).observe(box);
  addEventListener('scroll',()=>{if(seen)place()},{passive:true});addEventListener('resize',place);
}

// ---- Project cards
const mounted=new Set();
function fill(card){                    // the heavy parts of Trinity load when its card first opens
  if(card.id!=='trinity'||!card.open||mounted.has(card))return;
  mounted.add(card);mountTrinity($('story'),{parts:['launch']});mountTrinity($('gallery'),{parts:['posters']});
}
for(const card of document.querySelectorAll('.card')){
  card.addEventListener('toggle',()=>fill(card));
  card.querySelector('summary').addEventListener('click',()=>requestAnimationFrame(()=>{fill(card);card.scrollIntoView({block:card.open?'start':'nearest',behavior:calm?'instant':'smooth'})}));
  card.querySelector('.shut-card')?.addEventListener('click',()=>{card.open=false;card.scrollIntoView({block:'center',behavior:'instant'});card.querySelector('summary').focus({preventScroll:true})});
}
const fromHash=()=>{const c=location.hash.length>1&&$(location.hash.slice(1));if(c?.matches?.('.card')){c.open=true;fill(c);c.scrollIntoView({behavior:'instant'})}};
fromHash();addEventListener('hashchange',fromHash);
