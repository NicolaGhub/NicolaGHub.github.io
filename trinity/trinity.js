// Entry point of the Trinity animation. See README.md.
// mountTrinity(container, {parts:['launch','reel','posters'], assets:'assets/'})
import{mountLaunch}from'./launch-flower.js';import{mountReel}from'./reel-scroll.js';import{mountPosters}from'./posters.js';

const PARTS={
launch:{html:()=>`<section class="tr tr-launch" id="launch" aria-label="Trinity launch">
 <div class="stage">
  <canvas role="img" aria-label="The launch field seen from the sky. The rocket climbs, its trail draws a flower, then it lands under a parachute."></canvas>
  <div class="tag t-out"><b>Motors out</b>54 m</div><div class="tag t-top"><b>Highest point</b>81 m</div><div class="tag t-land"><b>Landing</b>37 s</div>
  <div class="say" data-from="0" data-to=".08"><h2>Trinity</h2><p>A 92 cm rocket that steers with three swinging motors. Scroll and it takes off.</p><div class="ctl"><button type="button" class="go-launch">Launch</button></div></div>
  <div class="say" data-from=".1" data-to=".24"><h3>This is its real path</h3><p>Position and tilt come from the flight log. The rocket is drawn 23 times larger and its sway 28 times, so you can see them.</p></div>
  <div class="say" data-from=".26" data-to=".4"><h3>Every correction leaves a mark</h3><p>Three rays fixed to the nozzles trace a ribbon as the rocket leans, rolls and comes back upright.</p></div>
  <div class="say" data-from=".42" data-to=".54"><h3>At 54 metres the motors stop</h3><p>Control stops with them. From here the rocket only coasts.</p></div>
  <div class="say" data-from=".56" data-to=".68"><h3>The tumble opens the petals</h3><p>It goes over the top at 81 metres, turning freely.</p></div>
  <div class="say" data-from=".7" data-to=".83"><h3>Down under a parachute</h3><p>It lands 37 seconds after liftoff, 25 metres from the pad.</p></div>
  <div class="say" data-from=".86" data-to="1"><h3>The flower grows from the answer</h3><p>The ground is now the cost surface of the control algorithm. The red lines are its searches, and all of them end where the stem begins.</p></div>
  <dl><div><dt>Time</dt><dd class="h-t">0.0 s</dd></div><div><dt>Height</dt><dd class="h-z">0 m</dd></div><div><dt>Speed</dt><dd class="h-v">0 km/h</dd></div></dl>
 </div>
</section>`,
mount:(el,opt)=>mountLaunch(el,opt).catch(e=>{console.error(e);el.classList.add('no3d')})},

reel:{html:()=>`<section class="tr tr-reel" id="how" aria-label="How Trinity stays upright">
 <div class="stage"><canvas class="film" aria-hidden="true"></canvas><canvas class="ink" aria-hidden="true"></canvas><div class="words"><h3>This is a real flight.</h3><p>Scroll to move through it, or pick a moment on the line below.</p><div class="ctl"><button type="button" class="go-reel">Play</button></div></div><div class="dots"></div></div>
</section>`,mount:mountReel},

posters:{html:assets=>`<section class="tr tr-posters" id="posters"><div class="band"><div class="in">
 <div class="head"><h2>Posters</h2><div class="ctl"><button type="button" class="back" aria-label="Earlier posters">←</button><button type="button" class="more" aria-label="More posters">→</button></div></div>
 <div class="rail"></div>
 <div class="pin"><div><h2>Mission patch</h2><p>Click it to change the ring.</p></div><button type="button" class="patch" data-ring="black" aria-label="Change the ring colour of the patch"><img src="${assets}photos/trinity-patch-black.webp" width="1000" height="1000" alt="Round patch: Trinity climbing over the Earth, triple-engine TVC rocket"></button></div>
</div></div><dialog aria-label="Poster"><img alt=""><div><h3></h3><p></p><div class="ctl"><button type="button" class="prev" aria-label="Previous poster">←</button><button type="button" class="next" aria-label="Next poster">→</button><button type="button" class="shut">Close</button></div></div></dialog></section>`,mount:mountPosters},
};

// parts that pages may still ask for, but that are not shown for now
const PAUSED=[];

export function mountTrinity(container,{parts=['launch','reel','posters'],assets='assets/'}={}){
  parts=parts.filter(p=>!PAUSED.includes(p));
  container.innerHTML=parts.map(p=>PARTS[p].html(assets)).join('');
  return parts.map((p,i)=>PARTS[p].mount(container.children[i],{assets}));
}
