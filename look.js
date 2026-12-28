// Shared by index.html (cozy) and black.html: switches between the two looks and hides the scroll hint.
// Loaded after the Trinity module, so every section is already in the page.
const KEY='look-place';
const link=document.querySelector('.look');
const sections=()=>[...document.querySelectorAll('main section[id],.card[open],footer')];

// Remember the section and how far into it the visitor is: the two looks have different heights.
function leave(){
  const s=sections().filter(e=>e.getBoundingClientRect().top<=1).pop();
  if(!s)return;
  const r=s.getBoundingClientRect();
  try{sessionStorage.setItem(KEY,JSON.stringify([s.id,-r.top/r.height,[...document.querySelectorAll('.card[open]')].map(c=>c.id)]))}catch{}
}
function arrive(){
  let place;
  try{place=JSON.parse(sessionStorage.getItem(KEY));sessionStorage.removeItem(KEY)}catch{}
  if(!place)return;
  for(const id of place[2]||[]){const c=document.getElementById(id);if(c){c.open=true;c.dispatchEvent(new Event('toggle'))}} // fills the card now
  let s=place[0]?document.getElementById(place[0]):document.querySelector('footer');
  if(!s&&place[0]==='how'){s=document.getElementById('posters');place[1]=0} // the film is only in the cozy look: go to what follows it
  if(!s)return;
  const go=()=>{const r=s.getBoundingClientRect();scrollTo({top:scrollY+r.top+place[1]*r.height,behavior:'instant'})};
  go();
  // Fonts change the height of the text above, so settle once more unless the visitor has moved.
  const at=scrollY;
  document.fonts.ready.then(()=>{if(Math.abs(scrollY-at)<2)go()});
}
arrive();

link.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();
  if(link.classList.contains('slide'))return;
  link.classList.add('slide');            // the knob slides across, then the other page opens
  setTimeout(()=>{leave();location.href=link.href},matchMedia('(prefers-reduced-motion:reduce)').matches?0:270);
});
addEventListener('pageshow',()=>link.classList.remove('slide')); // when coming back with the browser's Back button
addEventListener('keydown',e=>{
  if(e.key?.toLowerCase()!=='c'||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open]'))return;
  link.click();
});

const seen=()=>document.documentElement.classList.toggle('scrolled',scrollY>20);
addEventListener('scroll',seen,{passive:true});seen();
