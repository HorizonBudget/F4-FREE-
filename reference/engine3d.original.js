/* 3D skeleton: x = forward, y = up, z = the figure's near side. Drawn in a fixed three-quarter (isometric-style) camera. */
const CAM={yaw:-35,pitch:17}, GY=84;
const cY=Math.cos(CAM.yaw*DEG), sY=Math.sin(CAM.yaw*DEG), cP=Math.cos(CAM.pitch*DEG), sP=Math.sin(CAM.pitch*DEG);
function proj(p){const x1=p[0]*cY+p[2]*sY, z1=-p[0]*sY+p[2]*cY; return [x1,-(p[1]*cP-z1*sP),z1*cP+p[1]*sP];}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const norm=a=>{const L=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/L,a[1]/L,a[2]/L];};
const mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const rotY=(v,deg)=>{const c=Math.cos(deg*DEG),s=Math.sin(deg*DEG);return [v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c];};
// angle a: 0 = down, 90 = forward (sagittal) or outward to the side (frontal); pl blends the two planes
function vdir(a,pl){const s=Math.sin(a*DEG),c=Math.cos(a*DEG);return norm([s*(1-pl),-c,s*pl]);}
function fk3(p){
  const r=p.r||0, neck=mul(vdir(p.t,p.v),24), head=add(neck,mul(vdir(p.t+(p.hd||0),p.v),8.5));
  const sm=mul(neck,.94), lat=rotY([0,0,1],r);
  const S1=add(sm,mul(lat,6)), S2=add(sm,mul(lat,-6)), H1=[0,0,4], H2=[0,0,-4];
  const limb=(base,ang,pl,rot,a,b)=>{const e=add(base,mul(rotY(vdir(ang[0],pl),rot),a));return [e,add(e,mul(rotY(vdir(ang[1],pl),rot),b))];};
  const [E1,A1]=limb(S1,p.a1,p.pa1,r,13,12),[E2,A2]=limb(S2,p.a2,p.pa2,r,13,12);
  const [K1,F1]=limb(H1,p.l1,p.pl1,0,17,17),[K2,F2]=limb(H2,p.l2,p.pl2,0,17,17);
  const J={hip:[0,0,0],H1,H2,neck,head,sm,S1,S2,E1,A1,E2,A2,K1,F1,K2,F2};
  if(p.yaw)for(const k in J)J[k]=rotY(J[k],p.yaw);
  return J;
}
function fillPose(p){
  const q=Object.assign({},p); q.v=q.v||0;
  ["pa1","pa2","pl1","pl2"].forEach(k=>{if(q[k]===undefined)q[k]=q.v;});
  q.r=q.r||0;q.yaw=q.yaw||0;q.hd=q.hd||0;q.dz=q.dz||0;q.dx=q.dx||0;
  if(q.v===1&&q.dx){q.dz=q.dx;q.dx=0;}
  return q;
}
function prep(p){
  const q=fillPose(p), J=fk3(q); let off;
  if(q.fixed) off=[q.fixed[0],q.fixed[1],0];
  else{let minY=J.head[1]-5.5;for(const k in J)minY=Math.min(minY,J[k][1]);off=[q.dx,-minY+.8+(q.lift||0),q.dz];}
  let mn=Infinity,mx=-Infinity;
  for(const k in J){const s=proj([J[k][0],J[k][1]+off[1],J[k][2]]);mn=Math.min(mn,s[0]);mx=Math.max(mx,s[0]);}
  q.ox=off[0];q.oy=off[1];q.oz=off[2];q.sc=50-(mn+mx)/2;
  return q;
}
const PREP={}; for(const k in P) PREP[k]=prep(P[k]);
const lerp=(a,b,t)=>a+(b-a)*t;
const BK=["t","hd","v","r","yaw","pa1","pa2","pl1","pl2","ox","oy","oz","sc"];
function blend(A,Bp,t){
  const r={}; BK.forEach(k=>r[k]=lerp(A[k],Bp[k],t));
  ["a1","a2","l1","l2"].forEach(k=>r[k]=[lerp(A[k][0],Bp[k][0],t),lerp(A[k][1],Bp[k][1],t)]);
  return r;
}
const ease=x=>{x=Math.min(1,Math.max(0,(x-.08)/.84));return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;};
function sample(mv,time){
  const fr=mv.f,n=fr.length,tt=time/mv.d,i=Math.floor(tt)%n,f=tt-Math.floor(tt);
  return blend(PREP[fr[i]],PREP[fr[(i+1)%n]],ease(f));
}

