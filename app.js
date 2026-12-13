import D from './data.js';
const main=document.getElementById('main'),live=document.getElementById('live');
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const ROOMS={
 tiger:{name:'Tiger',room:'formal living room',pin:[554,492],face:0,c:'#E9A3BE'},
 rabbit:{name:'Rabbit',room:'dining room',pin:[586.6,511],face:2,c:'#A3C6EA'},
 cat:{name:'Cat',room:'kitchen',pin:[633,477],face:4,c:'#F3E2A0'},
 dragon:{name:'Dragon',room:'family room',pin:[603.6,443],face:5,c:'#C8B6EE'},
 pig:{name:'Pig',room:'upstairs loft',pin:[577.4,323],face:7,c:'#E9A3BE'}};
const order=Object.keys(ROOMS),P=D.pieces;
const raw=f=>f.replace(/\.svg$/,'.webp');
// Inline vector faces: the SVG markup goes into the page, and zooms animate its box size, so the browser redraws the paths sharp at every frame.
const SVGS=new Map();
const vec=url=>{if(!SVGS.has(url))SVGS.set(url,fetch(url).then(r=>r.text()).then(t=>new DOMParser().parseFromString(t,'image/svg+xml').documentElement));
  return SVGS.get(url).then(d=>{const s=document.importNode(d,true);s.removeAttribute('width');s.removeAttribute('height');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');return s})};
// keyframes given as {x,y (translate px), sx, sy (scale about u,v)} on a w x h box centred at cx,cy -> left/top/width/height keyframes
const boxKF=(cx,cy,w,h,u,v,kf)=>kf.map(({x=0,y=0,s=1,sx=s,sy=s,...r})=>{const ox=cx-w/2+u*w+x,oy=cy-h/2+v*h+y;return{...r,left:ox-u*w*sx+'px',top:oy-v*h*sy+'px',width:w*sx+'px',height:h*sy+'px'}});
const preloadFaces=()=>P.forEach(x=>vec(x.face).catch(()=>{}));
addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(preloadFaces,{timeout:3000}));
const seen=new Set(JSON.parse(localStorage.getItem('wac-seen')||'[]'));
const save=()=>localStorage.setItem('wac-seen',JSON.stringify([...seen]));
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dough=(t,label,k=1.5)=>`<svg class="dough" viewBox="${t.vb.join(' ')}" width="${(t.vb[2]*k).toFixed()}" height="${(t.vb[3]*k).toFixed()}" fill="none" role="img" aria-label="${esc(label)}">${t.s}</svg>`;
const head=(start,label,k)=>{const key=Object.keys(D.heads).find(h=>h.startsWith(start));return dough(D.heads[key],label,k)};
const small=n=>{const key=Object.keys(D.heads).find(h=>h.startsWith(n+'  '));const t=D.heads[key];return dough(t,P[n-1].title,1.1)};
const cjk=s=>s.replace(/[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]+/g,m=>`<span class="cjk${[...m].length===1?' solo':''}" lang="zh">${m}</span>`);
const folio=(n)=>`<div class="folio">${/\d/.test(n)?`<b>${n}</b>`:''}<span>What the Animal Carries</span></div>`;
const sheet=(html,f)=>`<div class="sheet page"><div class="in">${html}${f||''}</div></div>`;
const washes=[['#F3E2A0','#F0B5CD','#B9D6F2','#D9CCF5'],['#F5C9DA','#F3E2A0','#D9CCF5','#F0B5CD'],['#B9D6F2','#F0B5CD','#F3E2A0','#D9CCF5'],['#F3E2A0','#D9CCF5','#F0B5CD','#B9D6F2'],['#D9CCF5','#B9D6F2','#F3E2A0','#F0B5CD']];
function wash(i){washes[i%5].forEach((c,j)=>document.documentElement.style.setProperty('--w'+(j+1),c))}

/* ---------- home ---------- */
function letters(){
  // every letter is drawn as a black line with a white line on top; group the pairs into letters
  const els=D.cover.s.match(/<[^>]+\/>/g).map(e=>e.replace('/>',e.startsWith('<path')?' pathLength="1"/>':'/>'));
  const g=[];let i=0,n=0;
  const key=e=>(e.match(/ d="([^"]+)"/)||e.match(/cx="([^"]+)"/)||[0,e])[1];
  const pts=e=>{const d=key(e);const m=d.match(/-?[\d.]+/g).map(Number);if(m.length<2)return null;const xs=[],ys=[];for(let k=0;k<m.length-1;k+=2){xs.push(m[k]);ys.push(m[k+1])}return[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
  const groups=[];
  for(const e of els){const k=key(e);let gr=groups.find(x=>x.k.includes(k));const b=pts(e);
    if(!gr&&b)gr=groups.find(x=>x.b&&b[0]<x.b[2]+1&&b[2]>x.b[0]-1&&b[1]<x.b[3]+1&&b[3]>x.b[1]-1&&Math.hypot((b[0]+b[2]-x.b[0]-x.b[2])/2,(b[1]+b[3]-x.b[1]-x.b[3])/2)<13);
    if(!gr){gr={k:[],b,e:[]};groups.push(gr)}
    gr.k.push(k);gr.e.push(e);if(b&&gr.b)gr.b=[Math.min(b[0],gr.b[0]),Math.min(b[1],gr.b[1]),Math.max(b[2],gr.b[2]),Math.max(b[3],gr.b[3])]}
  return groups.map((x,i)=>`<g class="letter" style="--i:${i}">${x.e.join('')}</g>`).join('');
}
const VB='25 101 346 346'; // a square whose middle is the exact middle of the wheel
function wheelSVG(){
  const cx=198,cy=274,L='#6F9BCF',R='#D27F9E',N=['Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat','Monkey','Rooster','Dog','Pig'],on=[2,3,4,11];
  const at=(r,a)=>[(cx+r*Math.sin(a)).toFixed(2),(cy-r*Math.cos(a)).toFixed(2)];
  const ln=(r1,r2,a,c,w,x='')=>{const p=at(r1,a),q=at(r2,a);return`<path d="M${p}L${q}" stroke="${c}" stroke-width="${w}" ${x}/>`};
  let s='';
  [[109.4,L,.35,''],[100.3,L,.4,'stroke-dasharray="3 3"'],[81,R,.5,''],[62.4,L,.5,''],[43.6,L,.6,'stroke-dasharray=".1 4" stroke-linecap="round"'],[30.4,R,.6,'']].forEach(([r,c,w,x])=>s+=`<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${c}" stroke-width="${w}" ${x}/>`);
  for(let i=0;i<60;i++)s+=ln(81,i%5?84:86,i*Math.PI/30,R,.35);
  N.forEach((n,i)=>{const a=i*Math.PI/6,h=on.includes(i),c=h?'#C22A67':'#767676',deg=i*30,flip=i>3&&i<9;
    s+=ln(h?30.4:43.6,62.4,a,h?R:L,h?.6:.4,h?'':'stroke-dasharray="2 2"')+ln(86,h?109.4:98,a,h?R:L,h?.6:.4,h?'':'stroke-dasharray="2 2"');
    const p=at(100.3,a);s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${h?1.8:1.3}" fill="${h?R:L}" stroke="#fff" stroke-width=".7"/>`;
    const q=at(71.5,a);s+=`<text x="${q[0]}" y="${q[1]}" dy="2.8" text-anchor="middle" fill="${c}">${pad(i+1)}</text>`;
    s+=`<text transform="rotate(${deg} ${cx} ${cy}) translate(${cx} ${cy-(flip?120:113)}) ${flip?'rotate(180)':''}" text-anchor="middle" fill="${c}">${n}</text>`});
  return `<svg class="wheel" viewBox="${VB}" fill="none" aria-hidden="true">${s}</svg><svg class="house" viewBox="${VB}" fill="none" aria-hidden="true"><g stroke="${R}" stroke-width=".7" stroke-linejoin="round"><path d="M188.600 282.800V272.800L198 265.200l9.400 7.600V282.800Z"/><path d="M194.900 282.800V276.600H201.100V282.800"/></g></svg>`;
}
// The spiral from the booklet: the order of the animals
function spiralSVG(){
  const S=D.spiral,go={'03 Tiger':1,'04 Rabbit':3,'05 Dragon':6,'12 Pig':8};
  const lab=([s,x,y])=>{const n=go[s],end=s==='05 Dragon',edge=s==='START'||s==='FINISH';const pos=`x="${end?x+45:x}" y="${y+9+(s==='04 Rabbit'||s==='10 Rooster'?5:0)}" ${end?'text-anchor="end"':''}`;
    const tx=`<text class="${n?'stopname':edge?'edge':'other'}" ${pos}>${n?`<tspan class="num">${s.slice(0,3)}</tspan>${s.slice(3)}`:s}</text>`;
    return n?`<a href="#/piece/${n}" aria-label="${s.slice(3)}, go to artwork ${pad(n)}"><rect x="${x-18}" y="${y-8}" width="84" height="28" fill="transparent"/>${tx}</a>`:tx};
  return `<g class="spiral" transform="translate(198 274) scale(.92) translate(-204 -428)" fill="none"><defs><mask id="drawn" maskUnits="userSpaceOnUse" x="60" y="280" width="300" height="300"><path class="drawn" d="${S.d}" pathLength="1" stroke="#fff" stroke-width="9"/></mask></defs><g mask="url(#drawn)"><path d="${S.d}" stroke="#C76D90" stroke-width="1" stroke-dasharray="3 3"/></g>
  ${S.dots.map(([x,y,r,f],i)=>`<circle class="dot" style="--j:${i===12?12:11-i}" cx="${x}" cy="${y}" r="${r*1.1}" fill="${f}" stroke="${f==='white'?'#6F9BCF':'#D27F9E'}" stroke-width=".7"/>`).join('')}<g class="labels">${S.labels.map(lab).join('')}<text class="other river" x="108" y="476"><tspan>river</tspan><tspan x="112" dy="11">crossing</tspan></text></g></g>`;
}
// order, colour the screen turns, and the plain spot on each face that it grows from
const SHOW=[[7,'#FF80AE',.5,.35],[6,'#95C51E',.33,.73],[2,'#F2E6D3',.5,.5],[4,'#FF4C7D',.36,.93],[0,'#F7B445',.27,.31]];
let introDone=false,stopIntro=null;
async function playIntro(hero){
  const o=document.createElement('div');o.className='opener';o.innerHTML=`<div class="ow">${wheelSVG()}</div><button class="btn oskip">Skip</button>`;
  document.body.append(o);document.body.classList.add('opening');hero.classList.remove('intro');hero.classList.add('wait');
  let off=false;const W=ms=>new Promise((r,j)=>setTimeout(()=>off?j(0):r(),ms));
  const finish=anim=>{off=true;o.remove();document.body.classList.remove('opening');stopIntro=null;hero.classList.remove('wait');hero.classList.toggle('intro',anim)};
  stopIntro=()=>finish(false);o.querySelector('.oskip').onclick=()=>{stopIntro();hero.querySelector('.go a').focus()};
  try{
    const faces=await Promise.all(SHOW.map(([k])=>vec(P[k].face).catch(()=>null)));if(off)return;
    const w=o.querySelector('.ow');
    const ease='cubic-bezier(.45,0,.55,1)';
    w.animate([{opacity:0},{opacity:1}],{duration:350,fill:'forwards'});
    w.querySelector('.wheel').animate([{transform:'rotate(0deg)'},{transform:'rotate(1440deg)'}],{duration:2600,easing:'cubic-bezier(.5,0,.75,.6)',fill:'forwards'});
    w.animate([{transform:'scale(1)',easing:'linear'},{transform:'scale(1)',offset:.66,easing:ease},{transform:'scale(.015)'}],{duration:2600,fill:'forwards'});
    await W(2540);w.remove();
    for(const[i,[k,col,u,v]]of SHOW.entries()){
      const p=P[k],q=p.fw/p.fh,m=Math.min(innerWidth*.62,innerHeight*.52),Wd=q>1?m:m*q,H=Wd/q;
      const b=document.createElement('div');b.className='obg';b.style.background=col;
      let im=faces[i]||Object.assign(new Image,{src:raw(p.face),alt:''});im.classList.add('oface');
      const cx=o.clientWidth/2,cy=o.clientHeight/2,dx=(.5-u)*Wd,dy=(.5-v)*H,K=kf=>boxKF(cx,cy,Wd,H,u,v,kf);
      Object.assign(im.style,K([{}])[0]);o.insertBefore(b,o.lastChild);o.insertBefore(im,o.lastChild);
      im.animate(K([{x:dx,y:dy,s:0},{sx:1.12,sy:.9,offset:.55},{sx:.95,sy:1.06,offset:.78},{}]),{duration:560,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'});
      await W(640);
      const z=im.animate(K([{},{s:.82,offset:.2},{x:dx,y:dy,s:26}]),{duration:760,easing:'cubic-bezier(.7,0,.9,.5)',fill:'forwards'});
      b.animate([{clipPath:'circle(0 at 50% 50%)',offset:0},{clipPath:'circle(0 at 50% 50%)',offset:.45},{clipPath:'circle(110% at 50% 50%)'}],{duration:800,easing:'ease-in',fill:'forwards'});
      im.animate([{opacity:1},{opacity:1,offset:.75},{opacity:0}],{duration:820,fill:'forwards'});
      await W(800);z.cancel();im.remove();o.style.background=col;b.remove();
    }
    await W(350);await Promise.race([o.animate([{opacity:1},{opacity:0}],{duration:900,easing:'ease-in-out',fill:'forwards'}).finished,W(950)]);
    finish(true);setTimeout(()=>hero.classList.remove('intro'),6600);
  }catch(e){if(e)throw e}
}
function home(){
  wash(0);
  const first=!introDone&&!calm.matches;introDone=true;
  main.innerHTML=`<div class="sheet"><div class="in"><section class="hero" aria-label="Opening">
  <h1 class="sr">What the Animal Carries</h1>
  <div class="stage"><div class="disc"><div class="fadewheel" aria-hidden="true">${wheelSVG()}</div><svg class="ring" viewBox="${VB}" fill="none" aria-hidden="true">${letters()}</svg><svg class="order" viewBox="${VB}" fill="none" role="group" aria-label="The order of the animals in the exhibition">${spiralSVG()}</svg></div></div>
  <div class="info"><p>February 6 to 20, 2027<br>Fridays and Sundays<br>6 pm to 1 am</p><p>Dominic Park’s<br>childhood home<br>Plano, Texas</p><div class="go"><a class="btn main" href="#/rooms">Start the walk</a>${calm.matches?'':'<button class="btn again">Play again</button>'}</div></div>
  </section></div></div>
  <div class="sheet solid" style="min-height:0"><div class="in" style="min-height:0"><section class="two"><div><h2>${head('About','About the exhibition',1.4)}</h2><p>${esc(D.about)}</p></div><div><h2>${head('Why','Why a home?',1.4)}</h2><p>${esc(D.why)}</p></div></section></div></div>`;
  const hero=main.querySelector('.hero');
  if(first)playIntro(hero);
  const ag=main.querySelector('.again');if(ag)ag.onclick=()=>{scrollTo(0,0);playIntro(hero)};
  return()=>{stopIntro&&stopIntro()};
}
/* ---------- rooms ---------- */
function rooms(){
  wash(2);
  const cur=P.find(p=>!seen.has(p.n)),now=cur||P[0];
  const fills={};D.house.forEach((e,i)=>{const m=e.match(/fill="#(C8B6EE|F3E2A0|E9A3BE|A3C6EA)"/);if(m)fills[i]=m[1]});
  let pinkN=0;const svg=D.house.map((e,i)=>{if(!fills[i])return e.includes('M716.368')?'':e.replace('stroke-width="0.4305"','class="drop" $&');const r=fills[i]==='C8B6EE'?'dragon':fills[i]==='F3E2A0'?'cat':fills[i]==='A3C6EA'?'rabbit':(pinkN++?'pig':'tiger');return e.replace('/>',` class="room" data-room="${r}"/>`)}).join('');
  const vb=[415,222,312,320],way='M554 500L586.600 516L610 497L633 482L603.600 448V420L577.400 330';
  const c=ROOMS[now.room].pin;
  main.innerHTML=sheet(`<div class="pad rooms"><div class="map"><svg viewBox="${vb.join(' ')}" fill="none" aria-hidden="true">${svg}<path class="drop" d="M716.370 348.500V456.800" stroke="#6F9BCF" stroke-width="0.4305"/><path class="way" d="${way}"/><circle class="you" cx="${c[0]}" cy="${c[1]+4}" r="9" stroke="#C22A67" stroke-width=".738"/></svg>
  ${order.map(r=>{const R=ROOMS[r];const tag=innerWidth<=700?'span':'button';return`<${tag} class="pin" ${tag==='span'?'aria-hidden="true"':''} data-room="${r}" aria-label="Show the ${R.name} room, ${R.room}" style="left:${(R.pin[0]-vb[0])/vb[2]*100}%;top:${(R.pin[1]+4-vb[1])/vb[3]*100}%"><img src="${raw(P[R.face].face)}" alt=""></${tag}>`}).join('')}</div>
  <div><h1>${head('Room by','Room by room',1.6)}</h1><p style="margin:24px 0">Follow the dashed line from the living room up to the loft. ${seen.size?`You have met ${seen.size} of 8.`:'There are eight artworks to meet.'}</p>
  <div class="row"><a class="btn main" href="#/piece/${now.n}">${!cur?'Walk again':seen.size?`Continue to ${pad(now.n)}`:'Start at 01'}</a>${seen.size?'<button class="btn" id="over">Start over</button>':''}</div>
  <div class="stops">${order.map(r=>`<section id="room-${r}"><h2>${ROOMS[r].name} <small>${ROOMS[r].room}</small></h2>${P.filter(p=>p.room===r).map(p=>`<a class="stop ${cur&&p.n===now.n?'now':''}" href="#/piece/${p.n}"><b>${pad(p.n)}</b><span>${esc(p.title)}<br><i>${esc(p.label[0][1])}</i></span>${seen.has(p.n)?'<span class="seen">Met</span>':cur&&p.n===now.n?'<span>Next</span>':'<span></span>'}</a>`).join('')}</section>`).join('')}</div></div></div>`,folio('R'));
  const mark=(r,go)=>{main.querySelectorAll('[data-room]').forEach(x=>x.classList.toggle('on',x.dataset.room===r));if(go){const s=document.getElementById('room-'+r);s.scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'center'});s.querySelector('a').focus({preventScroll:true})}};
  mark(now.room);
  main.querySelectorAll('.map [data-room]').forEach(x=>x.addEventListener('click',()=>mark(x.dataset.room,true)));
  const o=document.getElementById('over');if(o)o.onclick=()=>{seen.clear();save();rooms();live.textContent='Walk cleared.'};
}
/* ---------- works ---------- */
function works(){
  wash(1);
  main.innerHTML=sheet(`<div class="pad"><h1 class="sr">Artworks</h1><div class="works">${P.map(p=>`<a class="work" href="#/piece/${p.n}"><div class="crop"><img src="${p.art}" width="${p.w}" height="${p.h}" alt=""><img class="peek" src="${raw(p.face)}" alt=""></div>${small(p.n)}<p class="meta">${esc(p.label[0][1])}, ${p.label[1][1]}<br>${ROOMS[p.room].name} · ${ROOMS[p.room].room}</p></a>`).join('')}</div></div>`,folio('A'));
}
/* ---------- visit ---------- */
function visit(){
  wash(3);
  main.innerHTML=sheet(`<div class="pad"><h1>${head('Visit','Visit',2)}</h1><div class="facts">
  <div><h2>Dates</h2><p>February 6 to February 20, 2027<br>From the first day of Lunar New Year, including Seollal (설날), the Korean Lunar New Year, on February 7, to the Lantern Festival</p></div>
  <div><h2>Hours</h2><p>Fridays and Sundays, 6 pm to 1 am</p></div>
  <div><h2>Location</h2><p>Dominic Park’s childhood home<br>Plano, Texas. The address is on your invitation.</p></div>
  <div><h2>Admission</h2><p>Invitational</p></div></div>
  <h2 style="margin-top:64px">Important dates</h2><div class="dates"><ul><li style="--c:#E9A3BE"><b>Feb 6:</b> Lunar New Year</li><li style="--c:#A3C6EA"><b>Feb 7:</b> Seollal (설날)</li><li style="--c:#F3E2A0"><b>Feb 20:</b> Lantern Festival</li><li style="--c:#C8B6EE"><b>Open nights:</b> Fridays and Sundays, 6 pm to 1 am</li></ul>
  <svg viewBox="155 388 180 174" fill="none" role="img" aria-label="February 6 to 20 in a circle. 6, 7 and 20 are festival days. Open nights are 7, 12, 14 and 19.">${D.dates.art.join('')}${D.dates.nums.map(([n,x,y])=>`<text x="${x}" y="${y}" text-anchor="middle" class="${['6','7','20'].includes(n)?'fest':''}">${n}</text>`).join('')}</svg></div></div>`,folio('V'));
}
/* ---------- piece ---------- */
const PLAY='<svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true"><path d="M3 2.500L20 12 3 21.500Z" fill="#fff" stroke="#000" stroke-width="2" stroke-linejoin="round"/></svg>',PAUSE='<svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true"><path d="M3 3h5v18H3zM14 3h5v18h-5z" fill="#fff" stroke="#000" stroke-width="2" stroke-linejoin="round"/></svg>';
const clock=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function piece(n){
  const p=P[n-1];if(!p)return lost();
  wash(order.indexOf(p.room));seen.add(n);save();document.body.classList.add('hasdock');
  const parts=p.story.match(/[^.!?]+[.!?]+[”’]?\s*/g),len=p.story.length;
  const prev=P[n-2],next=P[n],R=ROOMS[p.room],what=n===2?'box':R.name.toLowerCase();
  const line=q=>`${pad(q.n)} ${ROOMS[q.room].name}`;
  const k=Math.min(1.75,(innerWidth-2*(innerWidth<900?16:24)-48)/p.dough.vb[2]);
  main.innerHTML=sheet(`<article class="pad piece"><div class="artcol"><div style="width:100%;max-width:${Math.round(Math.min(620,620*p.w/p.h+40))}px"><button class="artbtn" aria-label="Wear the ${what}’s face. Opens the camera."><span class="crop" style="display:block"><span class="pic" style="display:block"><img src="${p.art}" width="${p.w}" height="${p.h}" alt="${esc(p.title)} by ${esc(p.label[0][1])}"><span class="cutw" style="left:${p.at[0]*100}%;top:${p.at[1]*100}%;width:${p.at[2]*100}%;height:${p.at[3]*100}%;--f:url('${raw(p.face)}')"><span class="hole"></span><img src="${raw(p.face)}" alt=""></span></span></span><span class="hint">Tap the picture to wear the ${what==='box'?'tiger box':what+'’s face'}</span></button></div></div>
  <div><h1>${dough(p.dough,p.title,k)}</h1><dl>${p.label.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  <section class="player" aria-label="Listen to the story"><button class="play" aria-label="Play the story">${PLAY}</button><div class="lab"><span>Listen</span><span class="time">0:00</span></div><input type="range" min="0" max="1000" value="0" aria-label="Story position"><p class="note" hidden></p></section>
  <p class="story">${parts.map(s=>`<span>${cjk(esc(s.trim()))}</span> `).join('')}</p>
  <div class="row" style="margin-top:32px"><button class="btn main wear">Wear the ${what==='box'?'tiger box':what+'’s face'}</button></div>
  <nav class="next" aria-label="Walk">${prev?`<a href="#/piece/${prev.n}"><small>Back</small>${line(prev)}</a>`:`<a href="#/rooms"><small>Back</small>Rooms</a>`}${next?`<a href="#/piece/${next.n}"><small>${next.room===p.room?'Next in this room':'Next, walk to the '+ROOMS[next.room].room}</small>${line(next)}</a>`:`<a href="#/rooms"><small>You met all eight</small>See the rooms</a>`}</nav>
  </div></article>`,folio(pad(n)))+`<div class="dock"><button class="l">Listen</button><button class="f wear">Wear face</button><a href="${next?'#/piece/'+next.n:'#/rooms'}">${next?'Next '+pad(next.n):'Finish'}</a></div>`;
  document.title=p.title+' · What the Animal Carries';
  main.querySelectorAll('.wear,.artbtn').forEach(b=>b.onclick=()=>openCam(p));
  // sound
  const pb=main.querySelector('.play'),rg=main.querySelector('input'),tm=main.querySelector('.time'),note=main.querySelector('.note'),spans=[...main.querySelectorAll('.story > span')],dk=main.querySelector('.dock .l');
  const ends=[];parts.reduce((a,s)=>(ends.push((a+s.length)/len),a+s.length),0);
  let audio=null,t=0,dur=len/13,on=false,raf=0,lastT=0,gone=false;
  const draw=()=>{const f=Math.min(1,t/dur);rg.value=Math.round(f*1000);rg.style.setProperty('--p',f*100+'%');tm.textContent=`${clock(t)} / ${clock(dur)}`;rg.setAttribute('aria-valuetext',clock(t)+' of '+clock(dur));const k=ends.findIndex(e=>f<e);spans.forEach((s,i)=>s.classList.toggle('on',(on||t>0)&&f<1&&i===k))};
  const state=v=>{on=v;pb.innerHTML=v?PAUSE:PLAY;pb.classList.toggle('going',v);pb.setAttribute('aria-label',v?'Pause the story':'Play the story');dk.textContent=v?'Pause':'Listen';draw()};
  const tick=x=>{if(!on)return;if(audio)t=audio.currentTime;else{t+=(x-lastT)/1000;lastT=x;if(t>=dur){t=0;state(false);return}}draw();raf=requestAnimationFrame(tick)};
  const toggle=()=>{if(on){audio&&audio.pause();state(false)}else{if(audio)audio.play().catch(()=>{state(false);note.hidden=false;note.textContent='The sound could not play. Tap play to try again.'});lastT=performance.now();state(true);raf=requestAnimationFrame(tick)}};
  pb.onclick=toggle;dk.onclick=()=>{toggle();if(on)main.querySelector('.player').scrollIntoView({behavior:calm.matches?'auto':'smooth',block:'center'})};
  rg.oninput=()=>{t=rg.value/1000*dur;if(audio)audio.currentTime=t;draw()};
  (async()=>{for(const x of['mp3','m4a','wav']){try{const u=`audio/piece-${n}.${x}`;const r=await fetch(u,{method:'HEAD'});if(gone)return;if(r.ok&&/audio/.test(r.headers.get('content-type')||'')){const a=new Audio(u);a.preload='metadata';a.onloadedmetadata=()=>{dur=a.duration;draw()};a.onended=()=>{t=0;state(false)};audio=a;t=0;return}}catch{}}
  })();
  draw();
  return()=>{gone=true;on=false;cancelAnimationFrame(raf);audio&&audio.pause();document.body.classList.remove('hasdock')};
}
async function openCam(p){
  main.querySelector('.player .play.going')?.click();
  const w=main.querySelector('.cutw'),im=w.querySelector('img'),hole=w.querySelector('.hole'),from=main.querySelector('.artbtn');
  const b=im.getBoundingClientRect(),vis=b.bottom>0&&b.top<innerHeight;
  const camP=import('./camera.js');
  if(!calm.matches&&vis){
    const f=document.createElement('img');f.src=raw(p.face);f.alt='';f.className='flyer';Object.assign(f.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});document.body.append(f);
    hole.style.opacity=1;im.style.visibility='hidden';f.getBoundingClientRect();
    const s=Math.min(innerWidth*.6,innerHeight*.5),q=p.fw/p.fh,W=q>1?s:s*q,H=W/q;
    requestAnimationFrame(()=>Object.assign(f.style,{left:(innerWidth-W)/2+'px',top:(innerHeight-H)/2+'px',width:W+'px',height:H+'px'}));
    await new Promise(r=>setTimeout(r,980));const c=await camP;c.open(p,()=>{hole.style.opacity='';im.style.visibility='';from.focus()});setTimeout(()=>{f.style.transition='opacity .4s';f.style.opacity=0;setTimeout(()=>f.remove(),420)},250);
  }else (await camP).open(p,()=>from.focus());
}
function lost(){main.innerHTML=sheet('<div class="pad"><h1>This page is not in the house.</h1><p style="margin:24px 0"><a class="btn main" href="#/rooms">See the rooms</a></p></div>',folio('?'))}
/* ---------- between rooms: the date wheel turns, the lantern becomes the next animal ---------- */
const FILL=['#F7B445','#F6C3E2','#F2E6D3','#E4E8E4','#FF4C7D','#EEDADF','#95C51E','#FF80AE'],SPOT=[[.27,.31],[.62,.3],[.5,.5],[.52,.8],[.36,.93],[.5,.86],[.33,.73],[.5,.35]];
let walking=false;
async function walkTo(n){
  const p=P[n-1];if(walking||!p)return;walking=true;
  const isL=e=>/ellipse/.test(e)||/d="M263 478|d="M242\.4|d="M246 4|d="M249\.6|d="M239/.test(e);
  const ring=D.dates.art.filter(e=>!isL(e)).join(''),lan=D.dates.art.filter(isL).filter(e=>!/M263 478/.test(e)).join('');
  const vb='viewBox="148 380 196 196" fill="none"';
  const o=document.createElement('div');o.className='walk';o.setAttribute('aria-hidden','true');
  const q=p.fw/p.fh,b=Math.max(.7*Math.min(innerWidth,innerHeight),300)*.46,w=q>1?b:b*q,h=w/q,[u,v]=SPOT[n-1];
  o.innerHTML=`<div class="wash"><i></i><i></i><i></i><i></i></div><svg class="wr" ${vb}>${ring}${D.dates.nums.map(([t,x,y])=>`<text x="${x}" y="${y}" text-anchor="middle" class="${['6','7','20'].includes(t)?'fest':''}">${t}</text>`).join('')}</svg><svg class="wl" ${vb}>${lan}</svg><div class="wc" style="background:${FILL[n-1]}"></div>`;
  document.body.append(o);const $=s=>o.querySelector(s),r=$('.wr'),l=$('.wl');
  const faceP=vec(p.face).catch(()=>null),K=kf=>boxKF(o.clientWidth/2,o.clientHeight/2,w,h,u,v,kf);let hd=null;
  const W=ms=>new Promise(z=>setTimeout(z,ms)),io='cubic-bezier(.45,0,.4,1)';
  o.animate([{opacity:0},{opacity:1}],{duration:260,fill:'forwards'});
  r.animate([{transform:'scale(.15) rotate(-360deg)'},{transform:'scale(1) rotate(0deg)',offset:.5,easing:'cubic-bezier(.6,0,.9,.6)'},{transform:'scale(4.5) rotate(120deg)'}],{duration:2500,easing:'cubic-bezier(.2,.6,.2,1)',fill:'forwards'});
  l.animate([{transform:'scale(0)'},{transform:'scale(1)'}],{duration:700,easing:'cubic-bezier(.34,1.3,.64,1)',fill:'forwards'});
  await W(850);
  // wait for this piece's own vector face; only if it never arrives fall back to its original image
  hd=await Promise.race([faceP,W(4000)])||await new Promise(z=>{const i=Object.assign(new Image,{src:raw(p.face),alt:''});i.decode().then(()=>z(i),()=>z(i))});
  l.animate([{transform:'scale(1)'},{transform:'scale(1.12)',offset:.5},{transform:'scale(0)'}],{duration:360,easing:io,fill:'forwards'});
  await W(230);
  hd.classList.add('wh');Object.assign(hd.style,K([{s:0}])[0]);o.append(hd);
  hd.animate(K([{s:0},{s:1.12,offset:.6},{}]),{duration:480,easing:io,fill:'forwards'});
  await W(650);
  hd.animate(K([{},{x:(.5-u)*w,y:(.5-v)*h,s:26}]),{duration:680,easing:'cubic-bezier(.7,0,.9,.5)',fill:'forwards'});
  hd.animate([{opacity:1},{opacity:1,offset:.75},{opacity:0}],{duration:720,fill:'forwards'});
  $('.wc').animate([{clipPath:'circle(0 at 50% 50%)'},{clipPath:'circle(0 at 50% 50%)',offset:.5},{clipPath:'circle(110% at 50% 50%)'}],{duration:720,easing:'ease-in',fill:'forwards'});
  await W(740);
  location.hash='#/piece/'+n;await W(140);
  o.animate([{opacity:1},{opacity:0}],{duration:480,easing:'ease-out',fill:'forwards'});
  await W(490);o.remove();walking=false;
}
document.addEventListener('click',e=>{
  const l=e.target.closest?.('a[href^="#/piece/"]');if(!l||calm.matches||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
  e.preventDefault();walkTo(+l.getAttribute('href').split('/').pop());
});
/* ---------- router ---------- */
let leave=null,begun=false;
function go(){
  leave&&leave();leave=null;document.title='What the Animal Carries';document.querySelector('dialog.cam')?.close();
  const h=location.hash.replace(/^#\/?/,''),[a,b]=h.split('/');
  if(a==='main'){main.focus();return}
  leave=(a===''?home():a==='rooms'?rooms():a==='works'?works():a==='visit'?visit():a==='piece'?piece(+b):lost())||null;
  if(a==='rooms'||a==='works'||a==='visit')document.title={rooms:'Rooms',works:'Artworks',visit:'Visit'}[a]+' · What the Animal Carries';
  document.querySelectorAll('.top nav a').forEach(l=>{const on=l.hash==='#/'+a||(a==='piece'&&l.hash==='#/works');on?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current')});
  scrollTo(0,0);if(begun)main.focus({preventScroll:true});begun=true;
}
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView()};
addEventListener('hashchange',go);go();
