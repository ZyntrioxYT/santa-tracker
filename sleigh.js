"use strict";
// The illustrated camera follows the same live or time-machine simulation as the map.
let camState={t:Date.now(),prev:null,next:null,position:{lat:85,lon:0,city:null}};
let photoCity="", lastFrame=0, animationId=0;
const slowMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
let camMotion=!slowMotion.matches;
const santaFace=new Image();
santaFace.src="santa-cam.jpg?v=1";
santaFace.onload=()=>drawSleigh(performance.now()/1000);

const canvas=()=>document.getElementById("sleightv");
function updateSleigh(t,prev,next,position){
  camState={t,prev,next,position};
  const city=position.city;
  document.getElementById("camTime").textContent=localTime(t,city?.zone??"UTC",true);
  document.getElementById("camLoc").textContent=city?city.name+", "+city.country:"North Pole";
  document.getElementById("camStatus").textContent=position.activity==="chimney"?"IN A CHIMNEY":position.activity==="flying"?"FLYING • NEXT: "+next.name.toUpperCase():position.activity==="complete"?"MISSION COMPLETE":"PREPARING FOR TAKEOFF";
  if(!camMotion&&cameraVisible())drawSleigh(0);
}
function renderPhotos(city){
  const key=city?.name??"North Pole";
  if(key===photoCity)return;
  photoCity=key;
  const box=document.getElementById("placePhotoGallery");box.replaceChildren();
  const data=typeof PLACE_PHOTOS!=="undefined"?PLACE_PHOTOS[key]:undefined;
  const heading=document.createElement("h3");heading.textContent="📸 "+key+" in pictures";box.append(heading);
  if(!data?.images?.length){
    const a=document.createElement("a");
    a.textContent="Explore photos on Wikimedia Commons";
    a.href="https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search="+encodeURIComponent(key+" "+(city?.country??""));
    a.target="_blank";a.rel="noopener noreferrer";box.append(a);return;
  }
  const grid=document.createElement("div");grid.className="place-photo-grid";
  for(const pic of data.images){
    const figure=document.createElement("figure"), a=document.createElement("a"),img=document.createElement("img"), caption=document.createElement("figcaption");
    a.href=pic.source;a.target="_blank";a.rel="noopener noreferrer";
    img.src=pic.url;img.alt=pic.title;img.loading="lazy";img.referrerPolicy="no-referrer";img.addEventListener("error",()=>{img.hidden=true;a.textContent="View photograph on Wikimedia Commons"});
    a.append(img);
    const title=document.createElement("span");title.textContent=pic.title;
    const credit=document.createElement("small");credit.textContent=pic.credit+" · ";
    const license=document.createElement("a");license.textContent=pic.license;license.href=pic.licenseUrl||pic.source;license.target="_blank";license.rel="noopener noreferrer";
    credit.append(license);caption.append(title,credit);figure.append(a,caption);grid.append(figure);
  }
  box.append(grid);
}
function cameraVisible(){return document.getElementById("tab-cam").checked||document.getElementById("camDialog").open}
function initSleigh(){
  function syncMotion(){
    for(const id of ["camMotion","camModalMotion"])document.getElementById(id).textContent=camMotion?"⏸ Pause":"▶ Animate";
  }
  function toggleMotion(){camMotion=!camMotion;syncMotion();drawSleigh(camMotion?performance.now()/1000:0)}
  document.getElementById("camMotion").onclick=toggleMotion;
  document.getElementById("camModalMotion").onclick=toggleMotion;
  syncMotion();
  const dialog=document.getElementById("camDialog"),frame=document.getElementById("cameraFrame");
  document.getElementById("expandCam").onclick=()=>{
    document.getElementById("cameraModalHome").append(frame);
    dialog.showModal();drawSleigh(performance.now()/1000);
  };
  document.getElementById("closeCam").onclick=()=>dialog.close();
  dialog.addEventListener("close",()=>document.getElementById("cameraHome").append(frame));
  dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
  document.getElementById("tab-cam").addEventListener("change",()=>drawSleigh(0));
  function tick(ms){
    if(cameraVisible()&&ms-lastFrame>30&&camMotion){lastFrame=ms;drawSleigh(ms/1000)}
    animationId=requestAnimationFrame(tick);
  }
  drawSleigh(0);animationId=requestAnimationFrame(tick);
}
function rnd(i){const n=Math.sin(i*78.233+48.123)*43758.5453;return n-Math.floor(n)}
function fillEllipse(ctx,x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function path(ctx,points,color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()}
function drawSky(ctx,w,h,t,latitude){
  const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#051027");sky.addColorStop(.72,"#24526e");sky.addColorStop(1,"#51858a");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  const moon=ctx.createRadialGradient(w*.76,h*.20,2,w*.76,h*.20,85);moon.addColorStop(0,"#fff5c9");moon.addColorStop(.38,"#ffefb5");moon.addColorStop(.42,"#ffeaa544");moon.addColorStop(1,"#ffeaa500");ctx.fillStyle=moon;ctx.fillRect(w*.64,h*.03,250,200);
  fillEllipse(ctx,w*.76,h*.20,30,30,"#fff0cc");fillEllipse(ctx,w*.75,h*.18,5,4,"#dacba6");
  for(let i=0;i<85;i++){const x=rnd(i)*w,y=rnd(i+111)*h*.65;ctx.globalAlpha=.4+.55*rnd(i+200);fillEllipse(ctx,x,y,1+rnd(i+55)*1.2,1+rnd(i+55)*1.2,"#f1f9ff")}ctx.globalAlpha=1;
  if(Math.abs(latitude)>40){
    const aurora=ctx.createLinearGradient(0,40,0,h*.45);aurora.addColorStop(0,"#73efd100");aurora.addColorStop(.5,"#7ef9af45");aurora.addColorStop(1,"#77ffd600");
    ctx.fillStyle=aurora;ctx.beginPath();ctx.moveTo(0,70);ctx.bezierCurveTo(w*.2,130,w*.4,10,w*.6,75);ctx.bezierCurveTo(w*.8,140,w*.9,48,w,75);ctx.lineTo(w,180);ctx.bezierCurveTo(w*.4,110,w*.3,240,0,160);ctx.closePath();ctx.fill();
  }
  for(let i=0;i<6;i++){
    const x=((rnd(i+311)*w+t*(5+i*1.7)+140)%(w+280))-140,y=110+rnd(i+333)*100;
    ctx.globalAlpha=.16;fillEllipse(ctx,x,y,95,12,"#cfedff");fillEllipse(ctx,x+48,y-5,74,15,"#cfedff");ctx.globalAlpha=1;
  }
}
function drawLand(ctx,w,h,t,latitude,longitude){
  const horizon=h*.57, snowy=Math.abs(latitude)>38;
  const seed=(longitude+180)*.13;
  const back=[];for(let i=0;i<=18;i++)back.push([i*w/18,horizon-22-rnd(i+seed)*65]);back.push([w,h],[0,h]);path(ctx,back,"#18354b");
  const front=[];for(let i=0;i<=15;i++)front.push([i*w/15,horizon+12-rnd(i+17+seed)*45]);front.push([w,h],[0,h]);path(ctx,front,snowy?"#456476":"#183d43");
  ctx.fillStyle=snowy?"#b2cddb":"#31555a";ctx.fillRect(0,horizon+52,w,h-horizon-52);
  const rows=4;
  for(let z=0;z<rows;z++){
    let scale=.32+z*.24, y=horizon+30+z*37;
    for(let i=0;i<16;i++){
      const x=((i*83+z*53+t*(13+z*6))%(w+110))-60, bw=(24+rnd(i+z*17+seed)*28)*scale,bh=(24+rnd(i+z*9+43)*72)*scale;
      ctx.fillStyle=z%2===0?"#24454c":"#172f3b";ctx.fillRect(x,y-bh,bw,bh);path(ctx,[[x-3*scale,y-bh],[x+bw/2,y-bh-12*scale],[x+bw+3*scale,y-bh]],snowy?"#c1d7db":"#102e36");
      for(let j=0;j<3;j++)for(let k=0;k<2;k++)if(rnd(i*7+j*2+k+z)>0.28){ctx.fillStyle="#ffd88f";ctx.fillRect(x+4*scale+k*9*scale,y-bh+6*scale+j*10*scale,4*scale,5*scale)}
    }
  }
  for(let i=0;i<50;i++){const x=(rnd(i+812)*w+t*30)%w,y=horizon+rnd(i+677)*(h-horizon);ctx.globalAlpha=.4;fillEllipse(ctx,x,y,1.4,1.4,"#ffe4ae")}ctx.globalAlpha=1;
}
function drawReindeer(ctx,x,y,scale,t,phase,redNose=false){
  ctx.save();ctx.translate(x,y+Math.sin(t*4+phase)*3*scale);ctx.scale(scale,scale);
  const dark="#4a2a24",fur="#956445",light="#ba8a5c";
  ctx.strokeStyle=dark;ctx.lineWidth=5;ctx.lineCap="round";
  for(const sign of [-1,1]){
    ctx.beginPath();ctx.moveTo(sign*12,26);ctx.lineTo(sign*16,47+Math.sin(t*7+phase+sign)*5);ctx.lineTo(sign*9,55);ctx.stroke();
  }
  fillEllipse(ctx,0,14,22,30,fur);fillEllipse(ctx,0,27,15,18,light);fillEllipse(ctx,0,-13,13,17,dark);
  fillEllipse(ctx,0,-18,12,14,fur);fillEllipse(ctx,-11,-24,9,5,light);fillEllipse(ctx,11,-24,9,5,light);
  ctx.strokeStyle="#aa8166";ctx.lineWidth=3.4;
  for(let sign of [-1,1]){ctx.beginPath();ctx.moveTo(sign*7,-27);ctx.lineTo(sign*17,-48);ctx.lineTo(sign*22,-61);ctx.moveTo(sign*15,-45);ctx.lineTo(sign*7,-55);ctx.moveTo(sign*19,-51);ctx.lineTo(sign*30,-55);ctx.stroke()}
  fillEllipse(ctx,0,22,7,7,"#d2bd91");
  ctx.strokeStyle="#d8b25f";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,-2,17,5,0,0,Math.PI*2);ctx.stroke();
  if(redNose){ctx.shadowBlur=15;ctx.shadowColor="#ff302d";fillEllipse(ctx,0,-31,5,5,"#ff5148");ctx.shadowBlur=0}
  ctx.restore();
}
function drawIllustration(ts){
  const cn=canvas();if(!cn)return;const ctx=cn.getContext("2d"),w=cn.width,h=cn.height;
  const t=camMotion?ts:0,lat=camState.position.lat,lon=camState.position.lon;
  drawSky(ctx,w,h,t,lat);drawLand(ctx,w,h,t,lat,lon);
  // Four rows of two reindeer, with Rudolph leading in the distance.
  const pairs=[{y:160,s:.55,x:0},{y:218,s:.74,x:35},{y:280,s:.95,x:53},{y:343,s:1.12,x:73},{y:406,s:1.3,x:95}];
  ctx.lineWidth=2;ctx.strokeStyle="#f6c371a8";
  for(let i=0;i<pairs.length;i++){
    const p=pairs[i];ctx.beginPath();ctx.moveTo(w/2-55,h-35);ctx.lineTo(w/2-p.x,p.y+15);ctx.moveTo(w/2+55,h-35);ctx.lineTo(w/2+p.x,p.y+15);ctx.stroke();
    if(i===0)drawReindeer(ctx,w/2,p.y,p.s,t,i,true);else {drawReindeer(ctx,w/2-p.x,p.y,p.s,t,i*1.1);drawReindeer(ctx,w/2+p.x,p.y,p.s,t,i*1.1+1)}
  }
  // Red and gold sleigh rail and dashboard along the camera foreground.
  ctx.fillStyle="#64172a";ctx.beginPath();ctx.moveTo(0,h-64);ctx.quadraticCurveTo(w*.12,h-100,w*.28,h-58);ctx.quadraticCurveTo(w/2,h-27,w*.72,h-58);ctx.quadraticCurveTo(w*.88,h-100,w,h-64);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();
  ctx.strokeStyle="#ffd48e";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(0,h-64);ctx.quadraticCurveTo(w*.12,h-100,w*.28,h-58);ctx.quadraticCurveTo(w/2,h-27,w*.72,h-58);ctx.quadraticCurveTo(w*.88,h-100,w,h-64);ctx.stroke();
  for(let i=0;i<42;i++){const x=(rnd(i+91)*w-t*34+w*100)%w,y=(rnd(i+213)*h+t*(20+i%7*6))%h;ctx.globalAlpha=.45;fillEllipse(ctx,x,y,1.1+i%3*.6,1.1+i%3*.6,"#effaff")}ctx.globalAlpha=1;
}


