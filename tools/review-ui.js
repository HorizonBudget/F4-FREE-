/* ---------------- animation review page (built by tools/build-review.py) ---------------- */
// One card per move in M, most-used first. Verdicts and notes are saved in the page's db, collection "reviews",
// doc id = move key: {status:"good"|"fix", note, at}. Claude reads them back to fix the app.
document.title="Animation Review";
const USE={};W.forEach(w=>(w.ex||[]).forEach(e=>{if(!e)return;(USE[e[1]]=USE[e[1]]||[]).push(e[0]);}));
const ALTS=new Set(Object.values(ALT).map(a=>a.alt));  // proposed versions show inside their original's card
const MOVES=Object.keys(M).filter(k=>!ALTS.has(k)).map(k=>{const n=[...new Set(USE[k]||[])];return {k,names:n,count:(USE[k]||[]).length};})
  .sort((a,b)=>b.count-a.count||a.k.localeCompare(b.k));
let rev={}, show=Object.keys(ALT).length?"cmp":"todo", speed=1, paused=false, col=null, figs=[], vis=new Set();
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const root=document.getElementById("app");
try{rev=JSON.parse(localStorage.getItem("anim-review")||"{}")||{};}catch(e){}
function keepLocal(){try{localStorage.setItem("anim-review",JSON.stringify(rev));}catch(e){}}
const busy={};
async function saveRev(k){  // one write at a time per move; a newer edit made meanwhile goes out next
  keepLocal();if(!col)return;
  if(busy[k]){busy[k]=2;return;}busy[k]=1;
  try{await col.doc(k).set({status:rev[k].status||"",note:rev[k].note||"",at:Date.now()});document.getElementById("sync").textContent="Saved";}
  catch(e){document.getElementById("sync").textContent="Couldn't save. Your notes are kept in this browser.";}
  const again=busy[k]===2;busy[k]=0;if(again)saveRev(k);
}
function counts(){let g=0,f=0,c=0;MOVES.forEach(m=>{const s=(rev[m.k]||{}).status;if(s==="good"||s==="alt")g++;else if(s==="fix")f++;if(ALT[m.k]&&!s)c++;});return {g,f,c,t:MOVES.length-g-f};}
function render(){
  figs=[];vis.clear();if(io)io.disconnect();
  const c=counts(), list=MOVES.filter(m=>{const s=(rev[m.k]||{}).status||"";return show==="all"||show==="todo"&&!s||show==="cmp"&&ALT[m.k]&&!s||show===s||show==="good"&&s==="alt";});
  root.innerHTML=`
  <header class="rv-head"><h1>Animation review</h1>
    <p class="rv-sub">${MOVES.length} animations, most-used first. Mark each one, and add a note for anything that looks off: which part, and what it should do instead. Claude reads these and fixes the app.</p>
    <div class="rv-prog"><i style="width:${(100*(c.g+c.f)/MOVES.length).toFixed(1)}%"></i></div>
    <p class="rv-count"><b>${c.g+c.f}</b> of ${MOVES.length} reviewed · ${c.f} need work · <span id="sync">${col?"Saving with the page":"Saving in this browser"}</span></p>
    <div class="rv-bar">
      <div class="seg" role="group" aria-label="Show">${(Object.keys(ALT).length?[["cmp",`Compare (${c.c})`]]:[]).concat([["todo",`To review (${c.t})`],["fix",`Needs work (${c.f})`],["good",`Good (${c.g})`],["all","All"]]).map(([v,l])=>`<button aria-pressed="${show===v}" data-show="${v}">${l}</button>`).join("")}</div>
      <div class="seg" role="group" aria-label="Speed">${[1,.5,.25].map(v=>`<button aria-pressed="${speed===v}" data-speed="${v}">${v===1?"1×":v===.5?"½×":"¼×"}</button>`).join("")}<button id="pp" aria-pressed="${paused}">${paused?"Play":"Pause"}</button></div>
    </div></header>
  <main class="rv-list">${list.length?list.map(m=>{const r=rev[m.k]||{},a=ALT[m.k];return `
    <article class="rv-card ${r.status||""}${a?" cmp":""}" data-k="${m.k}">
      ${a?`<div class="rv-pair"><figure><div class="tile"><canvas data-mk="${m.k}" role="img" aria-label="Current animation"></canvas></div><figcaption>Current</figcaption></figure>
        <figure><div class="tile"><canvas data-mk="${esc(a.alt)}" role="img" aria-label="Proposed animation"></canvas></div><figcaption>Proposed</figcaption></figure></div>`
      :`<div class="tile"><canvas data-mk="${m.k}" role="img" aria-label="${esc(m.names[0]||m.k)} animation"></canvas></div>`}
      <div class="rv-body">
        <h2>${esc(m.names[0]||m.k)}</h2>
        <p class="rv-meta">${m.count?`Used ${m.count}× · `:"Not used in a workout yet · "}<code>${m.k}</code></p>
        ${m.names.length>1?`<p class="rv-also">Also: ${m.names.slice(1,5).map(esc).join(" · ")}${m.names.length>5?` · +${m.names.length-5} more`:""}</p>`:""}
        ${a?`<p class="rv-why"><b>From the lookup:</b> ${esc(a.why)}${a.src?` <a href="${esc(a.src)}" target="_blank" rel="noopener">Source</a>`:""}</p>
        <div class="rv-acts"><button class="good" data-st="good" aria-pressed="${r.status==="good"}">Keep current</button><button class="fix" data-st="alt" aria-pressed="${r.status==="alt"}">Use proposed</button></div>
        <button class="rv-nw" data-st="fix" aria-pressed="${r.status==="fix"}">Neither — needs work</button>`
        :`<div class="rv-acts"><button class="good" data-st="good" aria-pressed="${r.status==="good"}">Looks good</button><button class="fix" data-st="fix" aria-pressed="${r.status==="fix"}">Needs work</button></div>`}
        <label class="rv-lbl" for="n-${m.k}">Note</label>
        <textarea id="n-${m.k}" rows="2" placeholder="e.g. back foot lifts when he stands up">${esc(r.note||"")}</textarea>
      </div>
    </article>`;}).join(""):`<p class="rv-empty">${show==="todo"?"All reviewed. Tell Claude you're done.":"Nothing here yet."}</p>`}</main>`;
  root.querySelectorAll("[data-show]").forEach(b=>b.onclick=()=>{show=b.dataset.show;render();scrollTo(0,0);});
  root.querySelectorAll("[data-speed]").forEach(b=>b.onclick=()=>{speed=+b.dataset.speed;render();});
  document.getElementById("pp").onclick=()=>{paused=!paused;render();};
  root.querySelectorAll(".rv-card").forEach(card=>{const k=card.dataset.k,ta=card.querySelector("textarea");let t=0;
    card.querySelectorAll("[data-st]").forEach(b=>b.onclick=()=>{const r=rev[k]=rev[k]||{};r.status=r.status===b.dataset.st?"":b.dataset.st;
      card.className="rv-card "+(r.status||"")+(ALT[k]?" cmp":"");card.querySelectorAll("[data-st]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.st===r.status));
      if(r.status==="fix")ta.focus();saveRev(k);});
    ta.oninput=()=>{(rev[k]=rev[k]||{}).note=ta.value;clearTimeout(t);t=setTimeout(()=>saveRev(k),700);};
    ta.onblur=()=>{clearTimeout(t);if((rev[k]||{}).note!==undefined)saveRev(k);};
    card.querySelectorAll("canvas").forEach(cv=>{const f=buildFigure(cv,[(MOVES.find(m=>m.k===k).names[0]||k),cv.dataset.mk]);f.el=card;figs.push(f);drawFigure(f,f.mv.d*.5);});});
  io=new IntersectionObserver(es=>es.forEach(en=>figs.filter(x=>x.el===en.target).forEach(f=>en.isIntersecting?vis.add(f):vis.delete(f))),{rootMargin:"100px"});
  new Set(figs.map(f=>f.el)).forEach(el=>io.observe(el));
}
let io=null, clock=0, last=0;
function frame(now){const dt=last?Math.min(.1,(now-last)/1000):0;last=now;if(!paused)clock+=dt*speed;vis.forEach(f=>drawFigure(f,clock));requestAnimationFrame(frame);}
render();requestAnimationFrame(frame);
(async()=>{
  let db=null;try{db=window.claude&&await window.claude.use("db");}catch(e){}
  if(!db)return;
  col=db.collection("reviews");let first=true;
  col.onSnapshot(qs=>{if(qs.metadata&&qs.metadata.hasPendingWrites)return;
    const remote={};qs.docs.forEach(d=>{const x=d.data()||{};remote[d.id]={status:x.status||"",note:x.note||""};});
    if(first){first=false;for(const k in rev)if(!remote[k]&&(rev[k].status||rev[k].note))saveRev(k);}  // upload anything only saved in this browser
    const editing=document.activeElement&&document.activeElement.tagName==="TEXTAREA";
    let changed=false;for(const k in remote){const a=rev[k]||{};if(a.status!==remote[k].status||a.note!==remote[k].note){rev[k]={...a,...remote[k]};changed=true;}}
    keepLocal();if(changed&&!editing){const y=scrollY;render();scrollTo(0,y);}else{const s=document.getElementById("sync");if(s)s.textContent="Saving with the page";}
  },()=>{});
})();
