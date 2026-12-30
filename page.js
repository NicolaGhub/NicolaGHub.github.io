// Shared by index.html (cozy) and black.html: the project cards, their windows, and the videos.
import {mountTrinity} from './trinity/trinity.js';
const $=id=>document.getElementById(id),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- Project cards
const mounted=new Set();
function fill(card){                    // the heavy parts of Trinity load when its card first opens
  if(card.id!=='trinity'||!card.open||mounted.has(card))return;
  mounted.add(card);mountTrinity($('story'),{parts:['launch','reel']});mountTrinity($('gallery'),{parts:['posters']});
}
const cards=[...document.querySelectorAll('.card')],root=document.documentElement;
for(const card of cards){               // a card can still unfold in place, when the browser's own search finds a word inside it
  card.addEventListener('toggle',()=>fill(card));
  card.querySelector('.shut-card')?.addEventListener('click',()=>{card.open=false;card.scrollIntoView({block:'center',behavior:'instant'});card.querySelector('summary').focus({preventScroll:true})});
}

// ---- Inside a window: this page shows one card, always open.
if(root.classList.contains('win')){
  const card=cards.find(c=>c.id===new URLSearchParams(location.search).get('window')),head=card?.querySelector('summary');
  if(card){
    card.classList.add('here');card.open=true;fill(card);
    head.tabIndex=-1;head.addEventListener('click',e=>e.preventDefault());
  }
  for(const a of document.querySelectorAll('a[href]:not(.play)')){a.target='_blank';a.rel='noopener'}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented)parent.dispatchEvent(new Event('shut-window'))});
}

