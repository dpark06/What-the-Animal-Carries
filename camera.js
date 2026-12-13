// The camera picture never leaves this device. Faces are found in the browser, with files served from this site.
let engine=null;
function load(){
  return engine||(engine=(async()=>{
    const v=await import('./vendor/vision_bundle.mjs');
    const fs=await v.FilesetResolver.forVisionTasks(new URL('vendor/wasm',import.meta.url).href);
    const mk=d=>v.FaceLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:new URL('vendor/face_landmarker.task',import.meta.url).href,delegate:d},runningMode:'VIDEO',numFaces:3,outputFaceBlendshapes:true});
    try{return await mk('GPU')}catch{return await mk('CPU')}
  })().catch(e=>{engine=null;throw e}));
}
const img=src=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=j;i.src=src});
export async function open(p,done){
  const dlg=document.createElement('dialog');dlg.className='cam';dlg.setAttribute('aria-label','Wear the face');
  const name=p.n===2?'tiger box':p.room;
  dlg.innerHTML=`<div class="camin in"><div class="cambar"><h2>Wear the ${name}</h2><button class="btn close">Close</button></div>
  <div class="view"><canvas width="960" height="1200" role="img" aria-label="Camera picture with the ${name} face on you"></canvas></div>
  <div class="camfoot"><div class="cambtns"></div><p class="priv">Your picture stays on this device.</p></div></div>`;
  document.body.append(dlg);dlg.showModal();
  const $=s=>dlg.querySelector(s),cv=$('canvas'),x=cv.getContext('2d'),view=$('.view'),btns=$('.cambtns');
  let stream=null,raf=0,closed=false,shot=false,video=null,still=null,lm=null,faces=[],lastV=-1,seenAt=0,face,counting=false,shotUrl=null,paused=false;
  const msg=t=>{let m=$('.msg');if(!t){m&&m.remove();return}if(!m){m=document.createElement('p');m.className='msg';m.setAttribute('role','status');view.append(m)}if(m.textContent!==t)m.textContent=t};
  const stop=()=>{cancelAnimationFrame(raf);stream&&stream.getTracks().forEach(t=>t.stop());stream=null};
  const end=()=>{if(closed)return;closed=true;stop();if(shotUrl)URL.revokeObjectURL(shotUrl);dlg.close();dlg.remove();done&&done()};
  $('.close').onclick=end;dlg.addEventListener('cancel',e=>{e.preventDefault();end()});dlg.addEventListener('close',end);
  const big=(h,t,bs)=>{$('.big')?.remove();const d=document.createElement('div');d.className='big';d.setAttribute('role','alert');d.innerHTML=`<h3>${h}</h3><p>${t}</p><div class="row"></div>`;bs.forEach(([l,f,m])=>{const b=document.createElement('button');b.className='btn'+(m?' main':'');b.textContent=l;b.onclick=f;d.lastChild.append(b)});view.append(d);d.querySelector('button')?.focus()};
  const pick=()=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{if(!i.files[0])return;stop();$('.big')?.remove();const u=URL.createObjectURL(i.files[0]);try{still=await img(u)}catch{big('That file did not open','Try a photo saved as JPG or PNG.',[['Choose another photo',pick,1]]);return}faces=[];await begin()};i.click()};
  const ready=ok=>{btns.innerHTML='';const s=document.createElement('button');s.className='shut';s.setAttribute('aria-label','Take the picture');s.disabled=!ok;s.onclick=take;btns.append(s)};
  ready(false);
  try{face=await img(p.face.replace(/\.svg$/,'.webp'))}catch{big('The face did not load','Check your connection and try again.',[['Close',end,1]]);return}
  if(closed)return;
  async function camera(){
    $('.big')?.remove();still=null;faces=[];msg('Turning the camera on');
    if(!navigator.mediaDevices?.getUserMedia)return noCam();
    try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false})}catch(e){return noCam(e)}
    if(closed)return stop();
    video=document.createElement('video');video.playsInline=true;video.muted=true;video.srcObject=stream;try{await video.play()}catch{}
    stream.getVideoTracks()[0].addEventListener('ended',()=>{if(!closed&&!shot)noCam()});
    await begin();
  }
  function noCam(e){msg('');const deny=e&&e.name==='NotAllowedError';big(deny?'The camera is off':'No camera found',deny?'Allow the camera for this site in your browser settings, then try again. You can also use a photo.':'You can use a photo of yourself instead.',[['Try again',camera,1],['Use a photo',pick]])}
  async function begin(){
    shot=false;paused=false;if(!lm){msg('Getting the face ready');draw();try{lm=await load()}catch(e){console.warn(e);msg('');big('The face finder did not load','Check your connection and try again.',[['Try again',()=>{$('.big').remove();begin()},1]]);return}}
    if(closed)return;msg('Looking for your face');ready(false);cancelAnimationFrame(raf);loop();
  }
  // where the picture sits inside the frame
  const B={x:44,y:44,w:872,h:1036};
  function src(){const s=still||video;if(!s)return null;const w=still?still.naturalWidth:video.videoWidth,h=still?still.naturalHeight:video.videoHeight;if(!w)return null;const k=Math.max(B.w/w,B.h/h);return{s,w,h,k,ox:B.x+(B.w-w*k)/2,oy:B.y+(B.h-h*k)/2}}
  function find(q){
    const now=performance.now();if(!still&&video.currentTime===lastV)return;lastV=still?-1:video.currentTime;
    let r;try{r=lm.detectForVideo(q.s,now)}catch(e){return}
    const out=(r.faceLandmarks||[]).map((l,i)=>{
      const pt=j=>[l[j].x*q.w,l[j].y*q.h];const L=pt(234),Rr=pt(454),top=pt(10),chin=pt(152),eL=pt(33),eR=pt(263),nose=pt(1);
      const w=Math.hypot(Rr[0]-L[0],Rr[1]-L[1]),h=Math.hypot(chin[0]-top[0],chin[1]-top[1]);
      const size=Math.max(w,h*.76);const a=Math.atan2(eR[1]-eL[1],eR[0]-eL[0]);
      const mx=(L[0]+Rr[0])/2,yaw=Math.max(-1,Math.min(1,(nose[0]-mx)/(w*.5||1)));
      const jaw=r.faceBlendshapes?.[i]?.categories.find(c=>c.categoryName==='jawOpen')?.score||0;
      return{x:(top[0]+chin[0])/2,y:(top[1]+chin[1])/2,s:size,a,yaw,jaw}});
    out.forEach(o=>{const old=faces.find(f=>Math.hypot(f.x-o.x,f.y-o.y)<o.s*.8);if(old&&!still){const m=.5;for(const k of['x','y','s','yaw','jaw'])o[k]=old[k]+(o[k]-old[k])*m;let d=o.a-old.a;o.a=old.a+d*m}});
    if(out.length){faces=out;seenAt=now}else if(now-seenAt>350)faces=[];
  }
  function draw(){
    x.fillStyle='#fff';x.fillRect(0,0,960,1200);const q=src();
    x.save();x.beginPath();x.rect(B.x,B.y,B.w,B.h);x.clip();
    if(q){if(!still){x.translate(960,0);x.scale(-1,1)}
      x.drawImage(q.s,q.ox,q.oy,q.w*q.k,q.h*q.k);
    }else if(face){x.fillStyle='#F6EAF0';x.fillRect(B.x,B.y,B.w,B.h);const m=Math.min(520/p.fw,620/p.fh),W=p.fw*m,H=p.fh*m;x.globalAlpha=.9;x.translate(480,540);x.rotate(p.fit.r*Math.PI/180);x.drawImage(face,-W/2,-H/2,W,H)}
    x.restore();frame();
    // the face is drawn last so ears and horns can come out of the frame
    if(q){x.save();if(!still){x.translate(960,0);x.scale(-1,1)}
      for(const f of [...faces].sort((a,b)=>a.s-b.s)){x.save();x.translate(q.ox+f.x*q.k,q.oy+f.y*q.k);x.rotate(f.a);
        if(!still)x.scale(-1,1); // keep the artwork facing the way it was drawn
        x.rotate(0);const W=f.s*q.k*p.fit.m,H=W*p.fh/p.fw;x.scale(1-Math.abs(f.yaw)*.22,1+f.jaw*.22);x.transform(1,0,f.yaw*.06,1,0,0);x.rotate(p.fit.r*Math.PI/180);
        x.drawImage(face,-W*p.fit.a[0],-H*p.fit.a[1],W,H);x.restore()}
      x.restore()}
  }
  function frame(){
    x.strokeStyle='#6F9BCF';x.lineWidth=2;x.strokeRect(22,22,916,1156);x.lineWidth=1;x.strokeRect(34,34,892,1132);x.strokeRect(B.x,B.y,B.w,B.h);
    for(let i=1;i<6;i++){x.beginPath();x.moveTo(34+i*149,22);x.lineTo(34+i*149,34);x.stroke()}for(let i=1;i<8;i++){x.beginPath();x.moveTo(22,34+i*142);x.lineTo(34,34+i*142);x.stroke()}
    x.fillStyle='rgba(255,255,255,.8)';x.lineWidth=2;const by=1092,bh=74;x.strokeRect(474,by,452,bh);x.beginPath();x.moveTo(562,by);x.lineTo(562,by+bh);x.stroke();
    x.textBaseline='middle';x.font='400 28px MaruBuri, serif';x.fillStyle='#F25B94';x.textAlign='center';x.fillText(String(p.n).padStart(2,'0'),518,by+38);x.fillStyle='#646464';x.textAlign='left';x.fillText('What the Animal Carries',584,by+38);
    x.font='400 24px MaruBuri, serif';x.fillText(p.label[0][1].split(',')[0]+', '+p.label[1][1],52,by+38);
  }
  let had=null;
  function loop(){if(closed||shot)return;const q=src();if(q&&lm)find(q);draw();const ok=faces.length>0;if(ok!==had&&!counting){had=ok;msg(ok?'':still?'No face found in this photo. Try one where you look at the camera.':'Looking for your face');const s=$('.shut');if(s)s.disabled=!ok;}
    if(!ok&&still&&performance.now()-seenAt>800&&performance.now()-t0>800&&!btns.querySelector('.again')){const b=document.createElement('button');b.className='btn again';b.textContent='Choose another photo';b.onclick=pick;btns.append(b)}
    raf=requestAnimationFrame(loop)}
  const t0=performance.now();
  async function take(){
    if(counting)return;counting=true;$('.shut').disabled=true;
    if(!still)for(const n of[3,2,1]){const c=document.createElement('div');c.className='count';c.setAttribute('role','status');c.textContent=n;view.append(c);await new Promise(r=>setTimeout(r,800));c.remove();if(closed)return}
    draw();shot=true;counting=false;cancelAnimationFrame(raf);msg('');const fl=document.createElement('div');fl.className='flash';view.append(fl);setTimeout(()=>fl.remove(),600);
    const blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(closed||!blob)return;
    const file=new File([blob],`what-the-animal-carries-${String(p.n).padStart(2,'0')}.png`,{type:'image/png'});
    if(shotUrl)URL.revokeObjectURL(shotUrl);shotUrl=URL.createObjectURL(blob);
    btns.innerHTML='';const add=(l,f,m)=>{const b=document.createElement('button');b.className='btn'+(m?' main':'');b.textContent=l;b.onclick=f;btns.append(b);return b};
    const s=add('Save picture',()=>{const a=document.createElement('a');a.href=shotUrl;a.download=file.name;a.click();msg('Picture saved');setTimeout(()=>msg(''),2200)},1);
    if(navigator.canShare?.({files:[file]}))add('Share',()=>navigator.share({files:[file]}).catch(()=>{}));
    add('Take another',()=>{msg('');had=null;if(still)camera();else{shot=false;ready(false);loop()}});s.focus();
  }
  // used only when testing without a camera
  if(window.__wacStill){still=await img(window.__wacStill);return begin()}
  camera();
}
