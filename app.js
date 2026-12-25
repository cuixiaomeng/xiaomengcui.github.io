(()=>{
const P=window.PAPERS;
const adjacency=new Map(P.map(p=>[p.id,new Set()]));
for(const [a,b] of window.PAPER_LINKS){adjacency.get(a).add(b);adjacency.get(b).add(a)}
const SVG_NS="http://www.w3.org/2000/svg";
// Equal area per paper. A shared paper contributes to each of its topics.
const radius=id=>44*Math.sqrt(P.filter(p=>p.topics.includes(id)).length);
const T=[
{id:"climate",label:"Climate",color:"#285e91",circle:[191,173,radius("climate")],anchor:[191,13]},
{id:"technology",label:"Technology",color:"#be5a32",circle:[346,120,radius("technology")],anchor:[346,24]},
{id:"water",label:"Water",color:"#087e80",circle:[440,126,radius("water")],anchor:[440,16]},
{id:"ecosystems",label:"Ecosystem services",color:"#627e32",circle:[361,248,radius("ecosystems")],anchor:[361,306]}
];
const F=[
{id:"within",label:"Within agriculture",color:"#375669"},
{id:"beyond",label:"Beyond agriculture",color:"#375669"}
];
const positions={
 credit:[134,112],usadapt:[193,94],cropland:[248,124],household:[180,173],
 model:[111,173],regional:[134,234],season:[193,252],abandon:[246,222],
 patterns:[234,173],innovation:[299,120],electric:[374,100],bt:[397,146],
 pollution:[442,92],transfer:[479,137],bees:[361,248]
};
const fallback="https://sites.google.com/view/xiaomengcui/research";
let theme="",scope="",selected="",q="",expanded=new Set();
const $=s=>document.querySelector(s),make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const topic=id=>T.find(t=>t.id===id),focus=id=>F.find(f=>f.id===id),topicNames=p=>p.topics.map(id=>topic(id).label).join(", "),scopeNames=p=>p.focus.map(id=>focus(id).label).join(", "),isWorking=p=>p.status==="Working paper",isOpenMarker=p=>isWorking(p)&&!p.publicationStatus;
const searchable=p=>[p.title,p.authors,p.note,p.summary,topicNames(p),scopeNames(p),...p.tags].join(" ").toLowerCase();
const filtered=p=>(!theme||p.topics.includes(theme))&&(!scope||p.focus.includes(scope))&&(!q||searchable(p).includes(q));
function paint(p){const colors=p.topics.map(id=>topic(id).color);if(colors.length===1)return colors[0];return "conic-gradient("+colors.map((c,i)=>c+" "+(i*100/colors.length)+"% "+((i+1)*100/colors.length)+"%").join(",")+")"}
const spanText=p=>p.firstYear===p.endYear?String(p.firstYear):p.firstYear+"–"+p.endYear;
const paperSelector='.paperdot,.research-span';
let previewId="",timelineGeometry=null,mapLinks=null;
function drawMapLinks(p){
 if(!mapLinks)return;
 mapLinks.replaceChildren();
 const neighbors=p?adjacency.get(p.id):new Set();
 document.querySelectorAll("#cluster-plot .paperdot").forEach(dot=>dot.classList.toggle("related",neighbors.has(dot.dataset.id)));
 if(!p)return;
 const source=$("#cluster-plot .paperdot[data-id='"+p.id+"']");
 if(!source)return;
 const point=dot=>[parseFloat(dot.style.left)*5.8,parseFloat(dot.style.top)*3.2];
 const [x1,y1]=point(source);
 for(const id of neighbors){
   const target=$("#cluster-plot .paperdot[data-id='"+id+"']");
   if(!target)continue;
   const [x2,y2]=point(target),line=document.createElementNS(SVG_NS,"line");
   for(const [k,v] of Object.entries({x1,y1,x2,y2}))line.setAttribute(k,v);
   line.dataset.from=p.id;line.dataset.to=id;mapLinks.append(line)
 }
}
function showPreview(id){
 previewId=id;
 const p=P.find(p=>p.id===id),hint=$(".atlas-note");
 document.querySelectorAll(paperSelector).forEach(dot=>dot.classList.toggle("linked",Boolean(p)&&dot.dataset.id===id));
 $("#timeline-plot").classList.toggle("has-preview",Boolean(p));
 hint.textContent=p?p.short+(adjacency.get(id).size?" · Related papers: "+[...adjacency.get(id)].map(k=>P.find(x=>x.id===k).short).join("; "):""):"Select a paper for details or a label to filter the list.";
 hint.classList.toggle("showing",Boolean(p));
 $(".map-paper-title").textContent=p?p.short:"";
 $(".timeline-hover-title").textContent=p?p.short:"";
 $(".timeline-caption").classList.toggle("showing",Boolean(p));drawResearchCurve(p);drawMapLinks(p)
}
function bindPaperControl(n,p){
 n.type="button";n.dataset.id=p.id;n.classList.toggle("outside",p.focus.includes("beyond"));n.style.setProperty("--color",topic(p.topics[0]).color);n.style.setProperty("--dot-paint",paint(p));
 n.setAttribute("aria-label",p.short+" · "+p.note+" · "+topicNames(p)+" · "+scopeNames(p));
 n.setAttribute("aria-pressed","false");
 n.onmouseenter=()=>showPreview(p.id);
 n.onmouseleave=()=>{if(previewId===p.id&&!n.matches(":focus-visible"))showPreview("")};
 n.onfocus=()=>{if(n.matches(":focus-visible"))showPreview(p.id)};
 n.onblur=()=>{if(previewId===p.id&&!n.matches(":hover"))showPreview("")};
 n.onclick=()=>{selectPaper(p.id);if(matchMedia("(hover: none)").matches)showPreview(selected);if(selected&&innerWidth<760)$("#selected-paper").scrollIntoView({block:"nearest",behavior:"smooth"})};
 return n
}
function buttonDot(p,pos){const n=bindPaperControl(make("button","paperdot"+(isOpenMarker(p)?" working":"")),p);if(pos){n.style.left=pos[0]+"%";n.style.top=pos[1]+"%"}return n}
function drawResearchCurve(p){
 if(!timelineGeometry)return;
 const {rows,curve,path,origin,stacks,first,last}=timelineGeometry;
 const endpoint=p&&p.firstYear<p.endYear?rows.querySelector('.research-span[data-id="'+p.id+'"]'):null;
 curve.toggleAttribute("hidden",!endpoint);origin.hidden=!endpoint;
 if(!endpoint)return;
 const rect=rows.getBoundingClientRect(),dot=endpoint.getBoundingClientRect(),w=rect.width,h=rect.height;
 if(!w||!h){curve.setAttribute("hidden","");origin.hidden=true;return}
 const gap=parseFloat(getComputedStyle(rows).getPropertyValue("--lane-gap"));
 const x=year=>(year-first)*w/(last-first);
 const x0=x(p.firstYear),x1=x(p.endYear),y0=h-17-(stacks[p.firstYear]||0)*gap,y1=dot.top+dot.height/2-rect.top;
 const dx=x1-x0;
 // Raise the curve above intermediate stacks when a direct connection would cross a dot.
 let lift=0;
 for(let year=p.firstYear+1;year<p.endYear;year++){
   if(!stacks[year])continue;
   const t=(year-p.firstYear)/(p.endYear-p.firstYear),blend=t*t*(3-2*t),baseline=y0+(y1-y0)*blend;
   const clear=h-17-stacks[year]*gap;
   lift=Math.max(lift,(baseline-clear)/(3*t*(1-t)))
 }
 lift=Math.max(0,lift);
 curve.setAttribute("viewBox","0 0 "+w+" "+h);
 path.setAttribute("d",`M ${x0} ${y0} C ${x0+dx/3} ${y0-lift}, ${x1-dx/3} ${y1-lift}, ${x1} ${y1}`);
 path.setAttribute("stroke",topic(p.topics[0]).color);
 origin.classList.toggle("outside",p.focus.includes("beyond"));origin.style.left=x0+"px";origin.style.top=y0+"px";origin.style.setProperty("--dot-paint",paint(p));
 origin.style.setProperty("--color",topic(p.topics[0]).color)
}
function makeTimeline(){
 const timeline=$("#timeline-plot"),first=Math.min(...P.map(p=>p.firstYear)),last=Math.max(...P.map(p=>p.endYear));
 const x=y=>100*(y-first)/(last-first);
 const scale=make("div","span-scale"),grid=make("div","span-grid");
 for(let y=first;y<=last;y++){
   const tick=make("span","span-tick",String(y));tick.style.left=x(y)+"%";scale.append(tick);
   const guide=make("i","span-guide");guide.style.left=x(y)+"%";grid.append(guide)
 }
 timeline.append(grid);
 const rows=make("div","span-rows"),stacks={};
 const ordered=[...P].sort((a,b)=>a.endYear-b.endYear||a.firstYear-b.firstYear);
 for(const p of ordered){
   const lane=stacks[p.endYear]||0;stacks[p.endYear]=lane+1;
   const item=make("div","span-item"+(isOpenMarker(p)?" working":"")+(p.firstYear===p.endYear?" same-year":""));
   item.style.setProperty("--start",x(p.firstYear)+"%");item.style.setProperty("--duration",(x(p.endYear)-x(p.firstYear))+"%");
   item.style.setProperty("--lane",lane);item.style.setProperty("--color",topic(p.topics[0]).color);item.style.setProperty("--dot-paint",paint(p));
   const colors=p.topics.map(id=>topic(id).color);
   item.style.setProperty("--span-paint",colors.length===1?colors[0]:"linear-gradient(to right,"+colors.map((c,i)=>c+" "+(i*100/colors.length)+"% "+((i+1)*100/colors.length)+"%").join(",")+")");
   const n=bindPaperControl(make("button","research-span"+(isOpenMarker(p)?" working":"")),p);
   n.append(make("span","span-end"));item.append(n);rows.append(item)
 }
 rows.style.setProperty("--stack-count",Math.max(...Object.values(stacks)));
 const ns="http://www.w3.org/2000/svg",curve=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
 curve.classList.add("research-curve");curve.setAttribute("aria-hidden","true");curve.setAttribute("hidden","");
 path.setAttribute("fill","none");path.setAttribute("stroke-width","2");path.setAttribute("stroke-linecap","round");curve.append(path);
 const origin=make("span","span-origin");origin.hidden=true;origin.setAttribute("aria-hidden","true");
 rows.append(curve,origin);timeline.append(rows,scale);
 timelineGeometry={rows,curve,path,origin,stacks,first,last};
 window.addEventListener("resize",()=>{if(previewId)drawResearchCurve(P.find(p=>p.id===previewId))},{passive:true})
}
function makeAtlas(){
 const plot=$("#cluster-plot"),key=$("#focus-key");
 for(const f of F){
   const label=make("button","focus-filter",f.label);
   label.type="button";label.dataset.focus=f.id;
   label.onclick=()=>toggleFilter("focus",f.id);
   key.append(label)
 }
 const X=x=>x/580*100+"%",Y=y=>y/320*100+"%";
 for(const t of T){
   const [x,y,r]=t.circle,region=make("div","cluster");
   region.style.setProperty("--color",t.color);
   Object.assign(region.style,{left:X(x-r),top:Y(y-r),width:X(2*r),height:Y(2*r)});
   const label=make("button","topic-label",t.label);
   label.dataset.theme=t.id;label.style.left=X(t.anchor[0]);label.style.top=Y(t.anchor[1]);
   label.style.setProperty("--color",t.color);
   label.onclick=()=>toggleFilter("topics",t.id);
   plot.append(region,label)
 }
 mapLinks=document.createElementNS(SVG_NS,"svg");
 mapLinks.setAttribute("class","map-links");mapLinks.setAttribute("viewBox","0 0 580 320");mapLinks.setAttribute("preserveAspectRatio","none");mapLinks.setAttribute("aria-hidden","true");
 plot.append(mapLinks);
 const used=Object.values(positions);
 function freePosition(p){
   let best,score=-1;
   for(let x=18;x<565;x+=4)for(let y=41;y<267;y+=4){
     const clearance=Math.min(...T.map(({circle:[a,b,r],id})=>(r-Math.hypot(x-a,y-b))*(p.topics.includes(id)?1:-1)));
     if(clearance<13)continue;
     const gap=Math.min(...used.map(([a,b])=>Math.hypot(x-a,y-b)));
     if(gap>score){best=[x,y];score=gap}
   }
   if(best)used.push(best);
   return best
 }
 for(const p of P){
   const pt=positions[p.id]||freePosition(p);
   if(pt)plot.append(buttonDot(p,[pt[0]/580*100,pt[1]/320*100]))
 }
 makeTimeline()
}
function toggleFilter(d,id){showPreview("");if(d==="topics")theme=theme===id?"":id;else scope=scope===id?"":id;selected="";render()}
function selectPaper(id){if(!filtered(P.find(p=>p.id===id))){theme=scope=q=$("#search").value="";renderList()}selected=selected===id?"":id;renderSelection();updateDots()}
function updateDots(){document.querySelectorAll(paperSelector).forEach(n=>{const p=P.find(x=>x.id===n.dataset.id);n.classList.toggle("dimmed",!filtered(p));n.classList.toggle("selected",p.id===selected);n.setAttribute("aria-pressed",String(p.id===selected))});document.querySelectorAll("[data-theme],[data-focus]").forEach(b=>{const active=b.dataset.theme?b.dataset.theme===theme:b.dataset.focus===scope;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))})}
const authorLinks={
 "Yuanning Liang":"https://www.yuanning-liang.com/",
 "Zimao Xiao":"https://zimaoxiao.com/",
 "Wei Luo":"https://www.weiluo.org/",
 "Xingchen Chen":"https://nicholas.duke.edu/people/students/chen-1",
 "Junjie Zhang":"https://sites.nicholas.duke.edu/junjiezhang",
 "Wangyang Lai":"https://scholar.google.com/citations?user=Cg8JnLwAAAAJ&hl=en",
 "Tao Lin":"https://econ.jxufe.edu.cn/news-show-6312.html",
 "Zheng Zhong":"https://sites.google.com/view/zhengzhong/home",
 "Shiyu Bo":"https://sites.google.com/view/boshiyu",
 "Cong Liu":"https://sites.google.com/view/congliu",
 "Qu Tang":"https://qutang.weebly.com/",
 "Bulat Gafarov":"https://bulatngafarov.com/",
 "Dalia Ghanem":"https://are.ucdavis.edu/people/faculty/dalia-ghanem/",
 "Todd Kuffner":"https://artsci.washu.edu/faculty-staff/todd-kuffner",
 "Xiaoguang Chen":"https://scholar.google.com/citations?user=ht2_qvkAAAAJ&hl=en",
 "Wei Xie":"https://www.saas.pku.edu.cn/old/english/faculty/all_faculty_members_list/ex/365742.htm"
};
function authorLine(p){
 const n=make("span","paper-authors");
 const pattern=new RegExp("("+Object.keys(authorLinks).join("|")+")","g");
 for(const part of p.authors.split(pattern)){
   if(authorLinks[part]){const a=make("a","",part);a.href=authorLinks[part];a.target="_blank";a.rel="noopener";n.append(a)}
   else n.append(part)
 }
 return n
}
function renderSelection(){const d=$("#selected-paper");d.replaceChildren();const p=P.find(x=>x.id===selected);if(!p){d.hidden=true;return}d.hidden=false;d.style.setProperty("--color",topic(p.topics[0]).color);const close=make("button","close-detail","×");close.setAttribute("aria-label","Close paper details");close.onclick=()=>{showPreview("");selected="";renderSelection();updateDots()};d.append(close,make("div","detail-meta",String(p.endYear)),make("h3","",p.title),(()=>{const m=make("div","detail-meta");m.append(authorLine(p)," · "+p.note);return m})(),make("p","",p.abstract||p.summary));const a=make("a","",p.url?"Read the paper":"Original research page");a.href=p.url||fallback;a.target="_blank";a.rel="noopener";d.append(a)}
// List placement is independent of the timeline's published/unpublished encoding.
const inPublications=p=>p.status==="Publication"||Boolean(p.publicationStatus);
function paperRow(p){
 const article=make("article","paper-row");article.id="paper-"+p.id;article.style.setProperty("--color",topic(p.topics[0]).color);
 const b=make("button","paper-title");b.setAttribute("aria-expanded",String(expanded.has(p.id)));b.append(make("span","",p.title),make("span","expand-icon",expanded.has(p.id)?"−":"+"));
 const m=make("div","paper-meta");
 if(inPublications(p)){
   const journal=make("strong","publication-journal");journal.append(make("em","",p.publicationJournal||p.note));journal.append(",");
   m.append(journal,make("span","",(p.publicationStatus||String(p.year))+","),authorLine(p));
 }else{
   if(p.note.startsWith("R&R · ")){
     const journal=make("strong","publication-journal");journal.append(make("em","",p.note.split(" · ")[1]),",");
     m.append(journal,make("span","","R&R,"));
   }else if(p.note!=="Working paper")m.append(make("span","status",p.note));
   m.append(authorLine(p));
 }
 for(const [label,url] of p.links||[]){
   const wrap=make("span","bracket-link");const a=make("a","",label);a.href=url;a.target="_blank";a.rel="noopener";wrap.append("[",a,"]");m.append(wrap);
 }
 const desc=make("div","summary");desc.hidden=!expanded.has(p.id);desc.append(make("b","","Abstract"),make("p","",p.abstract||"Abstract not yet available."));
 b.onclick=()=>{expanded.has(p.id)?expanded.delete(p.id):expanded.add(p.id);desc.hidden=!expanded.has(p.id);b.setAttribute("aria-expanded",String(expanded.has(p.id)));b.querySelector(".expand-icon").textContent=expanded.has(p.id)?"−":"+"};
 article.append(b,m,desc);return article
}
function renderList(){const root=$("#paper-list");root.replaceChildren();const ps=P.filter(filtered);$("#count").textContent=(ps.length===P.length?P.length:ps.length+" of "+P.length)+" papers";$("#clear-filter").hidden=!theme&&!scope&&!q;const groups=[{name:"Publications",filter:inPublications,working:false},{name:"Working papers",filter:p=>isWorking(p)&&!inPublications(p),working:true},{name:"Book chapter",filter:p=>p.status==="Book chapter",working:false}];groups.forEach(g=>{const papers=ps.filter(g.filter);if(!papers.length)return;const h=make("h3","group-title");h.append(make("i",g.working?"open":""),document.createTextNode(g.name));root.append(h);papers.forEach(p=>root.append(paperRow(p)))});if(!ps.length)root.append(make("p","no-results","No matching papers. Try changing the search or filters."))}
function render(){updateDots();renderSelection();renderList()}
$("#search").addEventListener("input",e=>{showPreview("");selected="";q=e.target.value.trim().toLowerCase();render()});$("#clear-filter").onclick=()=>{showPreview("");theme="";scope="";q="";selected="";$("#search").value="";render()};
document.querySelectorAll("[data-lang]").forEach(b=>b.onclick=()=>{let lang=b.dataset.lang;$("#english-bio").hidden=lang!=="en";$("#chinese-bio").hidden=lang!=="zh";document.querySelectorAll("[data-lang]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))});
const sections=[...document.querySelectorAll("main>section")];const nav=[...document.querySelectorAll(".nav a[href^='#']")];function highlight(){let active=sections[0];sections.forEach(s=>{if(s.getBoundingClientRect().top<150)active=s});nav.forEach(a=>a.classList.toggle("active",a.hash==="#"+active.id))}window.addEventListener("scroll",highlight,{passive:true});makeAtlas();render();highlight();
})();