// ---- Project windows. The address says which one is open (#trinity), so links to a project work and Back closes it.
// The content is a frame, which gives the Trinity animations a scrolling page of their own.
else{
  const X='<path d="M1 1l6 6M7 1L1 7"/>',win=document.createElement('dialog');
  win.className='window';win.setAttribute('aria-labelledby','window-name');
  win.innerHTML=`<header>${[['x','Close','#ff5f57',X],['min','Shrink back into the card','#febc2e','<path d="M1 4h6"/>'],['max','Fill the screen','#28c840','<path d="M4 1v6M1 4h6"/>']].map(([c,t,d,s])=>`<button type="button" class="${c}" aria-label="${t}" title="${t}"><i style="--dot:${d}"><svg viewBox="0 0 8 8" aria-hidden="true">${s}</svg></i></button>`).join('')}<h2 id="window-name"></h2></header>`;
  document.body.append(win);
  const bar=win.querySelector('header'),max=win.querySelector('.max');
  let card=null,frame=null,moving=null,x=0,y=0;
  const wide=()=>matchMedia('(min-width:761px)').matches;
  const move=(a,b)=>{x=a;y=b;win.style.setProperty('--x',x+'px');win.style.setProperty('--y',y+'px')};
  const full=on=>{win.classList.toggle('full',on);max.setAttribute('aria-label',max.title=on?'Back to a window':'Fill the screen')};
  // the window grows out of its card, and shrinks back into it
  const fly=(back,into=true)=>{
    moving?.cancel();
    const a=card.getBoundingClientRect(),b=win.getBoundingClientRect();
    const small={opacity:0,transform:into?`translate(${a.x+a.width/2-b.x-b.width/2}px,${a.y+a.height/2-b.y-b.height/2}px) scale(${a.width/b.width},${a.height/b.height})`:'scale(.96)'};
    const steps=[small,{opacity:1,transform:'none'}];
    return moving=win.animate(back?steps.reverse():steps,{duration:calm?0:into?320:160,easing:'cubic-bezier(.3,.7,.2,1)',fill:back?'forwards':'none'});
  };
  const open=c=>{
    if(card===c)return;
    if(card)clear();
    card=c;win.querySelector('h2').textContent=c.querySelector('h3').textContent;
    move(0,0);full(false);root.classList.add('locked');win.showModal();dispatchEvent(new Event('covered'));
    fly(false).finished.then(()=>{
      if(card!==c||frame)return;
      const f=frame=document.createElement('iframe');
      f.title=c.querySelector('h3').textContent;f.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
      f.onload=()=>{f.classList.add('ready');if(document.activeElement===win.querySelector('.x'))f.focus()}; // so the arrow keys scroll it
      f.src=`${location.pathname}?window=${c.id}`;win.append(f);
    },()=>{});
  };
  const clear=()=>{                     // removing the frame also stops its videos and animations
    const c=card;if(!c)return;
    card=null;frame?.remove();frame=null;
    if(win.open)win.close();
    moving?.cancel();win.classList.remove('going');root.classList.remove('locked');
    c.querySelector('summary').focus({preventScroll:true});dispatchEvent(new Event('covered'));
  };
  let into=false;
  const leave=()=>{
    if(!card||win.classList.contains('going'))return;
    win.classList.add('going');const c=card;
    fly(true,into).finished.then(()=>{if(card===c)clear()},()=>{});into=false;
  };
  // every way of closing goes through the address
  const shut=()=>{if(history.state?.win)history.back();else{history.replaceState(null,'',location.pathname+location.search);sync()}};
  const sync=()=>{const c=cards.find(c=>'#'+c.id===location.hash);if(c)open(c);else leave()};
  for(const c of cards){
    const s=c.querySelector('summary');s.setAttribute('aria-haspopup','dialog');
    s.addEventListener('click',e=>{if(c.open)return;e.preventDefault();history.pushState({win:c.id},'','#'+c.id);sync()});
  }
  win.querySelector('.x').onclick=shut;
  win.querySelector('.min').onclick=()=>{into=true;shut()};
  max.onclick=()=>full(!win.classList.contains('full'));
  win.addEventListener('cancel',e=>{e.preventDefault();shut()});
  win.addEventListener('close',()=>{if(card){clear();shut()}}); // the browser closed it by itself
  win.addEventListener('click',e=>{if(e.target===win)shut()});  // on the page around the window
  addEventListener('shut-window',shut);addEventListener('popstate',sync);
  bar.addEventListener('dblclick',e=>{if(wide()&&!e.target.closest('button'))max.click()});
  bar.addEventListener('pointerdown',e=>{
    if(e.button||!wide()||e.target.closest('button')||win.classList.contains('full'))return;
    const r=win.getBoundingClientRect(),dx=e.clientX-x,dy=e.clientY-y,left=r.x-x,top=r.y-y;
    bar.setPointerCapture(e.pointerId);
    const drag=m=>move(Math.max(120-left-r.width,Math.min(innerWidth-120-left,m.clientX-dx)),Math.max(-top,Math.min(innerHeight-44-top,m.clientY-dy)));
    bar.addEventListener('pointermove',drag);
    bar.addEventListener('lostpointercapture',()=>bar.removeEventListener('pointermove',drag),{once:true});
  });
  const c=cards.find(c=>'#'+c.id===location.hash);
  if(c){c.scrollIntoView({block:'center',behavior:'instant'});sync()}
}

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

// ---- The landing, on the first screen and at the end of Trinity, plays silently while it is on screen and no window covers it. With reduced motion it stays a picture until asked.
for(const box of document.querySelectorAll('.clip-bg')){
  const v=box.querySelector('video'),b=box.querySelector('button');let wanted=!calm,seen=false;
  const shown=()=>seen&&!document.querySelector('dialog[open]');
  const go=()=>{
    if(wanted&&shown())v.play().catch(()=>{if(v.paused&&shown()){wanted=false;go()}});else v.pause(); // refused, for example in battery saver
    box.classList.toggle('still',!wanted);b.setAttribute('aria-label',wanted?'Pause the video':'Play the video');
  };
  b.onclick=()=>{wanted=!wanted;go()};
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;go()},{threshold:.15}).observe(box);
  addEventListener('covered',go);
  go();
}
