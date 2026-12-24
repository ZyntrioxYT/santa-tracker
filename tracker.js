"use strict";
const $ = id => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg", MIN = 60000;
const year = new Date().getUTCFullYear();
const deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/London";
let selected = null, demo = null, focus = false;
const KCAL_PER_PIE=230;
const REINDEER=["Rudolph","Dasher","Dancer","Prancer","Vixen","Comet","Cupid","Donner","Blitzen"];
const compact = new Intl.NumberFormat("en-US",{notation:"compact",maximumFractionDigits:1});
const formatters = new Map();
function formatter(zone,withDate=false) {
  const key=zone+withDate;
  if(!formatters.has(key)) formatters.set(key,new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23",...(withDate?{day:"numeric",month:"short"}:{})}));
  return formatters.get(key);
}
function localTime(t,zone,withDate=false){return formatter(zone,withDate).format(t)}
function offsetAt(t,zone){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}).formatToParts(t);
  const values=Object.fromEntries(parts.filter(p=>p.type!=="literal").map(p=>[p.type,Number(p.value)]));
  return Date.UTC(values.year,values.month-1,values.day,values.hour,values.minute,values.second)-Math.floor(t/1000)*1000;
}
function arrival(zone){
  const wall=Date.UTC(year,11,24,22);
  let t=wall;
  for(let i=0;i<3;i++)t=wall-offsetAt(t,zone);
  return t;
}
function project(lat,lon){return [(lon+180)*1000/360,(85-lat)*3]}
function createRoute(){
  const groups=new Map();
  for(const [name,country,lat,lon,zone] of CITIES){
    const t=arrival(zone);
    const city={name,country,lat,lon,zone,t};
    if(!groups.has(t))groups.set(t,[]);
    groups.get(t).push(city);
  }
  return [...groups.values()].flatMap(group=>{
    group.sort((a,b)=>b.lon-a.lon);
    return group.map((c,i)=>({...c,t:c.t+(group.length===1?0:(i/(group.length-1)-.5)*14*MIN)}));
  }).sort((a,b)=>a.t-b.t);
}
const route=createRoute(), start=route[0].t, end=route.at(-1).t;
function svg(tag,attrs,parent){
  const el=document.createElementNS(NS,tag);
  Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));
  parent.appendChild(el);return el;
}
function routeSegment(a,b){
  const [x1,y1]=project(a.lat,a.lon), [x2,y2]=project(b.lat,b.lon);
  if(Math.abs(x2-x1)<=500) return `M${x1},${y1} L${x2},${y2}`;
  const x2w=x2+(x2<x1?1000:-1000), edge=x2w>1000?1000:0;
  const yc=y1+(y2-y1)*(edge-x1)/(x2w-x1);
  return `M${x1},${y1} L${edge},${yc} M${edge===1000?0:1000},${yc} L${x2},${y2}`;
}
function initMap(){
  $("land").setAttribute("d",LAND);
  for(let i=1;i<route.length;i++){
    route[i].line=svg("path",{d:routeSegment(route[i-1],route[i]),fill:"none",stroke:"#78afc1","stroke-width":1.6,"stroke-dasharray":"4 5",opacity:.32},$("route"));
  }
  for(const city of route){
    const [cx,cy]=project(city.lat,city.lon);
    city.dot=svg("circle",{cx,cy,r:3.2,fill:"#9fc1ce",stroke:"#0c293a","stroke-width":1,tabindex:0,role:"button","aria-label":city.name,class:"dot"},$("markers"));
    const title=svg("title",{},city.dot);title.textContent=city.name+", "+city.country;
    city.dot.addEventListener("click",()=>chooseCity(city));
    city.dot.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();chooseCity(city)}});
  }
}
// Each scheduled arrival includes a short, simulated chimney stop before takeoff.
function chimneyDuration(a,b){
  return b?Math.min(60000,(b.t-a.t)*.18):60000;
}
function travelRatio(a,b,t){
  if(!b)return 0;
  const dwell=chimneyDuration(a,b);
  return Math.max(0,Math.min(1,(t-a.t-dwell)/(b.t-a.t-dwell)));
}
function positionSanta(a,b,t){
  const el=$("santa");
  let [x,y]=project(a.lat,a.lon);
  if(b){
    const [nx,ny]=project(b.lat,b.lon);
    let dx=nx-x;if(dx>500)dx-=1000;if(dx< -500)dx+=1000;
    const ratio=travelRatio(a,b,t);
    x=(x+dx*ratio+1000)%1000;y+=(ny-y)*ratio;
  }
  el.setAttribute("transform",`translate(${x} ${y})`);
  el.setAttribute("visibility","visible");
  if(focus){
    const w=440,h=255;
    $("map").setAttribute("viewBox",Math.max(0,Math.min(1000-w,x-w/2))+" "+Math.max(0,Math.min(480-h,y-h/2))+" "+w+" "+h);
  }
}
function remaining(ms){
  const sec=Math.max(0,Math.ceil(ms/1000)), h=Math.floor(sec/3600),m=Math.floor(sec/60)%60,s=sec%60;
  return [h,m,s].map(v=>String(v).padStart(2,"0")).join(":");
}
function chooseCity(city){
  selected=city;const tab=$("tab-city");if(tab)tab.checked=true;$("citySearch").value=city.name;$("cityResults").replaceChildren();
  render();
}
function showSearch(){
  const q=$("citySearch").value.trim().toLowerCase(), box=$("cityResults");box.replaceChildren();
  if(!q)return;
  const matches=route.filter(c=>(c.name+" "+c.country).toLowerCase().includes(q)).slice(0,8);
  for(const city of matches){
    const b=document.createElement("button");b.textContent=city.name+", "+city.country;b.onclick=()=>chooseCity(city);box.appendChild(b);
  }
  if(!matches.length)box.textContent="No matching city. Try another nearby location.";
}
function renderTimeline(t,index){
  const target=$("timeline");target.replaceChildren();
  const subset=route.slice(Math.max(0,Math.min(route.length-5,index-2)),Math.min(route.length,Math.max(0,Math.min(route.length-5,index-2))+5));
  for(const c of subset){
    const row=document.createElement("div");row.className="row";
    const dot=document.createElement("b");dot.className="legend "+(c.t<=t?"delivered":"pending");
    const info=document.createElement("div"),name=document.createElement("strong"),when=document.createElement("small");
    name.textContent=c.name+", "+c.country;when.textContent=localTime(c.t,c.zone)+" local · "+localTime(c.t,deviceZone,true)+" your time";info.append(name,when);
    const state=document.createElement("div");state.className="state"+(c.t<=t?" done":"");state.textContent=c.t<=t?"✓ Visited":"Upcoming";
    row.append(dot,info,state);target.appendChild(row);
  }
}
function metrics(t){
  const fraction=Math.max(0,Math.min(1,(t-start)/(end-start)));
  const gifts=Math.floor(2400000000*fraction);
  const pies=Math.floor(125000*fraction);
  const calories=pies*KCAL_PER_PIE;
  $("calories").textContent="≈ "+calories.toLocaleString("en-GB")+" kcal";
  $("calories").title=calories.toLocaleString("en-GB")+" kcal (assumed 230 kcal per pie)";
  const elves=t<start?1200000:t>=end?0:Math.floor(1200000*(1-fraction)+12000*Math.sin(fraction*Math.PI)**2);
  for(const [id,value] of [["gifts",gifts],["elves",elves],["pies",pies]]){
    $(id).textContent=compact.format(value);
    $(id).title=value.toLocaleString("en-GB")+" (simulated estimate)";
  }
}
function reindeerScores(t){
  const seconds=Math.max(0,Math.min(end-start,t-start))/1000;
  return REINDEER.map((name,i)=>{
    const rate=1.08+(i%4)*.014+(i===0?.025:0);
    const angle=i*1.7;
    const work=Math.max(0,Math.floor(rate*seconds+4000*.28*(Math.cos(angle)-Math.cos(seconds/4000+angle))));
    return {name,work};
  }).sort((a,b)=>b.work-a.work);
}
let previousRanks="";
function poopKg(t){
  const hours=Math.max(0,Math.min(end-start,t-start))/3600000;
  return hours*REINDEER.length*.45;
}
function renderReindeer(t){
  $("poopTotal").textContent=poopKg(t).toFixed(2)+" kg";
  const scores=reindeerScores(t),leader=scores[0],board=$("reindeerBoard");
  $("reindeerLeader").textContent=leader.name;
  $("reindeerLeadScore").textContent=leader.work.toLocaleString("en-GB")+" effort points";
  const ranks=scores.map(r=>r.name).join("|");
  if(ranks!==previousRanks){
    board.replaceChildren();
    scores.forEach((r,i)=>{
      const row=document.createElement("div");row.className="reindeer-row";row.dataset.name=r.name;
      const rank=document.createElement("span");rank.className="reindeer-rank";rank.textContent=i<3?["🥇","🥈","🥉"][i]:String(i+1);
      const name=document.createElement("strong");name.textContent=r.name;
      const meter=document.createElement("div");meter.className="reindeer-meter";meter.appendChild(document.createElement("i"));
      const pts=document.createElement("span");pts.className="reindeer-points";
      const detail=document.createElement("div");detail.className="reindeer-detail";detail.append(name,meter);
      row.append(rank,detail,pts);board.appendChild(row);
    });
    previousRanks=ranks;
  }
  scores.forEach((r,i)=>{
    const row=board.children[i];
    row.querySelector(".reindeer-points").textContent=r.work.toLocaleString("en-GB");
    row.querySelector(".reindeer-meter i").style.width=(leader.work?r.work/leader.work*100:0)+"%";
  });
}
function sleighPosition(a,b,t){
  if(!a)return {lat:85,lon:0,city:null,inTransit:false,activity:"preparing"};
  if(!b)return {lat:a.lat,lon:a.lon,city:a,inTransit:false,activity:t-a.t<chimneyDuration(a,b)?"chimney":"complete"};
  const ratio=travelRatio(a,b,t);
  let delta=b.lon-a.lon;
  if(delta>180)delta-=360;
  if(delta< -180)delta+=360;
  return {lat:a.lat+(b.lat-a.lat)*ratio,lon:((a.lon+delta*ratio+540)%360)-180,city:ratio<.5?a:b,inTransit:ratio>0,activity:ratio>0?"flying":"chimney"};
}
function santaActivity(position,next){
  switch(position.activity){
    case "chimney": return "🏠 In a chimney · "+position.city.name;
    case "flying": return "🛷 Flying to "+next.name;
    case "complete": return "🎄 Mission complete!";
    default: return "🎅 Preparing at the North Pole";
  }
}
function coordinate(value,positive,negative){
  return Math.abs(value).toFixed(1)+"° "+(value>=0?positive:negative);
}
function renderIntel(t,prev,next){
  const position=sleighPosition(prev,next,t),city=position.city,zone=city?.zone??"UTC";
  $("santaDialogTitle").textContent=santaActivity(position,next);
  $("santaWhere").textContent=position.activity==="chimney"?"Santa is delivering presents down a chimney in "+city.name+"!":position.activity==="flying"?"Flying from "+prev.name+" toward "+next.name+".":position.activity==="complete"?"The route is complete. Santa’s heading home.":"Santa is preparing to depart.";
  $("intelCity").textContent=city?.name??"North Pole";
  $("intelCountry").textContent=city?.country??"Arctic";
  $("intelLocal").textContent=localTime(t,zone,true);
  $("intelZone").textContent=zone.replaceAll("_"," ");
  $("intelCoords").textContent=coordinate(position.lat,"N","S")+", "+coordinate(position.lon,"E","W");
  $("intelNext").textContent=next?.name??"Home!";
  $("intelEta").textContent=next?remaining(next.t-t)+" until arrival":"All deliveries complete";
  renderPhotos(city);
  $("intelFact").textContent=city?"Local Christmas Eve arrival: "+localTime(city.t,zone,true)+". Time zone "+zone.replaceAll("_"," ")+".":"The journey starts at the first local Christmas Eve night on Earth.";
}
function showIntel(){
  const dialog=$("santaDialog");if(!dialog.open)dialog.showModal();render();
}
let lastIndex=-2;
function render(){
  const t=demo??Date.now(), index=route.findIndex(c=>c.t>t), nextIndex=index===-1?route.length:index;
  const prev=route[nextIndex-1], next=route[nextIndex], count=nextIndex;
  const position=sleighPosition(prev,next,t);
  metrics(t);renderReindeer(t);updateSleigh(t,prev,next,position);if($("santaDialog").open)renderIntel(t,prev,next);
  $("liveBadge").innerHTML=demo===null?"<i></i> LIVE SIMULATION":"<i></i> DEMO TIME";
  const heading=santaActivity(position,next);
  if($("current").textContent!==heading)$("current").textContent=heading;
  $("current").dataset.activity=position.activity;
  const inHouse=position.activity==="chimney";
  $("santa").dataset.activity=position.activity;
  $("santaFlyingMarker").setAttribute("visibility",inHouse?"hidden":"visible");
  $("santaHouseMarker").setAttribute("visibility",inHouse?"visible":"hidden");
  $("santa").setAttribute("aria-label",inHouse?"Santa is in a chimney in "+position.city.name+". Open location details":"Open Santa’s live location details");
  $("currentTime").textContent=prev?"Last stop: "+prev.country+" • "+localTime(t,prev.zone)+" local time":"First delivery: "+localTime(start,deviceZone,true)+" your time";
  $("next").textContent=next?next.name:"North Pole";
  $("nextTime").textContent=next?remaining(next.t-t)+" to next stop":"Merry Christmas!";
  if(prev)positionSanta(prev,next,t);else {$("santa").setAttribute("visibility","hidden");}
  const pct=Math.round(count/route.length*100);
  $("visited").textContent=count+" / "+route.length;
  $("totalStops").textContent="Scheduled city stops";
  $("progress").textContent=pct+"%";$("progressBar").style.width=pct+"%";
  $("localClock").textContent=localTime(t,deviceZone);
  $("timezoneName").textContent=deviceZone.replaceAll("_"," ");
  const zone=selected?.zone??deviceZone, eta=selected?.t??arrival(zone);
  $("countdown").textContent=t>=eta?"ARRIVED!":remaining(eta-t);
  $("localLabel").textContent=selected?selected.name+", "+selected.country:"Your time zone · "+zone.replaceAll("_"," ");
  $("localSchedule").textContent="Estimated "+localTime(eta,zone,true)+" local";
  $("selectedCity").textContent=selected?selected.name+" · "+(t>=eta?"Santa has visited!":"ETA "+remaining(eta-t)):"Using your device time zone";
  const details=document.createElement("small");details.textContent=localTime(eta,zone,true)+" local · "+localTime(eta,deviceZone,true)+" your time";$("selectedCity").append(details);
  $("scrubber").value=Math.round(Math.max(0,Math.min(1,(t-start)/(end-start)))*1000);
  $("demoTime").textContent=(demo===null?"Live: ":"Demo: ")+localTime(t,deviceZone,true);
  if(lastIndex!==nextIndex){
    for(const c of route){
      c.dot.setAttribute("fill",c.t<=t?"#70e5ac":"#9fc1ce");
      c.dot.setAttribute("r",c===prev?5:3.2);
      if(c.line){c.line.setAttribute("stroke",c.t<=t?"#70e5ac":"#78afc1");c.line.setAttribute("opacity",c.t<=t?".70":".25");}
    }
    renderTimeline(t,nextIndex);lastIndex=nextIndex;
  }
}
function live(){demo=null;render()}
function toggleFocus(){
  focus=!focus;
  $("focusSanta").textContent=focus?"🌍 World":"🔍 Focus";
  $("focusSanta").setAttribute("aria-pressed",String(focus));
  if(!focus)$("map").setAttribute("viewBox","0 0 1000 480");
  render();
}
function init(){
  $("year").textContent=" • Christmas "+year;
  initMap();initSleigh();
  $("citySearch").addEventListener("input",showSearch);
  $("londonButton").onclick=()=>chooseCity(route.find(c=>c.name==="London"));
  $("autoButton").onclick=()=>{selected=null;$("citySearch").value="";$("cityResults").replaceChildren();render()};
  $("scrubber").addEventListener("input",e=>{demo=start+(end-start)*Number(e.target.value)/1000;render()});
  $("reset").onclick=live;$("liveButton").onclick=live;
  $("focusSanta").onclick=toggleFocus;
  $("santaInfo").onclick=showIntel;
  $("santa").addEventListener("click",showIntel);
  $("santa").addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();showIntel()}});
  $("closeSanta").onclick=()=>$("santaDialog").close();
  $("santaDialog").addEventListener("click",e=>{if(e.target===$("santaDialog"))$("santaDialog").close()});
  for(let i=0;i<40;i++){
    const flake=document.createElement("div");flake.className="flake";flake.textContent=i%3===0?"❄":"•";flake.style.cssText=`left:${(i*23.9)%100}%;--snow-top:${(i*17.7+8)%100}%;font-size:${i%3===0?12+i%4*2:4+i%4*2}px;animation-duration:${12+i%9}s;animation-delay:-${(i*3.17)%(12+i%9)}s`;$("snow").appendChild(flake);
  }
  render();setInterval(render,1000);
}
init();
