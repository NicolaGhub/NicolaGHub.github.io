{
// Launch over the map. PLACEHOLDER map and flight path: neither is real data.
// To use the real ones, replace the <img id="map"> file and set the values below.
const LAUNCH={
  site:[.5,.5],            // launch point on the map image, 0 to 1 from its top left corner
  end:9,                   // seconds the animation lasts
  apogee:.42,              // moment of the highest point, 0 to 1
  // [moment, east, south, height]: east and south in map widths, height 0 to 1
  track:null
};
const $=id=>document.getElementById(id),cozy=document.documentElement.dataset.look==='cozy';
const sec=$('launch'),view=$('view'),map=$('map'),cv=$('sky'),c=cv.getContext('2d'),fade=$('fade');
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const A=cozy?54:61,sa=Math.sin(A*Math.PI/180),ca=Math.cos(A*Math.PI/180);
let w=0,h=0,W=0,P=0,U=0,cy=0,start=0,raf=0,seen=false,played=false,last=-1,zoom=1;
const mix=(a,b,u)=>a+(b-a)*u;
function at(t){
  if(LAUNCH.track){const k=LAUNCH.track;let i=1;while(i<k.length-1&&k[i][0]<t)i++;
    const a=k[i-1],b=k[i],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return [1,2,3].map(j=>mix(a[j],b[j],u))}
  const p=LAUNCH.apogee;
  if(t<p){const u=t/p;return [.05*u*u,-.02*u*u,1-(1-u)**2]}
  const u=(t-p)/(1-p);return [.05+.17*u+.012*Math.sin(u*9),-.02+.1*u,(1-u)*(1-.12*Math.sin(u*Math.PI))];
}
// Same perspective as the CSS transform on the map image
function pt([e,s,z]){
  const X=(LAUNCH.site[0]-.5+e)*W,Y=((LAUNCH.site[1]-.5)*.75+s)*W,Z=z*U/sa;
  const y=Y*ca-Z*sa,d=Y*sa+Z*ca,k=P/(P-d);
  return [w/2+X*k*zoom,cy+y*k*zoom,k*zoom];
}
function size(){
  w=view.clientWidth;h=view.clientHeight;const r=Math.min(2,devicePixelRatio||1);
  cv.width=w*r;cv.height=h*r;c.setTransform(r,0,0,r,0,0);
  const slim=w<=760;W=cozy?(slim?w*1.35:Math.min(w*.9,h*1.35)):slim?w*1.6:Math.max(w*1.25,h*1.5);P=W*1.5;cy=h*(slim?.6:cozy?.68:.7);U=h*(slim?(cozy?.34:.42):cozy?.45:.52);
  map.style.width=W+'px';map.style.left=(w-W)/2+'px';map.style.top=cy-W*.375+'px';scroll();paint(last<0?0:last);
}
function rocket(x,y,a,s,on,chute,t){
  c.save();c.translate(x,y);
  if(chute){
    const o=Math.min(1,chute*9);c.rotate(Math.sin(t*40)*.09);
    c.strokeStyle=cozy?'#5b4334':'#bbb';c.lineWidth=1;c.beginPath();for(const q of [-15,-5,5,15]){c.moveTo(0,-6);c.lineTo(q*s*o,-42*s)}c.stroke();
    if(cozy){c.fillStyle='rgba(60,35,20,.3)';dome(3,3,o,s)}
    c.fillStyle=cozy?'#fbf0dc':'#fff';dome(0,0,o,s);
    c.fillStyle=cozy?'#c9603f':'#8b8b8f';c.beginPath();c.moveTo(-6*s*o,-42*s);c.quadraticCurveTo(-6*s*o,-58*s,0,-60*s);c.quadraticCurveTo(6*s*o,-58*s,6*s*o,-42*s);c.fill();
  }else c.rotate(a);
  c.scale(s,s);
  if(on){const f=cozy?18+(Math.floor(t*108)%3)*5:24+Math.random()*9;
    if(!cozy){const g=c.createRadialGradient(0,20,0,0,20,46);g.addColorStop(0,'rgba(255,150,70,.6)');g.addColorStop(1,'rgba(255,90,20,0)');c.fillStyle=g;c.fillRect(-46,-26,92,92)}
    c.fillStyle=cozy?'#e2a03f':'#ffd9a0';c.beginPath();c.moveTo(-3.500,14);c.quadraticCurveTo(-6,14+f*.5,0,14+f);c.quadraticCurveTo(6,14+f*.5,3.500,14);c.fill()}
  if(cozy){c.fillStyle='rgba(60,35,20,.35)';c.beginPath();c.ellipse(2.5,2.500,4,17,0,0,7);c.fill()}
  c.fillStyle=cozy?'#c9603f':'#9a9a9e';c.beginPath();c.moveTo(-3,6);c.lineTo(-9,17);c.lineTo(9,17);c.lineTo(3,6);c.fill();
  c.fillStyle=cozy?'#fbf0dc':'#fff';c.beginPath();c.moveTo(0,-20);c.quadraticCurveTo(5,-10,4,14);c.lineTo(-4,14);c.quadraticCurveTo(-5,-10,0,-20);c.fill();
  c.restore();
}
function dome(x,y,o,s){c.beginPath();c.moveTo(-17*s*o+x,-42*s+y);c.bezierCurveTo(-17*s*o+x,-66*s+y,17*s*o+x,-66*s+y,17*s*o+x,-42*s+y);c.fill()}
function mark(p,name,below){
  const [x,y,k]=pt([p[0],p[1],0]);
  c.strokeStyle=cozy?'#2b1e17':'#fff';c.lineWidth=cozy?3:1.5;c.beginPath();c.ellipse(x,y,13*k,13*k*ca,0,0,7);c.stroke();
  c.fillStyle=cozy?'#2b1e17':'#fff';c.font=cozy?'600 17px Newsreader,Georgia,serif':'500 15px Archivo,Arial,sans-serif';c.textAlign='center';c.fillText(name,x,y+(below?34:-22));
}
function paint(t){
  last=t;c.clearRect(0,0,w,h);const N=90,m=Math.max(1,Math.ceil(t*N));
  if(t<=0){mark([0,0],'Launch',true);const p=pt([0,0,0]);rocket(p[0],p[1]-14,0,.9,false,0,0);return}
  // ground track
  c.setLineDash([3,7]);c.strokeStyle=cozy?'rgba(43,30,23,.6)':'rgba(255,255,255,.45)';c.lineWidth=2;c.beginPath();
  for(let i=0;i<=m;i++){const q=at(t*i/m),p=pt([q[0],q[1],0]);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.stroke();c.setLineDash([]);
  // trail in the air
  const burn=LAUNCH.apogee*.62;
  if(cozy){for(let i=0;i<=34;i++){const u=burn*i/34;if(u>t)break;const p=pt(at(u)),r=(5+7*(1-i/34))*(1+.18*Math.sin(i*2.4));
      c.fillStyle='rgba(70,45,30,.22)';c.beginPath();c.arc(p[0]+3+Math.sin(i*5)*4,p[1]+17,r,0,7);c.fill();
      c.fillStyle=i%3?'#fbf3e3':'#eadcc4';c.beginPath();c.arc(p[0]+Math.sin(i*5)*4,p[1]+13,r,0,7);c.fill()}
    c.strokeStyle='#fbf3e3';c.setLineDash([9,8]);c.lineWidth=2.500}
  else{for(const [lw,col] of [[16,'rgba(255,255,255,.05)'],[7,'rgba(255,235,220,.14)']]){c.strokeStyle=col;c.lineWidth=lw;c.lineCap='round';c.beginPath();for(let i=0;i<=40;i++){const u=Math.min(t,burn)*i/40,p=pt(at(u));i?c.lineTo(p[0],p[1]+10):c.moveTo(p[0],p[1])}c.stroke()}
    c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.500}
  c.beginPath();for(let i=cozy?Math.min(m,Math.round(burn*m/t)):0;i<=m;i++){const p=pt(at(t*i/m));c.lineTo(p[0],p[1])}c.stroke();c.setLineDash([]);
  mark([0,0],'Launch',true);
  const q=at(t),p=pt(q),b=pt(at(Math.min(1,t+.004))),g=pt([q[0],q[1],0]);
  c.fillStyle='rgba(0,0,0,.4)';c.beginPath();c.ellipse(g[0],g[1],9,9*ca,0,0,7);c.fill();
  if(t>=1){mark(at(1),'Landing',true)}
  rocket(p[0],p[1]-14,t<LAUNCH.apogee?Math.atan2(b[0]-p[0],p[1]-b[1])*.9:0,1.15,t<burn,Math.max(0,t-LAUNCH.apogee),t);
}
function tick(now){
  raf=0;let t=Math.min(1,(now-start)/1000/LAUNCH.end);
  if(cozy)t=Math.floor(t*LAUNCH.end*12)/(LAUNCH.end*12);   // twelve frames a second, like stop motion
  if(t!==last)paint(t);
  if(t<1){if(seen)raf=requestAnimationFrame(tick);else played=false}
}
function launch(){played=true;start=performance.now();if(still)paint(1);else if(!raf)raf=requestAnimationFrame(tick)}
function scroll(){
  const r=sec.getBoundingClientRect(),u=Math.max(0,Math.min(1,-r.top/Math.max(1,r.height-h)));
  fade.style.opacity=Math.max(0,Math.min(1,(u-.3)/.65)).toFixed(3);
  $('cap').style.opacity=Math.max(0,1-u*3).toFixed(3);
  zoom=still?1:1+.16*u;
  map.style.transform=`scale(${zoom}) perspective(${P}px) rotateX(${A}deg)`;
  if(last>=0&&!raf)paint(last);
}
$('again').onclick=launch;
addEventListener('scroll',scroll,{passive:true});
new ResizeObserver(size).observe(view);
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(e.intersectionRatio>.45&&!played)launch()},{threshold:[0,.46]}).observe(view);
document.fonts&&document.fonts.ready.then(()=>paint(Math.max(0,last)));
}
