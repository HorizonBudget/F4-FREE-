const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage();
 const html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>'+html+'</body></html>');
 const out=await p.evaluate(()=>{
  const n=a=>((a%360)+540)%360-180, bad=[];
  for(const k in P){const q=fillPose(P[k]);
   [["a1","pa1",1],["a2","pa2",-1]].forEach(([l,pl,side])=>{const f=n(q[l][1]-q[l][0]); const flex= q[pl]>.5? f*side : f;
     if(flex<-8||flex>160) bad.push(`${k}.${l} elbow ${flex.toFixed(0)}`);});
   [["l1","pl1",1],["l2","pl2",-1]].forEach(([l,pl,side])=>{const f=n(q[l][1]-q[l][0]); const flex= q[pl]>.5? -f*side : -f;
     if(flex<-8||flex>160) bad.push(`${k}.${l} knee ${flex.toFixed(0)}`);});
  }
  // ground: no joint, head edge, toe or hand tip below the floor in any frame of any move
  for(const m in M){const mv=M[m],cyc=mv.d*mv.f.length;
   for(let i=0;i<200;i++){const s=sample(mv,cyc*i/200),J=fk3(s),W={};for(const j in J)W[j]=add(J[j],[s.ox,s.oy,s.oz]);
    const fwd=rotY([1,0,0],s.yaw),[T1,T2]=toes(s,W),pts=Object.assign({},W,{headEdge:[0,W.head[1]-5.5,0],T1,T2,N1:handTip(W.A1,W.E1,fwd),N2:handTip(W.A2,W.E2,fwd)});
    for(const p in pts)if(pts[p][1]<-.3){bad.push(`${m}@${i} ${p} below floor ${pts[p][1].toFixed(1)}`);break;}}}
  return bad;});
 console.log(out.join('\n')); await b.close();})();