/* ---------------- props & scenes ---------------- */
function propOf(name,move){
  const n=name.toLowerCase();
  if(/activation band bear row/.test(n)) return {k:"band",single:false,anchor:"floor"};
  if(/dumbbell|^db /.test(n)) return {k:"db",single:/single|suitcase|snatch|goblet/.test(n)};
  if(/kettlebell|\bkb\b/.test(n)) return {k:"kb",single:!/double|farmers/.test(n)};
  if(/power band/.test(n)) return {k:"band",single:false,anchor:/seated/.test(n)?"feet":/chest/.test(n)?"behind":"foot"};
  if(/activation band/.test(n)) return {k:"mini"};
  if(/revo/.test(n)) return {k:"bar"};
  if(/deadball|medicine ball/.test(n)) return {k:"ball"};
  if(/weighted trophy/.test(n)) return {k:"db",single:true};
  return null;
}
function sceneOf(name,move){
  const n=name.toLowerCase(), s=M[move].scene;
  if(s) return s;
  if(/ladder/.test(n)) return "ladder";
  if(/cone/.test(n)) return "cones";
  if(/slides/.test(n)) return "slides";
  return null;
}
const EQUIP={db:"Dumbbells",kb:"Kettlebell",band:"Power band",mini:"Activation band",bar:"Revo bar",ball:"Deadball / med ball",bike:"Bike erg",rower:"Row erg",ski:"Ski erg",ladder:"Agility ladder",cones:"Cones",slides:"Slides"};
const INK="#1b1d2e", FAR="#8d92ad", MACH="#b6bacb", IRON="#2b2d3a";
const SC={
  bike:{center:[12,22,0],lines:[[[-12,34,0],[2,34,0],3],[[-5,33,0],[7,12,0],2.4],[[7,12,0],[28,18,0],2.4],[[22,24,0],[25,46,0],2.4],[[25,46,-7],[25,46,7],2.4],[[7,12,0],[0,0,0],2.4],[[28,18,0],[32,0,0],2.4],[[-8,0,0],[40,0,0],2.4],[[-8,0,-8],[-8,0,8],2.4],[[40,0,-8],[40,0,8],2.4]],circles:[[[28,18,0],12,2.4],[[7,12,0],7,1.1]]},
  rower:{center:[2,14,0],lines:[[[-38,4,-3],[42,4,-3],2],[[-38,4,3],[42,4,3],2],[[-32,4,0],[-32,0,0],2],[[36,4,0],[36,0,0],2],[[-32,0,-8],[-32,0,8],2],[[36,0,-8],[36,0,8],2],[[28,4,-5],[30,18,-5],2],[[28,4,5],[30,18,5],2]],circles:[[[40,20,0],8,2.4]]},
  ski:{center:[8,36,0],lines:[[[26,0,0],[26,72,0],4],[[14,0,0],[40,0,0],2.4],[[26,0,-10],[26,0,10],2.4]],circles:[[[26,70,0],3,0]]},
  ladder:(()=>{const L=[[[-50,0,-7],[50,0,-7],1.3],[[-50,0,7],[50,0,7],1.3]];for(let x=-45;x<=45;x+=10)L.push([[x,0,-7],[x,0,7],1.3]);return {col:"#e0a526",lines:L,circles:[]};})()
};