// A photographic fictional Santa-facing action camera, with subtle live camera bob,
// shifting light and drifting snow. The photo itself is an AI-generated still.
function drawSleigh(ts){
  const cn=canvas();if(!cn)return;
  const ctx=cn.getContext("2d"),w=cn.width,h=cn.height;
  const t=camMotion?ts:0;
  if(!santaFace.complete||!santaFace.naturalWidth){
    ctx.fillStyle="#071a2c";ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#ffe4a1";ctx.font="bold 24px system-ui";ctx.textAlign="center";
    ctx.fillText("Connecting to Santa Cam…",w/2,h/2);ctx.textAlign="start";return;
  }
  const iw=santaFace.naturalWidth,ih=santaFace.naturalHeight;
  const scale=Math.max(w/iw,h/ih)*1.045;
  const dw=iw*scale,dh=ih*scale;
  const bobX=Math.sin(t*1.15)*3.3+Math.sin(t*2.4)*.75;
  const bobY=Math.sin(t*1.8)*2.6+Math.sin(t*.6)*1.2;
  ctx.fillStyle="#091721";ctx.fillRect(0,0,w,h);
  ctx.drawImage(santaFace,(w-dw)/2+bobX,(h-dh)/2+bobY,dw,dh);
  const pulse=.025+.014*Math.sin(t*1.17);
  ctx.fillStyle="rgba(255,188,105,"+pulse+")";ctx.fillRect(0,0,w,h);
  // Snow rides past the lens in three depth layers; no endless flashes.
  for(let i=0;i<65;i++){
    const depth=.35+rnd(i+17)*1.4;
    const rawX=rnd(i+227)*(w+120)-t*(23+depth*31);
    const x=((rawX%(w+120))+(w+120))%(w+120)-60;
    const rawY=rnd(i+887)*(h+100)+t*(11+depth*19);
    const y=((rawY%(h+100))+(h+100))%(h+100)-50;
    ctx.globalAlpha=.20+depth*.19;
    fillEllipse(ctx,x,y,depth*1.4,depth*.94,"#f8fdff");
  }
  ctx.globalAlpha=1;
  const vignette=ctx.createRadialGradient(w*.5,h*.48,w*.25,w*.5,h*.52,w*.67);
  vignette.addColorStop(0,"#00000000");
  vignette.addColorStop(1,"#00000030");
  ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
}
