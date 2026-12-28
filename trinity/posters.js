// Poster rail with a full-size view, and the patch that changes ring colour on click.
export function mountPosters(root,{assets='assets/'}={}){
const L=[['flower','Flower','The flight as a flower, over the cost surface of the control algorithm. Six small views of its descents run along the bottom.'],['snowdrop','Snowdrop','The same flight in green and white.'],['poppy','Poppy','Longer rays open wider petals.'],['blue','Tumble','The petals coloured by the way the rocket tumbles.'],['petals','Petals','The top of the flight, seen up close.'],['flame','6000 launches','Simulated launches, each one starting tilted, pulled upright by the control.'],['chase','Chase','Three motor torques reach for a target that keeps moving.'],['exploded','Exploded view','Every part of Trinity, drawn from its CAD model.']];
const q=s=>root.querySelector(s),rail=q('.rail'),dlg=q('dialog'),big=q('dialog img');let at=0;
const show=i=>{at=(i+L.length)%L.length;const[k,n,d]=L[at];big.src=`${assets}photos/trinity-poster-${k}.webp`;big.alt=n+' poster';q('dialog h3').textContent=n;q('dialog p').textContent=d};
L.forEach(([k,n],i)=>{const b=document.createElement('button'),m=new Image();b.type='button';m.src=`${assets}photos/trinity-poster-${k}-s.webp`;m.alt='';m.loading='lazy';m.width=640;m.height=905;b.append(m,n);b.onclick=()=>{show(i);dlg.showModal()};rail.append(b)});
q('.prev').onclick=()=>show(at-1);q('.next').onclick=()=>show(at+1);q('.shut').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});dlg.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')show(at-1);if(e.key==='ArrowRight')show(at+1)});
const step=d=>rail.scrollBy({left:d*rail.firstChild.offsetWidth*1.6,behavior:'smooth'});q('.back').onclick=()=>step(-1);q('.more').onclick=()=>step(1);
const patch=q('.patch');patch.onclick=()=>{const r=patch.dataset.ring==='black'?'red':'black';patch.dataset.ring=r;patch.querySelector('img').src=`${assets}photos/trinity-patch-${r}.webp`};
}
