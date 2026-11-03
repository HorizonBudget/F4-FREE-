const { chromium } = require('playwright');
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage();
 const html=require('fs').readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
 await p.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body>'+html+'</body></html>');
 const out=await p.evaluate(()=>{
  const n=a=>((a%360)+540)%360-180, bad=[];
  for(const k in P){const q=fillPose(P[k]),J=fk3(q);
   // a limb whose lower segment is yawed out of its plane (ya/yl): check the real 3D bend instead of the angles
   const bend=(a,b,c)=>{const u=norm(sub(b,a)),v=norm(sub(c,b));return Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1]+u[2]*v[2])))/DEG;};
   [["ya1","S1","E1","A1","elbow","a1"],["ya2","S2","E2","A2","elbow","a2"],["yl1","H1","K1","F1","knee","l1"],["yl2","H2","K2","F2","knee","l2"]].forEach(([y,a,b,c,n,l])=>{
     if(Math.abs(q[y])<.5)return;q[y+"skip"]=1;const f=bend(J[a],J[b],J[c]);if(f>160)bad.push(k+"."+l+" "+n+" "+f.toFixed(0));});
   [["a1","pa1",1],["a2","pa2",-1]].forEach(([l,pl,side])=>{if(q["y"+l+"skip"])return;const f=n(q[l][1]-q[l][0]); const flex= q[pl]>.5? f*side : f;
     if(flex<-8||flex>160) bad.push(`${k}.${l} elbow ${flex.toFixed(0)}`);});
   [["l1","pl1",1],["l2","pl2",-1]].forEach(([l,pl,side])=>{if(q["y"+l+"skip"])return;const f=n(q[l][1]-q[l][0]); const flex= q[pl]>.5? -f*side : -f;
     if(flex<-8||flex>160) bad.push(`${k}.${l} knee ${flex.toFixed(0)}`);});
  }
  // ground: no joint, head edge, toe or hand tip below the floor in any frame of any move
  for(const m in M){const mv=M[m],cyc=mv.d*mv.f.length;
   for(let i=0;i<200;i++){const s=sample(mv,cyc*i/200),J=fk3(s),W={};for(const j in J)W[j]=add(J[j],[s.ox,s.oy,s.oz]);
    const fwd=rotY([1,0,0],s.yaw),[T1,T2]=toes(s,W),pts=Object.assign({},W,{headEdge:[0,W.head[1]-5.5,0],T1,T2,N1:handTip(W.A1,W.E1,fwd),N2:handTip(W.A2,W.E2,fwd)});
    for(const p in pts)if(pts[p][1]<-.3){bad.push(`${m}@${i} ${p} below floor ${pts[p][1].toFixed(1)}`);break;}}}
  // contact: a foot or hand that is on the floor at both ends of a transition must stay down and not slide
  const SLIDE=/^slide/;
  for(const m in M){const mv=M[m],n=mv.f.length,N=12,flagged=new Set();
   const pts=t=>{const s=sample(mv,t),J=fk3(s),W={};for(const j in J)W[j]=add(J[j],[s.ox,s.oy,s.oz]);
    const fwd=rotY([1,0,0],s.yaw),[T1,T2]=toes(s,W);
    return {foot1:[W.F1,Math.min(W.F1[1],T1[1])],foot2:[W.F2,Math.min(W.F2[1],T2[1])],hand1:[W.A1,handTip(W.A1,W.E1,fwd)[1]],hand2:[W.A2,handTip(W.A2,W.E2,fwd)[1]]};};  // [ankle/wrist, lowest point]
   for(let k=0;k<n;k++){const A=pts(k*mv.d+1e-4),B=pts((k+1)*mv.d-1e-4);
    for(const c in A){if(A[c][1]>1.6||B[c][1]>1.6)continue;const a=A[c][0],b=B[c][0];
     if(Math.hypot(a[0]-b[0],a[2]-b[2])>=6)continue;  // a step to a new spot: lifting is expected
     let up=0,dr=0;
     for(let i=1;i<N;i++){const q=pts((k+i/N)*mv.d)[c];up=Math.max(up,q[1]);dr=Math.max(dr,Math.hypot(q[0][0]-a[0],q[0][2]-a[2]));}
     const key=c+(up>2.6?" lifts":"")+(!SLIDE.test(m)&&dr>3.5?" slides":"");
     if(key!==c&&!flagged.has(key)){flagged.add(key);bad.push(`${m} ${mv.f[k]}->${mv.f[(k+1)%n]} ${key} (up ${up.toFixed(1)}, drift ${dr.toFixed(1)})`);}}}}
  return bad;});
 console.log(out.join('\n')); await b.close();})();
