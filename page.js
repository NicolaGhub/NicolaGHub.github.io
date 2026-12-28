// Shared by index.html (cozy) and black.html: the launch behind the name, and the project cards.
import {mountTrinity} from './trinity/trinity.js';
const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cozy=document.documentElement.dataset.look==='cozy'; // the film is only in the cozy look

// ---- First screen. The launch module follows the scroll position of its section, so scrolling
// the clipped box around it from 0 to the end plays the whole flight.
{
  const SECONDS=22,box=$('fly-in'),again=$('again');
  const [ready]=mountTrinity(box,{parts:['launch']}),sec=box.firstElementChild;
  sec.removeAttribute('id');            // the full story inside the Trinity card keeps that name
  let p=0,last=0,raf=0,seen=true;
  // the module measures from the top of the window, so the box's own position is taken out
  // the hand-drawn height bar of index.html follows the height the module shows, and stays at the highest point
  const gauge=$('gauge'),fill=$('gauge-fill'),height=box.querySelector('.h-z'),time=box.querySelector('.h-t');let top=0;
  if(gauge)new MutationObserver(()=>{const m=top=Math.max(top,parseFloat(height.textContent)||0,parseFloat(time.textContent)>30?81:0);fill.setAttribute('y',300-m*3);fill.setAttribute('height',m*3);gauge.classList.toggle('top',m>=80)}).observe(box.querySelector('dl'),{childList:true,characterData:true,subtree:true});
  const place=()=>{box.scrollTop=p*(sec.offsetHeight-box.clientHeight)+box.getBoundingClientRect().top};
  const tick=n=>{raf=0;p=Math.min(1,p+Math.min(.1,(n-last)/1000)/SECONDS);last=n;place();if(p<1)run();else again.hidden=false};
  const run=()=>{if(!raf&&seen&&p<1)raf=requestAnimationFrame(tick)};
  const start=()=>{p=top=0;again.hidden=true;last=performance.now();run()};
  again.onclick=start;
  ready.then(view=>{if(!view)return;if(calm){p=1;place()}else start()});
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;last=performance.now();run()}).observe(box);
  addEventListener('scroll',()=>{if(seen)place()},{passive:true});addEventListener('resize',place);
}

// ---- Project cards
const mounted=new Set();
function fill(card){                    // the heavy parts of Trinity load when its card first opens
  if(card.id!=='trinity'||!card.open||mounted.has(card))return;
  mounted.add(card);mountTrinity($('story'),{parts:cozy?['launch','reel']:['launch']});mountTrinity($('gallery'),{parts:['posters']});
}
for(const card of document.querySelectorAll('.card')){
  card.addEventListener('toggle',()=>fill(card));
  card.querySelector('summary').addEventListener('click',()=>requestAnimationFrame(()=>{fill(card);card.scrollIntoView({block:card.open?'start':'nearest',behavior:calm?'instant':'smooth'})}));
  card.querySelector('.shut-card')?.addEventListener('click',()=>{card.open=false;card.scrollIntoView({block:'center',behavior:'instant'});card.querySelector('summary').focus({preventScroll:true})});
}
const fromHash=()=>{const c=location.hash.length>1&&$(location.hash.slice(1));if(c?.matches?.('.card')){c.open=true;fill(c);c.scrollIntoView({behavior:'instant'})}};
fromHash();addEventListener('hashchange',fromHash);

// ---- Video clips: the picture first, the YouTube player only after a click. When the clip ends
// the picture comes back, so YouTube's suggested videos never show.
for(const link of document.querySelectorAll('.play'))link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();
  const {video,start,end}=link.dataset,host='https://www.youtube-nocookie.com',f=document.createElement('iframe');
  f.src=`${host}/embed/${video}?`+new URLSearchParams({start,end,autoplay:1,rel:0,playsinline:1,enablejsapi:1,origin:location.origin});
  f.title=link.getAttribute('aria-label');f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  let timer;
  const close=()=>{removeEventListener('message',hear);clearInterval(timer);const back=document.activeElement===f;f.replaceWith(link);if(back)link.focus({preventScroll:true})};
  const hear=m=>{
    if(m.source!==f.contentWindow||m.origin!==host)return;
    let d;try{d=JSON.parse(m.data)}catch{return}
    clearInterval(timer);
    const i=d.info,state=d.event==='onStateChange'?i:i?.playerState,at=i?.currentTime;
    if(state===0||at>=+end-.15&&at<+end+2)close();
  };
  addEventListener('message',hear);
  f.onload=()=>{timer=setInterval(()=>f.contentWindow?.postMessage(JSON.stringify({event:'listening',id:1}),host),250)}; // asks the player to report its state
  link.replaceWith(f);f.focus();
});

// ---- The landing plays silently in the background while it is on screen. With reduced motion it stays a picture until asked.
for(const box of document.querySelectorAll('.landing')){
  const v=box.querySelector('video'),b=box.querySelector('button');let wanted=!calm,seen=false;
  const go=()=>{
    if(wanted&&seen)v.play().catch(()=>{if(v.paused&&seen){wanted=false;go()}});else v.pause(); // refused, for example in battery saver
    box.classList.toggle('still',!wanted);b.setAttribute('aria-label',wanted?'Pause the video':'Play the video');
  };
  b.onclick=()=>{wanted=!wanted;go()};
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;go()},{threshold:.15}).observe(box);
  go();
}
