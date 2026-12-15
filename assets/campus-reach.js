(function(){
"use strict";
const list=window.ICONX_CAMPUS_REACH;
const root=document.getElementById("campus-reach");
if(!root||!Array.isArray(list))return;
const ns="http://www.w3.org/2000/svg";
const svg=root.querySelector("#reach-svg"),pins=root.querySelector("#reach-pins");
const aside=root.querySelector("#reach-details"),query=root.querySelector("#reach-search");
const tip=root.querySelector("#reach-tooltip"),filters=[...root.querySelectorAll(".reach-filter")];
const plus=root.querySelector("#reach-zoom-in"),minus=root.querySelector("#reach-zoom-out"),reset=root.querySelector("#reach-zoom-reset");
const pinMap=new Map();
let activeFilter="all",term="",zoom=1,cx=490,cy=292.5;
let current=list.find(p=>p.name==="University of Arizona")||list[0];
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const visible=p=>(activeFilter!=="active"||p.active.length>0)&&(activeFilter!=="added"||p.added.length>0)&&(!term||[p.name,p.city,p.state,...p.chapters].some(s=>s.toLowerCase().includes(term)));
const available=()=>list.filter(visible);
function setView(){
  const w=980/zoom,h=585/zoom;
  const x=Math.max(0,Math.min(980-w,cx-w/2)),y=Math.max(0,Math.min(585-h,cy-h/2));
  svg.setAttribute("viewBox",[x,y,w,h].map(n=>n.toFixed(2)).join(" "));
  plus.disabled=zoom>=2.95;minus.disabled=zoom<=1.01;
}
function el(tag,attrs){
  const o=document.createElementNS(ns,tag);
  Object.entries(attrs).forEach(([k,v])=>o.setAttribute(k,String(v)));
  return o;
}
function moveTip(e){
  const r=root.querySelector(".reach-map-stage").getBoundingClientRect();
  tip.style.left=Math.max(12,Math.min(r.width-215,e.clientX-r.left+10))+"px";
  tip.style.top=Math.max(12,Math.min(r.height-85,e.clientY-r.top-75))+"px";
}
function showTip(p,e){
  tip.innerHTML="<strong>"+safe(p.name)+"</strong><small>"+p.chapters.length+" chapter listings"+(p.added.length?" · Includes Kappa Sigma addition":"")+"</small>";
  tip.style.display="block";moveTip(e);
}
function renderDetails(p){
  if(!p)return;
  const n=p.active.length;
  const where=p.city+", "+(p.state==="ON"?"Ontario, Canada":p.state);
  const rows=p.chapters.map(c=>{
    const state=p.added.includes(c)?'<span class="new">ADDED</span>':p.active.includes(c)?"<span>ACTIVE</span>":"";
    return "<li>"+safe(c)+state+"</li>";
  }).join("");
  aside.innerHTML=
    '<div class="reach-aside-kicker">Campus network / Selected</div>'+
    "<h3>"+safe(p.name)+"</h3><p>"+safe(where)+" · "+p.chapters.length+" listed chapters</p>"+
    (n?'<div class="reach-active-badge">'+n+" active subscription"+(n===1?"":"s")+"</div>":"")+
    (p.added.length?'<div class="reach-active-badge new">Kappa Sigma · Added to map</div>':"")+
    '<div class="reach-chapter-title">Chapter listings</div><ul class="reach-chapter-list">'+rows+"</ul>"+
    '<div class="reach-addition-box"><strong>Kappa Sigma additions</strong>'+
    '<button type="button" class="reach-quick-link" data-select="University of Arizona">University of Arizona <span>↗</span></button>'+
    '<button type="button" class="reach-quick-link" data-select="Southern Methodist University (SMU)">Southern Methodist University (SMU) <span>↗</span></button></div>'+
    '<div class="reach-result-list" id="reach-search-results" aria-live="polite"></div>';
  aside.querySelectorAll("[data-select]").forEach(b=>b.addEventListener("click",()=>select(list.find(p=>p.name===b.dataset.select),true)));
}
function resultList(){
  const box=aside.querySelector("#reach-search-results");
  if(!box)return;
  box.innerHTML="";
  if(!term)return;
  const matches=available().filter(p=>p.name!==current.name).slice(0,10);
  if(!matches.length){box.innerHTML='<p style="font-size:.78rem;color:#b4c4dc;margin:10px 0">No additional matching campuses</p>';return;}
  box.innerHTML='<div class="reach-chapter-title">Search results</div>'+matches.map(p=>
    '<button type="button" class="reach-result" data-select="'+safe(p.name)+'">'+safe(p.name)+" · "+p.chapters.length+"</button>"
  ).join("");
  box.querySelectorAll("[data-select]").forEach(b=>b.addEventListener("click",()=>select(list.find(p=>p.name===b.dataset.select),true)));
}
function render(){
  const matches=available();
  if(!matches.some(p=>p.name===current.name))current=matches[0]||current;
  for(const p of list){
    const g=pinMap.get(p.name),ok=visible(p);
    g.classList.toggle("is-hidden",!ok);
    g.classList.toggle("is-selected",current.name===p.name);
    g.setAttribute("aria-hidden",ok?"false":"true");
    g.setAttribute("tabindex",ok?"0":"-1");
  }
  filters.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.filter===activeFilter)));
  root.querySelector("#reach-visible-count").textContent=matches.length+" campus"+(matches.length===1?"":"es")+" shown";
  renderDetails(current);resultList();
}
function select(p,focus){
  if(!p)return;
  current=p;
  if(!visible(p)){activeFilter="all";term="";query.value="";}
  if(focus){zoom=Math.max(zoom,1.55);cx=p.x;cy=p.y;setView();}
  tip.style.display="none";render();
}
for(const p of list){
  const g=el("g",{class:"reach-map-pin"+(p.added.length?" is-added":""),role:"button","aria-label":p.name+", "+p.chapters.length+" chapter listings",tabindex:"0"});
  const r=p.chapters.length>=7?15.7:p.chapters.length>=4?14.3:13.1;
  g.append(el("circle",{class:"pin-glow",cx:p.x,cy:p.y,r:r+6}));
  g.append(el("circle",{class:"pin-ring",cx:p.x,cy:p.y,r:r}));
  const t=el("text",{class:"pin-num",x:p.x,y:p.y+.3});t.textContent=p.chapters.length;g.append(t);
  g.addEventListener("mouseenter",e=>showTip(p,e));
  g.addEventListener("mousemove",moveTip);
  g.addEventListener("mouseleave",()=>{tip.style.display="none";});
  g.addEventListener("click",()=>select(p,true));
  g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(p,true);}});
  pins.append(g);pinMap.set(p.name,g);
}
filters.forEach(b=>b.addEventListener("click",()=>{activeFilter=b.dataset.filter;term="";query.value="";zoom=1;cx=490;cy=292.5;setView();render();}));
query.addEventListener("input",()=>{term=query.value.trim().toLowerCase();if(term)activeFilter="all";render();});
query.addEventListener("keydown",e=>{
 if(e.key==="Escape"){term="";query.value="";render();}
 if(e.key==="Enter"){const first=available()[0];if(first){e.preventDefault();select(first,true);}}
});
plus.addEventListener("click",()=>{zoom=Math.min(3,zoom*1.35);setView();});
minus.addEventListener("click",()=>{zoom=Math.max(1,zoom/1.35);setView();});
reset.addEventListener("click",()=>{zoom=1;cx=490;cy=292.5;setView();});
setView();render();
})();