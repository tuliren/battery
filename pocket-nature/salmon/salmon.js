// Salmon for the Redwood Creek page (CITY.salmon). Appended to the terrain engine by build.py in this folder and
// called from the visitor pass, so it shares the camera, the occlusion test and the clock with the boats.
//   routes: fish swimming along a hand-traced line in plot metres. mode "run" goes one way and starts again,
//           mode "loop" circles a closed line. Colour changes from `from` to `to` between the fractions in `turn`.
//   leaps:  places where a salmon jumps a riffle now and then.
//   redds:  spawning pairs holding over a gravel nest, the female turning on her side to dig.
//   nests:  eggs in the gravel, alevins with yolk sacs, and fry darting round them.
// Every fish is drawn at its real length close up and never smaller than a few pixels from far away, so the run
// still reads from the home view (that enlargement is illustrative).
const SALMON=(()=>{
  const C=CITY.salmon;if(!C)return null;
  const prep=p=>{const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return {p,c}};
  const routes=(C.routes||[]).map((r,ri)=>({...r,f:prep(r.mode==='loop'?[...r.path,r.path[0]]:r.path),
    fish:Array.from({length:r.count||6},(_,k)=>({k,u:(k+.5*rnd(ri*9.1+k*1.7))/(r.count||6),lat:(rnd(ri*3.3+k*2.9)-.5)*2,
      ph:rnd(ri+k*.53)*6.283,v:(r.speed||1)*(.82+.36*rnd(ri*5+k)),s:.85+.3*rnd(k*7.7+ri),keep:rnd(ri*1.9+k*4.1)}))}));
  return {routes,leaps:C.leaps||[],redds:C.redds||[],nests:C.nests||[],bears:C.bears||[],markers:C.markers||[],logs:C.logs||[],min:C.minPixels||7};
})();

function salmonWeight(o){const w=o.seasons;if(!w)return 1;return w[SEASON_ID]??w['*']??1}

