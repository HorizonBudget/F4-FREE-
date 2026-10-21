const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:900,height:1400}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>'+html+'</body></html>');
 const chk=await p.evaluate(()=>{const bad=[];W.forEach(w=>(w.ex||[]).forEach(e=>{if(e&&!M[e[1]])bad.push('move:'+e[1])}));for(const k in M)M[k].f.forEach(f=>{if(!PREP[f])bad.push('pose:'+f)});return bad;});
 console.log('missing',chk);
 await p.screenshot({path:'s_list.png'});
 for(const id of ['riddler-a','panthers-b','marathon-a','specialops']){
  await p.evaluate(i=>{location.hash=i},id); await p.waitForTimeout(700);
  await p.screenshot({path:`s_${id}.png`,fullPage:true});
 }
 console.log('errors',errs); await b.close();
})();
