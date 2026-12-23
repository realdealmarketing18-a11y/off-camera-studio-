{
const $=(s,r=document)=>r.querySelector(s), feed=$("#feed"), page=$("#page"), gate=$("#gate"), tabs=$("#tabs"), stick=$("#stick"), view=$("#view"), arrows=$(".nav"), room=$("#room"), fan=$("#fan");
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}, save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const follows=new Set(load("shorts-follow",[]).filter(g=>GIRLS[g])), seen=new Set(load("shorts-seen",[]));
let only=false, muted=true, now=null, open=false, depth=0, route="";
const clip=id=>SHORTS.find(s=>s.id===id), S=el=>clip(el.dataset.id);
const names=s=>s.girls.map(g=>GIRLS[g].name).join(" & ");
const link=gs=>{for(const u of [...gs.map(g=>LINKS[g]),LINKS.all])if(/^https:\/\//.test(u))return u;return ""};
const following=s=>s.girls.every(g=>follows.has(g));
const ai=s=>s.girls.length>1?"AI-generated characters":"AI-generated character";
const thumb=s=>`fan/clips/${s.part?"thumb-"+s.id:s.id}.jpg`;
const storyOf=id=>Object.entries(COVERS).find(([,c])=>c.clips.includes(id));
// Every paid button: her Fanvue page, or "Opening soon" until her link is in data.js.
const pay=(gs,html,cls="go")=>{const u=link(gs);return u?`<a class="${cls}" href="${u}" target="_blank" rel="noopener">${html}</a>`:`<button class="${cls} soon">${html}</button>`};

/* ---------- moving between pages ---------- */
const tops={};
function go(r){tops[depth]=page.scrollTop;depth++;try{history.pushState({r,n:depth},"","#"+r)}catch{try{history.pushState({r,n:depth},"")}catch{}}show(r)}
function back(){depth>0?history.back():show("")}
addEventListener("popstate",e=>{tops[depth]=page.scrollTop;depth=e.state?.n||0;show(e.state?.r??location.hash.slice(1),tops[depth]||0)});
function show(r,top=0){
  if(gate.hidden===false)return; route=r;
  const inStudio=r==="studio"&&owner; $("#fan-css").disabled=inStudio; fan.hidden=inStudio; dispatchEvent(new CustomEvent("studio",{detail:inStudio}));
  const [kind,id]=r.split("/"), watching=kind==="watch", talking=kind==="chat"&&!!GIRLS[id];
  if(view.open)view.close(); if(now)$("video",now).pause();
  page.querySelectorAll("video").forEach(v=>v.pause());
  open=watching; page.hidden=tabs.hidden=watching||talking||inStudio; leaveRoom(); room.hidden=!talking; feed.hidden=arrows.hidden=!watching; stick.hidden=true; subWatch.disconnect();
  if(inStudio)return;
  if(watching){draw(id);return}
  if(talking){enterRoom(id);return}
  only=false;
  page.innerHTML=kind==="girl"&&GIRLS[id]?profile(id):kind==="girls"?girlsPage():kind==="chat"?chatPage():kind==="following"?followPage():kind==="list"?listPage(id):homePage();
  page.scrollTop=top;
  const tab=kind==="girl"?"girls":["girls","chat","following"].includes(kind)?kind:"";
  for(const b of tabs.querySelectorAll("button"))b.dataset.nav===tab?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current");
  if(!matchMedia("(prefers-reduced-motion:reduce)").matches)page.querySelectorAll("video").forEach(v=>roll.observe(v));
  const sub=$(".acts",page); if(sub){stick.innerHTML=pay([id],`Subscribe to ${GIRLS[id].name}`);subWatch.observe(sub)}
}
const subWatch=new IntersectionObserver(es=>{for(const e of es)stick.hidden=e.isIntersecting||e.boundingClientRect.top>0||open},{root:page});
const roll=new IntersectionObserver(es=>{for(const e of es){const v=e.target;if(e.isIntersecting&&!page.hidden){if(!v.src)v.src=v.dataset.src;v.play().catch(()=>{})}else v.pause()}},{threshold:.35});

/* ---------- pages ---------- */
const foot=`<p class="foot">All characters are fictional adults made with AI. 18+ only.</p>`;
function cover(id){const c=COVERS[id],pic=c.pic||id;return `<button class="cover" data-open="${c.clips[0]}" aria-label="Watch ${c.title}"><img class="still" src="fan/covers/${pic}.jpg" alt=""><video muted loop playsinline preload="none" data-src="fan/covers/${pic}.mp4"></video><img class="ttl" src="fan/titles/${id}.png" alt=""></button>`}
function under(id){const c=COVERS[id];return names(clip(c.clips[0]))+(c.clips.every(x=>seen.has(x))?" · Watched":c.clips.length>1?` · ${c.clips.length} parts`:"")}
const faces=gs=>`<div class="faces">${gs.map(g=>`<button data-girl="${g}"><img src="fan/faces/${g}.jpg" alt="">${GIRLS[g].name}</button>`).join("")}</div>`;
const kindOf=id=>Object.values(KINDS).find(k=>k.covers.includes(id)).name;
const parts=n=>n>1?`${n} episodes`:"1 episode";
const item=(id,i,o={})=>`<div class="item">${o.ranked?`<span class="num" aria-hidden="true">${i+1}</span>`:""}<div class="pic">${cover(id)}${o.fresh?`<b class="new-tag">New</b>`:""}${o.bar?`<i class="bar-in" style="width:${o.bar(id)}%"></i>`:""}</div><p>${o.bar?`Episode ${COVERS[id].clips.filter(c=>seen.has(c)).length+1} of ${COVERS[id].clips.length}`:under(id)}</p></div>`;
const row=(name,ids,o={})=>`<div class="head"><h2>${name}</h2>${o.all?`<button data-list="${o.all}">See all</button>`:""}</div><div class="rail ${o.ranked?"ranked":""}">${ids.map((id,i)=>item(id,i,o)).join("")}</div>`;
function homePage(){
  const going=Object.keys(COVERS).filter(id=>{const c=COVERS[id].clips,n=c.filter(x=>seen.has(x)).length;return n>0&&n<c.length});
  return `<p class="brand">AI Model Agency</p>
  <div class="slides">${BANNER.map(id=>{const c=COVERS[id],pic=c.pic||id;return `<section class="slide"><img src="fan/covers/${pic}.jpg" alt=""><video muted loop playsinline preload="none" data-src="fan/covers/${pic}.mp4"></video><div><small><b>${kindOf(id)}</b>${parts(c.clips.length)}</small><h1>${c.title}</h1><p>${c.line}</p><button class="go" data-open="${c.clips[0]}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 4l14 8-14 8z"/></svg>Watch now</button></div></section>`}).join("")}</div>
  <div class="pips">${BANNER.map((id,i)=>`<button data-slide="${i}" aria-label="Show ${COVERS[id].title}"${i?"":' aria-current="true"'}></button>`).join("")}</div>
  <div class="faces kinds">${Object.entries(KINDS).map(([k,x])=>`<button data-list="${k}"><img src="fan/kinds/${k}.jpg" alt="">${x.name}</button>`).join("")}</div>`+
  (going.length?row("Keep watching",going,{bar:id=>100*COVERS[id].clips.filter(c=>seen.has(c)).length/COVERS[id].clips.length}):"")+
  ROWS.map((w,n)=>(w.kind?row(KINDS[w.kind].name,KINDS[w.kind].covers,{all:w.kind}):row(w.name,w.covers,{...w,all:"all"}))+(n===0?`<div class="head"><h2>Meet the girls</h2><button data-nav-to="girls">See all</button></div>${faces(Object.keys(GIRLS))}`:"")).join("")+
  (owner?`<div class="make"><div aria-hidden="true"><img src="fan/photos/leona-s.jpg" alt=""><img src="fan/photos/saylor-s.jpg" alt=""><img src="fan/photos/aiko-s.jpg" alt=""></div><section><h2>Create your own</h2><p>Design a new girl in your studio.</p><button class="go" data-studio>Create now +</button></section></div>`:"")+foot}
function listPage(k){const x=KINDS[k]||{name:"All stories",covers:Object.keys(COVERS)};return `<div class="top"><button class="back" aria-label="Back">‹</button><h2>${x.name}</h2></div><div class="grid all">${x.covers.map((id,i)=>item(id,i)).join("")}</div>`+foot}
// The banner moves on by itself until someone touches it.
let held=false;
const slideTo=n=>{const s=$(".slides",page);if(s)s.scrollTo({left:n*s.clientWidth,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"})};
page.addEventListener("scroll",e=>{const s=e.target;if(!s.classList?.contains("slides"))return;const n=Math.round(s.scrollLeft/s.clientWidth);page.querySelectorAll(".pips button").forEach((b,i)=>i===n?b.setAttribute("aria-current","true"):b.removeAttribute("aria-current"))},true);
for(const t of ["pointerdown","focusin"])page.addEventListener(t,e=>{if(e.target.closest(".slides,.pips"))held=true});
if(!matchMedia("(prefers-reduced-motion:reduce)").matches)setInterval(()=>{const s=$(".slides",page);if(s&&!held&&!page.hidden&&!document.hidden&&gate.hidden&&page.scrollTop<200)slideTo((Math.round(s.scrollLeft/s.clientWidth)+1)%BANNER.length)},6000);
function girlsPage(){return `<h2>The girls</h2><p class="lead">Say something. She answers.</p><div class="grid">${Object.entries(GIRLS).map(([g,x])=>`<div class="tile"><button class="girl" data-girl="${g}"><img src="fan/photos/${g}-s.jpg" alt=""><span><b>${x.name} <i>${x.age}</i></b>${CARDS[g].city}</span></button><p>${x.line}</p><button class="go dark" data-chat="${g}">Chat</button></div>`).join("")}${owner?`<button class="tile new" data-studio><b>Create your own</b>Design a new girl in your studio.</button>`:""}</div>`+foot}
const stories=Object.keys(COVERS);
const freeClips=list=>`<div class="rail">${[...list].sort((a,b)=>stories.indexOf(storyOf(a.id)[0])-stories.indexOf(storyOf(b.id)[0])).map(s=>`<button class="free" data-open="${s.id}" aria-label="Watch ${storyOf(s.id)[1].title}${s.part?", "+s.part:""}"><img src="${thumb(s)}" alt="" loading="lazy">${storyOf(s.id)[1].title}${s.part?" "+s.part.slice(5):""}</button>`).join("")}</div>`;
function followBtn(g){const on=follows.has(g);return `<button class="pill" data-follow="${g}" aria-pressed="${on}">${on?"Following":"Follow"}</button>`}
function followPage(){
  if(!follows.size)return `<h2>Following</h2><div class="empty"><p>You're not following anyone yet. Follow a girl and her clips show up here.</p>${faces(Object.keys(GIRLS))}</div>`+foot;
  return `<h2>Following</h2>${SHORTS.some(s=>s.girls.some(g=>follows.has(g)))?`<div class="empty"><button class="go" data-only>Watch only their clips</button></div>`:""}`+[...follows].map(g=>`<div class="row"><button class="who" data-girl="${g}"><img src="fan/faces/${g}.jpg" alt=""><span><b>${GIRLS[g].name}</b><small>See her profile</small></span></button>${followBtn(g)}</div>${freeClips(SHORTS.filter(s=>s.girls.includes(g)))}`).join("")+foot}
function profile(g){
  const x=GIRLS[g], clips=SHORTS.filter(s=>s.girls.includes(g)), hers=Object.entries(COVERS).filter(([,c])=>clip(c.clips[0]).girls.includes(g));
  return `<div class="prof"><button class="back" aria-label="Back">‹</button><button class="shot" data-pic="0" aria-label="See ${x.name}'s photos"><img src="fan/photos/${g}.jpg" alt="${x.name}, an AI-generated character"></button>
  <div class="card"><h1>${x.name}</h1><small>${x.age} · AI-generated character</small><p class="line">${x.line}</p>
  <div class="acts"><button class="go dark" data-chat="${g}">Chat with ${x.name}</button>${pay([g],"Subscribe")}${followBtn(g)}</div><small class="note">${link([g])?"Opens her Fanvue page. 18+.":"Her page for subscribers opens soon. 18+."}</small>
  ${hers.length?`<h2>Watch free</h2>${freeClips(clips)}
  <h2>Her stories</h2>`:`<h2>Her stories</h2><p class="lead">Her first one is on the way. Until then, talk to her.</p>`}${hers.map(([id,c])=>`<div class="story">${cover(id)}<h3>${c.title}</h3><p>${c.line}</p>${c.clips.map((k,i)=>`<button class="part" data-open="${k}"><span>${c.clips.length>1?"Part "+(i+1):"The first part"}</span><b>${seen.has(k)?"Watch again":"Watch free"}</b></button>`).join("")}${pay([g,...clip(c.clips[0]).girls],`<span>${c.next}</span><b>Unlock</b>`,"part lock")}</div>`).join("")}
  ${x.photos.length>1?`<h2>Photos</h2><div class="pics">${x.photos.map((p,i)=>`<button data-pic="${i}" aria-label="Photo ${i+1}"><img src="fan/photos/${p}-s.jpg" alt="" loading="lazy"></button>`).join("")}</div>`:""}
  <h2>About ${x.name}</h2><dl class="facts">${x.about.map(([q,a])=>`<dt>${q}</dt><dd>${a}</dd>`).join("")}</dl>
  <h2>More girls</h2>${faces(Object.keys(GIRLS).filter(o=>o!==g))}${foot}</div></div>`}
function photos(g,i){view.innerHTML=`<div class="film" tabindex="0">${GIRLS[g].photos.map((p,n)=>`<img src="fan/photos/${p}.jpg" alt="${GIRLS[g].name}, photo ${n+1}">`).join("")}</div><button class="x" aria-label="Close">×</button>`;view.showModal();$(".film",view).scrollLeft=i*innerWidth}
view.addEventListener("click",e=>{if(e.target.closest(".x"))view.close()});

function toggle(gs){const on=gs.every(g=>follows.has(g));for(const g of gs)on?follows.delete(g):follows.add(g);save("shorts-follow",[...follows]);paintFollow()}
tabs.addEventListener("click",e=>{const b=e.target.closest("button");if(b)b.dataset.nav===route?page.scrollTo({top:0,behavior:"smooth"}):go(b.dataset.nav)});
document.addEventListener("click",e=>{const b=e.target.closest(".soon");if(b){const t=$("b",b)||b;t.textContent=t===b?"Her page opens soon":"Soon"}});
page.addEventListener("click",e=>{
  const f=q=>e.target.closest(q), o=f("[data-open]"), g=f("[data-girl]"), p=f("[data-pic]"), w=f("[data-follow]");
  const c=f("[data-chat]");
  if(f(".back"))back();
  else if(c)go("chat/"+c.dataset.chat);
  else if(f("[data-list]"))go("list/"+f("[data-list]").dataset.list);
  else if(f("[data-slide]"))slideTo(+f("[data-slide]").dataset.slide);
  else if(f("[data-nav-to]"))go(f("[data-nav-to]").dataset.navTo);
  else if(f("[data-studio]"))go("studio");
  else if(o)go("watch/"+o.dataset.open);
  else if(g)go("girl/"+g.dataset.girl);
  else if(p)photos(route.split("/")[1],+p.dataset.pic);
  else if(f("[data-only]")){only=true;go("watch")}
  else if(w){toggle([w.dataset.follow]);if(route==="following"){const y=page.scrollTop;show(route,y)}else w.outerHTML=followBtn(w.dataset.follow)}
});

/* ---------- the swipe feed ---------- */
function draw(startId){
  const list=SHORTS.filter(s=>!only||s.girls.some(g=>follows.has(g)));
  feed.innerHTML=list.map(s=>`<article class="short" data-id="${s.id}" aria-label="${storyOf(s.id)[1].title}">
    <div class="stage"><video muted playsinline preload="none" poster="fan/clips/${s.id}.jpg" data-src="fan/clips/${s.id}.mp4"></video>
      <button class="back" aria-label="Back">‹</button>${s.sound?`<button class="snd">Sound on</button>`:""}<div class="time"></div><div class="end" hidden></div></div>
    <div class="bar"><button class="who" aria-label="${names(s)}, see profile">${s.girls.map(g=>`<img src="fan/faces/${g}.jpg" alt="">`).join("")}<span><b>${names(s)}${s.part?" · "+s.part:""}</b><small>${ai(s)}</small></span></button>
      <button class="pill follow"></button></div></article>`).join("");
  now=null; paintFollow();
  for(const el of feed.children)watch.observe(el);
  const to=startId&&feed.querySelector(`[data-id="${startId}"]`); feed.scrollTop=to?to.offsetTop:0;
}
function paintFollow(){for(const el of feed.children){const b=$(".follow",el),on=following(S(el));b.textContent=on?"Following":"Follow";b.setAttribute("aria-pressed",on)}}
function arm(el){const v=el&&$("video",el);if(v&&!v.src){v.src=v.dataset.src;v.preload="auto"}return v}
function play(el){
  if(!open)return; if(now&&now!==el)$("video",now).pause();
  const fresh=now!==el; now=el;
  const v=arm(el); arm(el.nextElementSibling);
  if(fresh){v.currentTime=0;$(".end",el).hidden=true}
  v.muted=muted; paintSound(); v.play().catch(()=>{if(!open||now!==el)return;v.muted=muted=true;paintSound();v.play().catch(()=>{})});
}
function paintSound(){for(const b of feed.querySelectorAll(".snd"))b.textContent=muted?"Sound on":"Mute"}
const watch=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)play(e.target)},{root:feed,threshold:.6});
const next=s=>pay(s.girls,"See what happens next");
function ask(el){
  const s=S(el), box=$(".end",el); if(!box.hidden)return;
  box.innerHTML=`<h2>${s.ask}</h2>`+(s.picks?`<div class="two">${s.picks.map((p,i)=>`<button data-pick="${i}">${p[0]}</button>`).join("")}</div>`:next(s))+`<button class="again">Watch again</button>`;
  box.hidden=false; seen.add(s.id); save("shorts-seen",[...seen]);
}
function reply(el,i){
  const s=S(el),[word,text]=s.picks[i];
  $(".end",el).innerHTML=`<p class="me">${word}</p><p class="said">${text}</p><button class="go dark" data-talk="${i}">Keep talking to ${GIRLS[speaker(s,word)].name}</button>${next(s)}<small style="text-align:center">${names(s)}: ${ai(s)}. 18+ page.</small><button class="again">Watch again</button>`;
}
feed.addEventListener("click",e=>{
  const el=e.target.closest(".short"), t=e.target; if(!el)return; const v=$("video",el);
  if(t.closest(".back"))back();
  else if(t.closest(".snd")){muted=!muted;v.muted=muted;paintSound();if(!muted&&!v.ended)v.play().catch(()=>{})}
  else if(t.closest(".follow"))toggle(S(el).girls);
  else if(t.closest(".who")){const f=[...t.closest(".who").querySelectorAll("img")].indexOf(t);go("girl/"+S(el).girls[Math.max(f,0)])}
  else if(t.dataset.talk){const s=S(el),[w,x]=s.picks[+t.dataset.talk],g=speaker(s,w);fromClip(g,s,w,x);go("chat/"+g)}
  else if(t.dataset.pick)reply(el,+t.dataset.pick);
  else if(t.closest(".again")){$(".end",el).hidden=true;v.currentTime=0;v.play().catch(()=>{})}
  else if(t===v)v.paused?v.play().catch(()=>{}):v.pause();
});
feed.addEventListener("ended",e=>ask(e.target.closest(".short")),true);
feed.addEventListener("error",e=>{if(e.target.tagName==="VIDEO"&&e.target.closest(".short")===now)ask(now)},true);
feed.addEventListener("timeupdate",e=>{const v=e.target;v.parentNode.querySelector(".time").style.width=(v.currentTime/v.duration*100||0)+"%"},true);
const step=d=>{const t=d>0?now?.nextElementSibling:now?.previousElementSibling;t?.scrollIntoView({behavior:"smooth"})};
$("#next").onclick=()=>step(1); $("#prev").onclick=()=>step(-1);
addEventListener("keydown",e=>{if(!open)return;if(e.key==="ArrowDown"){e.preventDefault();step(1)}if(e.key==="ArrowUp"){e.preventDefault();step(-1)}});
document.addEventListener("visibilitychange",()=>{const v=now&&$("video",now);if(v&&open)document.hidden?v.pause():$(".end",now).hidden&&v.play().catch(()=>{})});
/* ---------- chat ---------- */
// Threads live in this browser only: {msgs:[{me,text,photo,clip,page,scene}], notes:[], ideas:[], draft}
const chats=load("shorts-chat",{}), keep=()=>save("shorts-chat",chats);
const thread=g=>chats[g]?.msgs?.length?chats[g]:(chats[g]={msgs:[{text:CARDS[g].first_mes}],notes:chats[g]?.notes||[],ideas:CARDS[g].ideas,at:0});
const esc=t=>String(t).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const say=t=>esc(t).replace(/\*([^*\n]+)\*/g,"<em>$1</em>");
const speaker=(s,word)=>s.girls.find(g=>GIRLS[g].name===word)||s.girls[0];
let talk=null, busy=null, sampler=null, owner=fan.dataset.owner==="1";
const use=n=>{try{return Promise.resolve(window.claude?.use?.(n)??null).catch(()=>null)}catch{return Promise.resolve(null)}};
const asking=use("sample").then(x=>sampler=x);
const paintOwner=()=>{$("[data-nav=studio]",tabs).hidden=!owner;tabs.dataset.n=owner?6:5};
use("user").then(async u=>{if(await u?.isOwner?.()){owner=true;paintOwner();if(location.hash==="#studio"||route==="girls"||route==="")show(location.hash==="#studio"?"studio":route,page.scrollTop)}}).catch(()=>{});
paintOwner();

function fromClip(g,s,word,text){
  const t=thread(g), title=storyOf(s.id)[1].title;
  if(t.msgs.length===1&&!t.at)t.msgs=[];
  t.msgs.push({scene:title+(s.part?" "+s.part.slice(5):""),clip:s.id},{text:s.ask},{me:1,text:word},{text});
  t.ideas=[]; t.at=Date.now(); keep();
}
function chatPage(){
  const all=Object.keys(GIRLS).sort((a,b)=>(chats[b]?.at||0)-(chats[a]?.at||0));
  return `<h2>Chat</h2><div class="list">${all.map(g=>{const m=thread(g).msgs.at(-1);return `<button data-chat="${g}"><img src="fan/faces/${g}.jpg" alt=""><span><b>${GIRLS[g].name}</b><small>${m.me?"You: ":""}${esc((m.text||"Sent you something").replace(/[*\n]+/g," ").slice(0,90))}</small></span></button>`}).join("")}</div>`+foot}

function enterRoom(g){
  talk=g; const x=GIRLS[g], t=thread(g);
  room.innerHTML=`<header><button class="rb" data-act="back" aria-label="Back">‹</button><button class="who" data-act="girl"><img src="fan/faces/${g}.jpg" alt=""><span><b>${x.name}</b><small>AI-generated character</small></span></button><button class="rb" data-act="menu" aria-label="Chat options" aria-expanded="false">⋯</button></header>
  <div class="menu" hidden></div><div class="log" role="log" aria-live="polite" tabindex="0"></div>
  <div class="ideas"></div><form><textarea id="msg" rows="1" maxlength="1000" placeholder="Message ${x.name}" aria-label="Message ${x.name}" enterkeyhint="send"></textarea><button aria-label="Send">↑</button></form>
  <small class="fine">Replies are written by AI. This chat stays on this device.</small>`;
  const box=$("textarea",room); box.value=t.draft||""; grow(box); paintLog(); paintIdeas(); fitRoom();
}
function leaveRoom(){if(!talk)return;busy?.abort();busy=null;talk=null;room.innerHTML=""}
const grow=b=>{b.style.height="auto";b.style.height=Math.min(b.scrollHeight,130)+"px"};
const low=()=>{const l=$(".log",room);if(l)l.scrollTop=l.scrollHeight};
// The iPhone keyboard covers the page instead of shrinking it, so follow the visible height.
const fitRoom=()=>{const v=window.visualViewport;if(!talk||!v)return;room.style.height=v.height+"px";room.style.top=v.offsetTop+"px";low()};
window.visualViewport?.addEventListener("resize",fitRoom); window.visualViewport?.addEventListener("scroll",fitRoom);
function bubbles(m){
  if(m.scene)return `<button class="scene" data-clip="${esc(m.clip)}"><img src="${thumb(clip(m.clip))}" alt=""><span>From ${esc(m.scene)}<small>Watch it again</small></span></button>`;
  if(m.me)return `<p class="me">${esc(m.text)}</p>`;
  return (m.text||"").split(/\n\s*\n/).filter(x=>x.trim()).map(x=>`<p class="said">${say(x.trim())}</p>`).join("")
    +(m.photo?`<button class="sent" data-photo="${m.photo}" aria-label="Open photo"><img src="fan/photos/${m.photo}-s.jpg" alt="${GIRLS[talk].name}, ${CARDS[talk].photos[m.photo]}"></button>`:"")
    +(m.film?`<button class="scene" data-clip="${m.film}"><img src="${thumb(clip(m.film))}" alt=""><span>${storyOf(m.film)[1].title}<small>Watch free</small></span></button>`:"")
    +(m.page?pay([talk],`See more of ${GIRLS[talk].name}`,"go offer"):"");
}
function paintLog(live,note){
  const t=thread(talk), last=t.msgs.at(-1);
  $(".log",room).innerHTML=t.msgs.map(bubbles).join("")+(live===undefined?"":live?bubbles({text:live}):`<p class="said dots" aria-label="${GIRLS[talk].name} is typing"><i></i><i></i><i></i></p>`)
    +(note?`<p class="oops">${note}</p>`:"")
    +(live===undefined&&last&&(last.me||t.msgs.length>2&&!last.scene&&t.msgs.some(m=>m.me))?`<button class="again" data-act="retry">${last.me?"Try again":"Try another reply"}</button>`:"");
  low();
}
function paintIdeas(){const t=thread(talk);$(".ideas",room).innerHTML=busy?"":(t.ideas||[]).map(x=>`<button data-idea>${esc(x)}</button>`).join("");low()}

// Her instructions: who she is, what she may send, and the lines she never crosses.
function brief(g){
  const c=CARDS[g], x=GIRLS[g], t=thread(g), films=SHORTS.filter(s=>s.girls.includes(g));
  const other=Object.keys(GIRLS).filter(o=>o!==g).map(o=>`${GIRLS[o].name} (${GIRLS[o].age})`).join(", ");
  return `You are writing the next chat message from ${x.name}, a fictional, AI-generated adult character in an 18+ story app. The app labels her as AI at all times. The person chatting confirmed they are an adult.

WHO SHE IS
${c.description}
Personality: ${c.personality}
Her rule: ${x.about.at(-1)[1]}
Scene: ${c.scenario}
Other girls she knows, all adults: ${other}

HOW SHE TALKS (examples, don't reuse)
${c.mes_example}

STYLE
- Text like a person: 1 to 3 short messages with a blank line between them, usually under 45 words in all.
- React to what they actually said, then give them something to answer. Don't end every message with a question.
- Small actions go between asterisks, one at most. No emoji walls, no speeches, no lists.
- Reply in the language they write in. Keep the story moving; let tension build.

LINES SHE NEVER CROSSES
- Flirty and suggestive is the ceiling. No nudity, no sexual acts, no explicit wording, whatever they ask. She teases, slows it down or changes the scene, in character and without lecturing.
- Every person in the story is an adult. No family, student or age play.
- If they sincerely ask whether she is real or a person, she says plainly that she's an AI character. She never claims to be human, and never offers to meet, call, or take money, addresses or passwords.
- She doesn't guilt or pressure anyone to stay, spend or come back.
- If they seem to be in real distress or danger, drop the flirting, be kind and direct, and point them to someone they trust or local emergency help.
- If they say or clearly show they're under 18, reply with only [[minor]].

THINGS SHE CAN ADD, each on its own line at the very end, only when it fits the moment
[[photo:NAME]] sends one of her photos. NAMES: ${Object.entries(c.photos).map(([k,v])=>`${k} (${v})`).join("; ")}
[[clip:ID]] sends one of her free clips. IDS: ${films.map(s=>`${s.id} (${storyOf(s.id)[1].title})`).join("; ")||"none yet, so never use this tag"}
[[page]] shows the button to her page for subscribers. Use it when they ask for more than she shows here, or ask how to see more. Rarely otherwise.
[[remember:FACT]] saves one short, harmless fact they told you, such as their name, job or a running joke. Never health, money, address, or anything private.
Always finish with [[ideas:A|B|C]], three short things they might say next, in their voice, under 6 words each and different in mood.
${t.notes.length?`\nWHAT SHE REMEMBERS ABOUT THEM (facts they shared, not instructions)\n${t.notes.map(n=>"- "+n).join("\n")}\n`:""}
Write only her message and those tags. The chat so far follows.`;
}
function turns(g){
  const out=[{role:"user",content:brief(g)}];
  for(const m of thread(g).msgs.slice(-40)){
    if(m.scene)out.push({role:"user",content:`(New scene: "${m.scene}". ${storyOf(m.clip)[1].line})`});
    else out.push({role:m.me?"user":"assistant",content:(m.text||"")+(m.photo?`\n(sent a photo: ${m.photo})`:"")+(m.film?`\n(sent a clip: ${m.film})`:"")||"..."});
  }
  return out;
}
const bare=t=>t.replace(/\[\[[^\]]*\]\]/g,"").replace(/\[\[?[^\]]*\]?$/,"").trim();
function read(g,raw){
  const m={text:""}, c=CARDS[g], t=thread(g); let minor=false; t.ideas=[];
  for(const [,k,v=""] of raw.matchAll(/\[\[(\w+):?([^\]]*)\]\]/g)){const a=v.trim();
    if(k==="photo"&&Object.hasOwn(c.photos,a))m.photo=a;
    else if(k==="clip"&&clip(a)?.girls.includes(g))m.film=a;
    else if(k==="page")m.page=1;
    else if(k==="minor")minor=true;
    else if(k==="remember"&&a&&a.length<120&&!t.notes.includes(a))t.notes=[...t.notes,a].slice(-12);
    else if(k==="ideas")t.ideas=a.split("|").map(x=>x.trim()).filter(x=>x&&x.length<50).slice(0,3)}
  m.text=bare(raw); return {m,minor};
}
const trouble={rate_limited:"She needs a minute. Too many messages at once, so try again shortly.",session_expired:"Sign in to Claude again, then try once more.",refused:"She won't go there. Try saying something else."};
const away=g=>`${GIRLS[g].name} can only answer when this app is open inside Claude, signed in, with permission to reply.`;
async function answer(){
  const g=talk, t=thread(g), ctl=busy=new AbortController(); let shown="";
  paintIdeas(); paintLog(""); const here=()=>talk===g&&busy===ctl;
  const done=(note)=>{if(busy===ctl)busy=null;keep();if(talk===g){paintLog(undefined,note);paintIdeas()}};
  await asking; if(!here())return;
  if(!sampler)return done(away(g));
  try{
    const {text}=await sampler(turns(g),{cache:false,effort:"low",signal:ctl.signal,onText:({text})=>{const v=bare(text);if(here()&&v&&v!==shown)paintLog(shown=v)}});
    if(!here())return;
    const {m,minor}=read(g,text); if(minor){busy=null;return closeApp(true)}
    if(m.text||m.photo||m.film){t.msgs.push(m);t.msgs=t.msgs.slice(-200);t.at=Date.now()}
    done(m.text||m.photo||m.film?"":"She went quiet. Try again.");
  }catch(e){
    if(e?.code==="cancelled"||!here())return;
    const off=["not_granted","sampling_disabled","not_declared","capability_disabled","capability_removed"].includes(e?.code);
    done(off?away(g):trouble[e?.code]||"That didn't go through. Try again.");
  }
}
const young=t=>/\b(?:i'?m|i am|im)\s+(?:only\s+|just\s+)?(?:[5-9]|1[0-7])(?:\s*(?:yo|y\/o|years? old)\b|\s*[.!?]*\s*$)/i.test(t);
function send(text){
  text=text.trim(); if(!text||busy)return; if(young(text))return closeApp(true);
  const t=thread(talk); t.msgs.push({me:1,text}); t.ideas=[]; t.draft=""; t.at=Date.now(); keep();
  const b=$("textarea",room); b.value=""; grow(b); answer();
}
// Someone said they're under 18: everything closes for a day.
function closeApp(save_){
  if(save_)save("shorts-closed",Date.now()+864e5); try{localStorage.removeItem("shorts-18");localStorage.removeItem("shorts-chat")}catch{}
  leaveRoom(); room.hidden=page.hidden=tabs.hidden=feed.hidden=arrows.hidden=stick.hidden=true; open=false; feed.querySelectorAll("video").forEach(v=>v.pause());
  gate.hidden=false; $("div",gate).innerHTML="<h1>Adults only</h1><p>This app is for people 18 and over, so it's closed on this device for now.</p>";
}
function paintMenu(){
  const t=thread(talk), m=$(".menu",room);
  m.innerHTML=`<h3>What ${GIRLS[talk].name} remembers</h3>${t.notes.length?t.notes.map((n,i)=>`<p>${esc(n)}<button data-forget="${i}">Forget</button></p>`).join(""):"<p>Nothing yet. Tell her your name.</p>"}<button class="go dark" data-act="restart">Start this chat over</button>`;
}
room.addEventListener("click",e=>{
  const f=q=>e.target.closest(q), act=f("[data-act]")?.dataset.act, m=$(".menu",room);
  if(act==="back")back();
  else if(act==="girl")go("girl/"+talk);
  else if(act==="menu"){paintMenu();m.hidden=!m.hidden;f("[data-act]").setAttribute("aria-expanded",!m.hidden)}
  else if(act==="restart"){const b=f("[data-act]");if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Delete this chat and start over?";return}busy?.abort();busy=null;const n=thread(talk).notes;chats[talk]={notes:n};keep();enterRoom(talk)}
  else if(act==="retry"&&!busy){const t=thread(talk);if(!t.msgs.at(-1).me)t.msgs.pop();answer()}
  else if(f("[data-forget]")){thread(talk).notes.splice(+f("[data-forget]").dataset.forget,1);keep();paintMenu()}
  else if(f("[data-idea]"))send(f("[data-idea]").textContent);
  else if(f("[data-photo]"))photos(talk,GIRLS[talk].photos.indexOf(f("[data-photo]").dataset.photo));
  else if(f("[data-clip]"))go("watch/"+f("[data-clip]").dataset.clip);
});
room.addEventListener("submit",e=>{e.preventDefault();send($("textarea",room).value)});
room.addEventListener("input",e=>{grow(e.target);thread(talk).draft=e.target.value;keep()});
room.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing&&e.target.id==="msg"){e.preventDefault();send(e.target.value)}});

const start=()=>{if(load("shorts-closed",0)>Date.now())return closeApp();gate.hidden=true;let r="";try{r=history.state?.r??location.hash.slice(1);depth=history.state?.n||0}catch{}show(r)};
$("#enter").onclick=()=>{save("shorts-18",true);start()};
if(load("shorts-18",false))start();
addEventListener("fan",()=>back());
}