function drawSalmonRun(ctx,P2,t,hidden){
  if(!SALMON)return;
  const grid=v=>Math.max(0,Math.min(GN-1.001,(v+HALF)/GD));
  const inWater=(x,y)=>bil(WD,grid(x),grid(y))/8*GD;          // metres inside the water's edge (0 on land)
  const level=(x,y)=>visitorLayer.wlAt(x,y);
  const ground=(x,y)=>visitorLayer.zg(x,y);
  const ppm=(x,y,z)=>{const a=P2(x,y,z),b=P2(x+1,y,z),c=P2(x,y+1,z);return (Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-a[0],c[1]-a[1]))/2};
  const water=PALN.water||'#2f7f86';
  const ink='#2b2420';

  // One fish lying in the horizontal plane: head at +u, a forked tail that sways more toward the back.
  function fish(x,y,z,dx,dy,len,o){
    const k=ppm(x,y,z),L=Math.max(len,SALMON.min*(o.minScale||1)/Math.max(k,1e-6)),W=L*(o.girth||.13);
    const [sx,sy]=P2(x,y,z);if(sx<-30||sy<-30||sx>ctx.canvas.width+30||sy>ctx.canvas.height+30)return;
    if(hidden(x,y,z)>1)return;
    const px=-dy,py=dx,roll=o.roll||0,sway=o.sway??.16,ph=o.ph||0;
    const at=(u,v,h=0)=>{const w=Math.sin(ph-u*3.2)*sway*L*(.55-u)*(.55-u);v=v*(1-Math.abs(roll)*.55)+w;
      return P2(x+dx*u*L+px*v,y+dy*u*L+py*v,z+h+roll*v*.6)};
    const prof=[[.5,0],[.47,.5],[.38,.86],[.2,1],[-.02,.95],[-.22,.64],[-.38,.26]];   // a chubby, rounded body
    ctx.save();ctx.globalAlpha=o.alpha??1;
    // tail
    ctx.beginPath();ctx.moveTo(...at(-.36,W*.22));ctx.lineTo(...at(-.52,W*.78));ctx.lineTo(...at(-.46,0));ctx.lineTo(...at(-.52,-W*.78));ctx.lineTo(...at(-.36,-W*.22));ctx.closePath();
    ctx.fillStyle=mix(o.c,ink,.25);ctx.fill();
    // body
    ctx.beginPath();prof.forEach(([u,w],i)=>i?ctx.lineTo(...at(u,w*W)):ctx.moveTo(...at(u,w*W)));
    for(let i=prof.length-1;i>=0;i--)ctx.lineTo(...at(prof[i][0],-prof[i][1]*W));ctx.closePath();
    ctx.fillStyle=o.c;ctx.fill();
    const close=k*L>14;
    ctx.lineWidth=Math.max(.35*UPX,Math.min(1.1*UPX,k*L*.025));ctx.strokeStyle=mix(o.c,ink,.55);ctx.stroke();
    if(close){
      // a darker back, the lateral line and, on a parr or smolt, a row of oval marks
      ctx.beginPath();for(let u=.42;u>=-.36;u-=.06){const q=at(u,W*.05);u>.41?ctx.moveTo(...q):ctx.lineTo(...q)}
      ctx.strokeStyle=o.back||mix(o.c,'#29424a',.45);ctx.lineWidth=Math.max(.5*UPX,W*k*.55);ctx.lineCap='round';ctx.stroke();
      if(o.parr)for(let i=0;i<6;i++){const u=.28-i*.1,q=at(u,W*.55),r=W*k*.22;ctx.beginPath();ctx.ellipse(q[0],q[1],r*1.25,r,0,0,6.283);ctx.fillStyle='rgba(60,70,80,.45)';ctx.fill();
        const q2=at(u,-W*.55);ctx.beginPath();ctx.ellipse(q2[0],q2[1],r*1.25,r,0,0,6.283);ctx.fill()}
      if(o.yolk){const q=at(.12,0,-.01),r=W*k*1.05;ctx.beginPath();ctx.ellipse(q[0],q[1]+r*.3,r*1.3,r,0,0,6.283);ctx.fillStyle='#f39a3d';ctx.fill();ctx.strokeStyle='#b4612c';ctx.lineWidth=.4*UPX;ctx.stroke()}
    }
    if(k*L>9){
      // big round eyes with a highlight: the cartoon face
      for(const side of [1,-1]){
        const e=at(.33,side*W*.5,.01),er=Math.max(.9,W*k*.26);
        ctx.beginPath();ctx.arc(e[0],e[1],er,0,6.283);ctx.fillStyle='#fffdf6';ctx.fill();ctx.lineWidth=Math.max(.3*UPX,er*.18);ctx.strokeStyle=mix(o.c,ink,.6);ctx.stroke();
        ctx.beginPath();ctx.arc(e[0],e[1],er*.58,0,6.283);ctx.fillStyle='#1d1a18';ctx.fill();
        ctx.beginPath();ctx.arc(e[0]-er*.22,e[1]-er*.24,er*.22,0,6.283);ctx.fillStyle='#ffffff';ctx.fill();
      }
    }
    ctx.restore();
  }
  const colourAt=(r,q)=>{if(!r.to)return r.from||'#b9c4c8';const [a,b]=r.turn||[0,1],m=Math.max(0,Math.min(1,(q-a)/((b-a)||1)));return mix(r.from,r.to,m*m*(3-2*m))};
  // fish under water are drawn through it: a little of the water's colour over them, deeper ones fainter
  const submerge=(c,depth)=>mix(c,water,Math.min(.55,.16+depth*.16));

  for(const r of SALMON.routes){
    const len=r.f.c.at(-1),wgt=salmonWeight(r),gap=r.mode==='loop'?0:(r.gap??40);
    for(const F of r.fish){
      if(F.keep>wgt)continue;
      const span=len+gap;let s=((F.u*span+F.v*t)%span+span)%span;
      if(s>len)continue;
      const [x0,y0,dx,dy]=alongRoute(r.f,s);
      let lat=F.lat*(r.spread||3)/2;
      for(let n=0;n<6&&inWater(x0-dy*lat,y0+dx*lat)<(r.edge??.6);n++)lat*=.55;
      const wob=Math.sin(t*.9+F.ph)*(r.wander??.5);
      const x=x0-dy*(lat+wob),y=y0+dx*(lat+wob);
      if(Math.max(Math.abs(x),Math.abs(y))>HALF-2)continue;
      if(inWater(x,y)<.15)continue;
      const wl=level(x,y),bed=ground(x,y),d=Math.max(.05,Math.min(r.depth??.35,(wl-bed)*.5));
      const fade=r.mode==='loop'?1:Math.min(1,s/8,(len-s)/8);
      fish(x,y,wl-d,dx,dy,(r.size||.7)*F.s,{c:submerge(colourAt(r,s/len),d),back:r.back&&submerge(r.back,d),ph:t*(r.beat||7)+F.ph,alpha:.95*fade,parr:r.parr,girth:r.girth??.2,minScale:r.minScale});
    }
  }

  // a salmon leaps the riffle: out of the water, a short arc upstream, a splash where it lands
  for(const [i,L] of SALMON.leaps.entries()){
    if(rnd(i*3.1)>salmonWeight(L))continue;
    const period=L.every||6,q=((t+i*2.3)%period)/1.15;
    const dx=Math.cos(L.a*Math.PI/180),dy=Math.sin(L.a*Math.PI/180),reach=L.reach||1.6,wl=level(L.x,L.y);
    // from the pool below to the water above: the arc climbs the falls
    const z0=level(L.x-dx*reach*.5,L.y-dy*reach*.5),z1=level(L.x+dx*reach*.5,L.y+dy*reach*.5);
    if(q<1){
      const along=(q-.5)*reach,h=Math.sin(Math.PI*q)*(L.h||.9)+z0+(z1-z0)*q*q*(3-2*q);
      const x=L.x+dx*along,y=L.y+dy*along;
      fish(x,y,h,dx,dy,L.size||.75,{c:L.c||'#d4473b',ph:t*12,sway:.25,roll:.35*Math.cos(Math.PI*q),alpha:1});
    }
    if(q<1.6){
      for(const [j,end] of [[0,-.5],[1,.5]].entries()){
        const age=q-(j?1:0);if(age<0||age>.6)continue;
        const x=L.x+dx*end*reach,y=L.y+dy*end*reach,zz=end<0?z0:z1,[sx,sy]=P2(x,y,zz),k=ppm(x,y,zz);
        const rr=Math.max(2.5,k*(.25+age*.9));ctx.save();ctx.globalAlpha=(1-age/.6)*.8;ctx.strokeStyle='#f4fbf8';ctx.lineWidth=Math.max(.6*UPX,k*.06);
        ctx.beginPath();ctx.ellipse(sx,sy,rr,rr*.45,0,0,6.283);ctx.stroke();ctx.restore();
      }
    }
  }

  // spawning pairs over their redds: the female digs (turns on her side, a puff of silt), the male holds beside her
  for(const [i,R] of SALMON.redds.entries()){
    if(rnd(i*5.3+.2)>salmonWeight(R))continue;
    const a=R.a*Math.PI/180,dx=Math.cos(a),dy=Math.sin(a),px=-dy,py=dx,wl=level(R.x,R.y),bed=ground(R.x,R.y);
    const d=Math.max(.08,Math.min(.3,(wl-bed)*.55)),z=wl-d;
    const cyc=(t*.45+i*1.7)%4,dig=cyc<.9?Math.sin(Math.PI*cyc/.9):0;
    // the redd itself: a pale oval of turned gravel
    const [gx,gy]=P2(R.x,R.y,bed+.02),k=ppm(R.x,R.y,bed);
    ctx.save();ctx.globalAlpha=.55;ctx.fillStyle='#d9c9a3';ctx.beginPath();ctx.ellipse(gx,gy,Math.max(3,k*1.1),Math.max(1.6,k*.55),0,0,6.283);ctx.fill();ctx.restore();
    if(dig>.05){const [sx,sy]=P2(R.x-dx*.4,R.y-dy*.4,z);ctx.save();ctx.globalAlpha=.35*dig;ctx.fillStyle='#b49a72';ctx.beginPath();ctx.ellipse(sx,sy,Math.max(3,k*(.6+dig*.6)),Math.max(1.5,k*(.3+dig*.3)),0,0,6.283);ctx.fill();ctx.restore()}
    const hold=Math.sin(t*.7+i)*.12;
    fish(R.x+dx*hold,R.y+dy*hold,z,dx,dy,.72,{c:submerge(R.female||'#9c3f3a',d),ph:t*(4+dig*9)+i,roll:dig*.9,sway:.12+dig*.2});
    fish(R.x+px*.42-dx*.2+dx*hold,R.y+py*.42-dy*.2+dy*hold,z,dx,dy,.8,{c:submerge(R.male||'#7d2c2f',d),ph:t*4+i+1.3,sway:.1,girth:.15});
  }

  // eggs in the gravel, alevins with their yolk sacs, fry darting over them
  for(const [i,N] of SALMON.nests.entries()){
    const wl=level(N.x,N.y);
    const eggs=Math.round((N.eggs??14)*salmonWeight({seasons:N.eggSeasons})),alevins=Math.round((N.alevins??6)*salmonWeight({seasons:N.alevinSeasons})),fry=Math.round((N.fry??8)*salmonWeight({seasons:N.frySeasons}));
    for(let e=0;e<eggs;e++){
      const ang=rnd(i*31+e*1.3)*6.283,rr=Math.sqrt(rnd(i*17+e*2.7))*(N.r||1.2),x=N.x+Math.cos(ang)*rr,y=N.y+Math.sin(ang)*rr;
      if(inWater(x,y)<.1)continue;const z=ground(x,y)+.02,[sx,sy]=P2(x,y,z),k=ppm(x,y,z);if(hidden(x,y,z)>1)continue;
      const wob=Math.sin(t*3+e)*Math.max(0,Math.sin(t*.5+e*.7))*.6;
      ctx.beginPath();ctx.arc(sx+wob,sy,Math.max(1.4,k*(N.egg||.11)),0,6.283);ctx.fillStyle=submerge('#f7a34b',.2);ctx.fill();ctx.lineWidth=.35*UPX;ctx.strokeStyle='#b9632f';ctx.stroke();
    }
    for(let e=0;e<alevins;e++){
      const ang=rnd(i*13+e*3.1)*6.283,rr=Math.sqrt(rnd(i*7+e*5.3))*(N.r||1.2),x=N.x+Math.cos(ang)*rr,y=N.y+Math.sin(ang)*rr;
      if(inWater(x,y)<.1)continue;const h=ang+Math.sin(t*1.3+e)*.5;
      fish(x,y,ground(x,y)+.04,Math.cos(h),Math.sin(h),N.alevin||.3,{c:submerge('#ead2ae',.15),ph:t*9+e,sway:.35,yolk:true,girth:.2,minScale:.45});
    }
    for(let e=0;e<fry;e++){
      const base=rnd(i*3+e*7.7)*6.283,dash=Math.floor(t*.6+rnd(e*1.9)*3),hop=rnd(dash*1.37+e*2.1)*6.283,step=(t*.6+rnd(e*1.9)*3)%1;
      const r0=(N.fryReach||3)*(.4+.6*rnd(e*4.4+dash)),x=N.x+Math.cos(base+hop*.3)*r0+Math.cos(hop)*step*.6,y=N.y+Math.sin(base+hop*.3)*r0+Math.sin(hop)*step*.6;
      if(inWater(x,y)<.15)continue;const z=wl-.12;
      fish(x,y,z,Math.cos(hop),Math.sin(hop),N.fryLen||.36,{c:submerge('#9fb889',.15),ph:t*14+e,sway:.3,parr:true,minScale:.5});
    }
  }

  // ---- props drawn upright, like the engine's figures: a size in metres, never fewer than `min` pixels tall
  function upright(x,y,z,h,min){const b=P2(x,y,z),t=P2(x,y,z+h),H=Math.max(min,b[1]-t[1]);return {b,H}}
  // logs lying in the water: young salmon hide under them
  for(const G of SALMON.logs){
    const a=G.a*Math.PI/180,dx=Math.cos(a)*G.len/2,dy=Math.sin(a)*G.len/2,wl=level(G.x,G.y);
    if(hidden(G.x,G.y,wl)>1)continue;
    const p=P2(G.x-dx,G.y-dy,wl+.15),q=P2(G.x+dx,G.y+dy,wl+.15),w=Math.max(3,ppm(G.x,G.y,wl)*.7);
    ctx.save();ctx.lineCap='round';ctx.strokeStyle='#5b3d27';ctx.lineWidth=w+1.4*UPX;ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q);ctx.stroke();
    ctx.strokeStyle='#8a5f3c';ctx.lineWidth=w;ctx.stroke();ctx.strokeStyle='#a87b52';ctx.lineWidth=w*.3;ctx.beginPath();ctx.moveTo(p[0],p[1]-w*.18);ctx.lineTo(q[0],q[1]-w*.18);ctx.stroke();
    ctx.fillStyle='#d9b98c';ctx.beginPath();ctx.ellipse(q[0],q[1],w*.42,w*.5,0,0,6.283);ctx.fill();ctx.restore();
  }
  // a round brown bear sitting on the bank, watching the falls; its head follows the leaping fish
  for(const [i,B] of SALMON.bears.entries()){
    if(rnd(i+.37)>salmonWeight(B))continue;
    const z=ground(B.x,B.y);if(hidden(B.x,B.y,z+1)>1)continue;
    const {b,H}=upright(B.x,B.y,z,1.9,22),[x,y]=b,u=H/10,bob=Math.sin(t*1.3)*u*.25,look=Math.sin(t*.8)*u*.6;
    const fur='#7b4f2e',dark='#4f3220',light='#c99a6a';
    const blob=(cx,cy,rx,ry,c)=>{ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,6.283);ctx.fillStyle=c;ctx.fill();ctx.lineWidth=Math.max(.6*UPX,u*.22);ctx.strokeStyle=dark;ctx.stroke()};
    ctx.save();ctx.globalAlpha=.25;ctx.fillStyle='#2b2420';ctx.beginPath();ctx.ellipse(x,y,u*4.6,u*1.3,0,0,6.283);ctx.fill();ctx.restore();
    blob(x,y-u*3,u*4.2,u*3.6,fur);                                   // body
    blob(x-u*2.4,y-u*.4,u*1.4,u*.9,fur);blob(x+u*2.4,y-u*.4,u*1.4,u*.9,fur);   // feet
    blob(x,y-u*2.4,u*2.3,u*2,light);                                 // tummy
    const hx=x+look,hy=y-u*7.2+bob;
    blob(hx-u*2,hy-u*2,u*1,u*1,fur);blob(hx+u*2,hy-u*2,u*1,u*1,fur);  // ears
    blob(hx,hy,u*2.7,u*2.4,fur);                                     // head
    blob(hx+look*.3,hy+u*.9,u*1.3,u*.95,light);                      // muzzle
    ctx.fillStyle='#1d1a18';
    for(const s of [-1,1]){ctx.beginPath();ctx.arc(hx+s*u*1.05+look*.3,hy-u*.5,u*.32,0,6.283);ctx.fill()}
    ctx.beginPath();ctx.ellipse(hx+look*.3,hy+u*.55,u*.45,u*.3,0,0,6.283);ctx.fill();
    ctx.fillStyle='rgba(240,140,140,.55)';for(const s of [-1,1]){ctx.beginPath();ctx.arc(hx+s*u*1.75,hy+u*.45,u*.42,0,6.283);ctx.fill()}
  }
  // the stop markers: a red-and-white buoy bobbing on the water, or a wooden signpost on land, each with its number
  for(const M of SALMON.markers){
    const water=M.kind==='buoy',z=water?level(M.x,M.y)+Math.sin(t*1.6+M.n)*.12:ground(M.x,M.y);
    if(hidden(M.x,M.y,z+1)>1)continue;
    const {b,H}=upright(M.x,M.y,z,water?2.2:2.6,water?26:30),[x,y]=b,u=H/10;
    ctx.save();ctx.lineWidth=Math.max(.7*UPX,u*.25);ctx.strokeStyle=ink;
    if(water){
      const tilt=Math.sin(t*1.2+M.n)*.08;ctx.translate(x,y);ctx.rotate(tilt);
      ctx.globalAlpha=.5;ctx.strokeStyle='#f4fbf8';ctx.beginPath();ctx.ellipse(0,0,u*4.2,u*1.2,0,0,6.283);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle=ink;
      ctx.beginPath();ctx.moveTo(-u*3,-u*.5);ctx.quadraticCurveTo(-u*3.4,-u*6,0,-u*7.4);ctx.quadraticCurveTo(u*3.4,-u*6,u*3,-u*.5);ctx.quadraticCurveTo(0,u*1,-u*3,-u*.5);ctx.closePath();
      ctx.fillStyle='#e0483b';ctx.fill();ctx.stroke();
      ctx.save();ctx.clip();ctx.fillStyle='#fbf3e4';ctx.fillRect(-u*4,-u*4.6,u*8,u*1.9);ctx.restore();
      ctx.beginPath();ctx.moveTo(0,-u*7.4);ctx.lineTo(0,-u*9.4);ctx.stroke();ctx.beginPath();ctx.arc(0,-u*9.6,u*.6,0,6.283);ctx.fillStyle='#ffd25a';ctx.fill();ctx.stroke();
      ctx.fillStyle='#fffdf6';ctx.beginPath();ctx.arc(0,-u*2.1,u*1.55,0,6.283);ctx.fill();ctx.stroke();
      ctx.fillStyle='#2b2420';ctx.font=`700 ${u*2.1}px Georgia, serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(M.n,0,-u*2.0);
    }else{
      ctx.fillStyle='#8a5f3c';ctx.fillRect(x-u*.45,y-u*7,u*.9,u*7);ctx.strokeRect(x-u*.45,y-u*7,u*.9,u*7);
      ctx.beginPath();ctx.arc(x,y-u*7.6,u*2.4,0,6.283);ctx.fillStyle='#f6e7c6';ctx.fill();ctx.lineWidth=Math.max(.9*UPX,u*.38);ctx.strokeStyle='#8a5f3c';ctx.stroke();
      ctx.lineWidth=Math.max(.5*UPX,u*.16);ctx.strokeStyle=ink;ctx.beginPath();ctx.arc(x,y-u*7.6,u*2.62,0,6.283);ctx.stroke();
      ctx.fillStyle='#c8392f';ctx.font=`700 ${u*2.8}px Georgia, serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(M.n,x,y-u*7.45);
    }
    ctx.restore();
  }
}