function buildFigure(cv,ex){
  const [name,move]=ex, mv=M[move], prop=propOf(name,move), scene=sceneOf(name,move);
  const lateral=mv.f.filter(f=>PREP[f].v>.5).length>mv.f.length/2;
  const fig={cv,ctx:cv.getContext("2d"),mv,prop,scene,scFixed:null,cones:null};
  if(scene==="bike"||scene==="rower"||scene==="ski") fig.scFixed=50-proj(SC[scene].center)[0];
  if(scene==="cones") fig.cones=lateral?[[0,0,32],[0,0,-32]]:[[38,0,0],[-38,0,0]];
  sizeCanvas(fig);
  return fig;
}
function sizeCanvas(fig){
  const dpr=Math.min(window.devicePixelRatio||1,2), w=Math.max(80,Math.round(fig.cv.clientWidth*dpr));
  fig.cv.width=w; fig.cv.height=w;
}
function drawFigure(fig,time){
  const {ctx,cv}=fig, s=sample(fig.mv,time), J=fk3(s), off=[s.ox,s.oy,s.oz];
  const sc=fig.scFixed!=null?fig.scFixed:s.sc;
  const P2=p=>{const q=proj(p);return [q[0]+sc,q[1]+GY,q[2]];};
  const W={},S={};for(const k in J){W[k]=add(J[k],off);S[k]=P2(W[k]);}
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height);
  const k=cv.width/104; ctx.setTransform(k,0,0,k,2*k,8*k); ctx.lineCap="round"; ctx.lineJoin="round";
  const line=(a,b,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();};
  const flat=(c,r,col)=>{const g=P2(c);ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(g[0],g[1],r,r*sP*1.7,0,0,7);ctx.fill();};
  // floor: shadow, scene, sliders
  flat([W.hip[0],0,W.hip[2]],16,"rgba(27,29,46,.07)");
  const scn=SC[fig.scene];
  if(scn){
    scn.lines.forEach(([a,b,w])=>line(P2(a),P2(b),scn.col||MACH,w));
    scn.circles.forEach(([c,r,w])=>{ctx.beginPath();for(let i=0;i<=24;i++){const a=i/24*Math.PI*2,q=P2([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a),c[2]]);i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]);}
      if(w){ctx.strokeStyle=MACH;ctx.lineWidth=w;ctx.stroke();}else{ctx.fillStyle=MACH;ctx.fill();}});
  }
  if(fig.cones) fig.cones.forEach(c=>{const b=P2(c),a=P2(add(c,[0,8,0]));ctx.fillStyle="#f28c28";ctx.beginPath();ctx.moveTo(b[0]-4,b[1]);ctx.lineTo(a[0],a[1]);ctx.lineTo(b[0]+4,b[1]);ctx.closePath();ctx.fill();});
  if(fig.scene==="slides"){flat([W.F1[0],0,W.F1[2]],4.5,"#5a7bd8");flat([W.F2[0],0,W.F2[2]],4.5,"#5a7bd8");}
  // depth-sorted body and props
  const items=[];
  const seg=(a,b,c,w,dd)=>items.push({d:(a[2]+b[2])/2+(dd||0),f:()=>line(a,b,c,w)});
  const dot=(a,r,c,stroke,dd)=>items.push({d:a[2]+(dd||0),f:()=>{ctx.beginPath();ctx.arc(a[0],a[1],r,0,7);if(stroke){ctx.strokeStyle=c;ctx.lineWidth=stroke;ctx.stroke();}else{ctx.fillStyle=c;ctx.fill();}}});
  const fwd=rotY([1,0,0],s.yaw), lat=rotY([0,0,1],s.r+s.yaw);
  const toe=(F,K,c)=>{const sh=norm(sub(F,K));let t=sub(fwd,mul(sh,fwd[0]*sh[0]+fwd[1]*sh[1]+fwd[2]*sh[2]));if(Math.hypot(...t)<.2)t=[0,1,0];seg(P2(F),P2(add(F,mul(norm(t),4.5))),c,3);};
  seg(S.H2,S.K2,FAR,3.3);seg(S.K2,S.F2,FAR,3.3);toe(W.F2,W.K2,FAR);
  seg(S.H1,S.K1,INK,3.5);seg(S.K1,S.F1,INK,3.5);toe(W.F1,W.K1,INK);
  seg(S.H1,S.H2,INK,3);seg(S.hip,S.neck,INK,4,.01);seg(S.S1,S.S2,INK,3);
  seg(S.S2,S.E2,FAR,3.1);seg(S.E2,S.A2,FAR,3.1);
  seg(S.S1,S.E1,INK,3.3);seg(S.E1,S.A1,INK,3.3);
  dot(S.head,5.6,INK,0,.5);
  const u1=norm(sub(W.A1,W.E1)), u2=norm(sub(W.A2,W.E2)), mid=mix3(W.A1,W.A2,.5);
  const pr=fig.prop;
  if(pr){
    const hands=pr.single?[[W.A1,u1]]:[[W.A1,u1],[W.A2,u2]];
    if(pr.k==="db") hands.forEach(([h])=>{const a=P2(add(h,mul(lat,4.6))),b=P2(add(h,mul(lat,-4.6))),hh=P2(h);
      items.push({d:hh[2]+.3,f:()=>{line(a,b,"#3a3d4f",1.8);[a,b].forEach(q=>{ctx.fillStyle=IRON;ctx.beginPath();ctx.arc(q[0],q[1],2.7,0,7);ctx.fill();});}});});
    if(pr.k==="kb") hands.forEach(([h,u])=>{dot(P2(add(h,mul(u,5))),4.4,IRON,0,.3);dot(P2(add(h,mul(u,1.2))),2,IRON,1.3,.4);});
    if(pr.k==="bar"){const ax=Math.hypot(...sub(W.A1,W.A2))>3?norm(sub(W.A1,W.A2)):lat;seg(P2(add(mid,mul(ax,15))),P2(add(mid,mul(ax,-15))),"#6a6e82",2.6,.4);}
    if(pr.k==="ball") dot(P2(add(mid,mul(u1,3.5))),5.2,"#3b4a8c",0,.6);
    if(pr.k==="band"){
      const anc=i=>pr.anchor==="feet"?add(mix3(W.F1,W.F2,.5),mul(fwd,4)):pr.anchor==="behind"?sub(W.sm,mul(fwd,16)):pr.anchor==="floor"?[W.sm[0],0,W.sm[2]]:(i===1?W.F1:W.F2);
      seg(P2(anc(1)),S.A1,"#e5484d",1.6,.2);if(!pr.single)seg(P2(anc(2)),S.A2,"#e5484d",1.6,.2);
    }
    if(pr.k==="mini") seg(P2(mix3(W.H1,W.K1,.8)),P2(mix3(W.H2,W.K2,.8)),"#ff7a59",2.4,.6);
  }
  if(fig.scene==="ski"){seg(P2([26,70,3]),S.A1,"#7d8196",1);seg(P2([26,70,-3]),S.A2,"#7d8196",1);}
  if(fig.scene==="rower"){
    seg(P2([36,20,0]),P2(mid),"#7d8196",1);
    const c=[[-5,-3,-4],[5,-3,-4],[5,-3,4],[-5,-3,4]].map(o=>P2(add(W.hip,o)));
    items.push({d:S.hip[2]-6,f:()=>{ctx.fillStyle=MACH;ctx.beginPath();c.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fill();}});
  }
  items.sort((a,b)=>a.d-b.d).forEach(i=>i.f());
}

