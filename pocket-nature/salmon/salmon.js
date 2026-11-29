// Salmon for the Redwood Creek page (CITY.salmon). Appended to the terrain engine by build.py in this folder and
// called from the visitor pass, so it shares the camera, the occlusion test and the clock with the boats.
//   routes: fish swimming along a hand-traced line in plot metres. mode "run" goes one way and starts again,
//           mode "loop" circles a closed line. Colour changes from `from` to `to` between the fractions in `turn`.
//   leaps:  places where a salmon jumps a riffle now and then.
//   redds:  spawning pairs holding over a gravel nest, the female turning on her side to dig.
//   nests:  eggs in the gravel, alevins with yolk sacs, and fry darting round them.
// Every fish is drawn at its real length close up and never smaller than a few pixels from far away, so the run
// still reads from the home view (that enlargement is illustrative).
var SALMON_BIRDS=false;   // set for each frame from the page's Birds toggle (off by default)
// grab and drop: the page sends SALMON_STATE with each frame ({drag, gone, back}); each frame reports where every
// animal was drawn (SALMON_HITS, in frame pixels) and, while one is being dragged, the ground under the pointer
// (SALMON_DRAG_AT), so the page can pick an animal and decide what happens when it is dropped
var SALMON_STATE=null,SALMON_HITS=null,SALMON_DRAG_AT=null;
const SALMON=(()=>{
  const C=CITY.salmon;if(!C)return null;
  const prep=p=>{const c=[0];for(let i=1;i<p.length;i++)c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return {p,c}};
  const routes=(C.routes||[]).map((r,ri)=>({...r,f:prep(r.mode==='loop'?[...r.path,r.path[0]]:r.path),
    fish:Array.from({length:r.count||6},(_,k)=>({k,u:(k+.5*rnd(ri*9.1+k*1.7))/(r.count||6),lat:(rnd(ri*3.3+k*2.9)-.5)*2,
      ph:rnd(ri+k*.53)*6.283,v:(r.speed||1)*(.82+.36*rnd(ri*5+k)),s:.85+.3*rnd(k*7.7+ri),keep:rnd(ri*1.9+k*4.1)}))}));
  return {routes,leaps:C.leaps||[],redds:C.redds||[],nests:C.nests||[],bears:C.bears||[],markers:C.markers||[],logs:C.logs||[],birds:C.birds||[],herons:C.herons||[],min:C.minPixels||7};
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
  const ST=SALMON_STATE||{},gone=new Set(ST.gone||[]),drag=ST.drag||null,back=new Map((ST.back||[]).map(b=>[b.id,b]));
  SALMON_HITS={w:ctx.canvas.width,h:ctx.canvas.height,list:[]};
  // the drawing has a scale on its context: hits go out in frame pixels, the pointer comes back through the inverse
  const M=ctx.getTransform(),MI=M.inverse(),sc=Math.hypot(M.a,M.b)||1;
  const hit=(id,kind,x,y,r,look)=>SALMON_HITS.list.push({id,kind,x:Math.round(M.a*x+M.c*y+M.e),y:Math.round(M.b*x+M.d*y+M.f),r:Math.round(r*sc),look});
  const held=id=>!!drag&&drag.id===id;
  const ease=q=>q*q*(3-2*q);
  // the ground or water under a point of the frame: the projection is flat for a given height, so solve it, then
  // settle on the height found there
  function under(fx,fy){let x=0,y=0,z=0;
    for(let n=0;n<4;n++){const a=P2(0,0,z),b=P2(1,0,z),c=P2(0,1,z),ax=b[0]-a[0],ay=b[1]-a[1],bx=c[0]-a[0],by=c[1]-a[1],det=ax*by-ay*bx||1e-9,px=fx-a[0],py=fy-a[1];
      x=Math.max(-HALF+1,Math.min(HALF-1,(px*by-py*bx)/det));y=Math.max(-HALF+1,Math.min(HALF-1,(ax*py-ay*px)/det));z=Math.max(level(x,y),ground(x,y))}
    return [x,y,z]}
  if(drag){const fx=MI.a*drag.fx+MI.c*drag.fy+MI.e,fy=MI.b*drag.fx+MI.d*drag.fy+MI.f,[x,y,z]=under(fx,fy);SALMON_DRAG_AT={id:drag.id,x,y,z,water:inWater(x,y)>.4}}

  // One cartoon salmon seen from the side, drawn in screen space along the way it swims: a chubby body with a dark
  // back and a pale belly, dorsal and pelvic fins, a forked tail that flaps, one big eye and a small smile. It always
  // shows its side (dorsal fin up), so it reads as a fish from every angle; seen end on it is shortened, never flat.
  // a fish dropped back in the water swims from where it was put to where it belongs, over four seconds
  function swimBack(id,x,y,z,dx,dy){const r=id&&back.get(id);if(!r)return [x,y,z,dx,dy];const s=(t-r.t)/4;if(s>=1||s<0)return [x,y,z,dx,dy];
    const e=ease(s),nx=r.x+(x-r.x)*e,ny=r.y+(y-r.y)*e,hx=x-r.x,hy=y-r.y,hl=Math.hypot(hx,hy);
    return [nx,ny,Math.max(level(nx,ny),ground(nx,ny))-.25,hl>.3?hx/hl:dx,hl>.3?hy/hl:dy]}
  function fish(x,y,z,dx,dy,len,o){
    if(o.id)[x,y,z,dx,dy]=swimBack(o.id,x,y,z,dx,dy);
    const k=ppm(x,y,z),L=Math.max(len,SALMON.min*(o.minScale||1)/Math.max(k,1e-6));
    const [cx,cy]=P2(x,y,z);if(cx<-40||cy<-40||cx>ctx.canvas.width+40||cy>ctx.canvas.height+40)return;
    if(hidden(x,y,z)>1)return;
    const h=P2(x+dx*L/2,y+dy*L/2,z),b=P2(x-dx*L/2,y-dy*L/2,z);
    let ux=h[0]-b[0],uy=h[1]-b[1];const sl=Math.hypot(ux,uy)||1;ux/=sl;uy/=sl;
    const S=Math.max(sl,.62*L*k);                                   // length on screen, in pixels
    if(S<1.5)return;
    if(o.id)hit(o.id,'fish',cx,cy,Math.max(12,S*.55),o.look);
    let vx=-uy,vy=ux;if(vy>0){vx=-vx;vy=-vy}                        // "up" on the fish: always toward the top of the screen
    const tilt=(o.roll||0)*.7,ct=Math.cos(tilt),st=Math.sin(tilt);   // a leaping or digging fish tips over
    const ph=o.ph||0,flap=Math.sin(ph),bend=(o.sway??.16)*.35;
    const H=(o.girth??.2)/.2;                                        // body depth, 1 = a plump salmon
    const at=(u,w)=>{w=w*H+Math.sin(ph-u*4)*bend*.08*(.5-u);
      const a=u*ct-w*st,c=u*st+w*ct;return [cx+(ux*a+vx*c)*S,cy+(uy*a+vy*c)*S]};
    const path=(p)=>{ctx.beginPath();p.forEach(([u,w],i)=>i?ctx.lineTo(...at(u,w)):ctx.moveTo(...at(u,w)));ctx.closePath()};
    const back=o.back||mix(o.c,'#26404d',.5),belly=mix(o.c,'#fff8ec',.55),fin=mix(o.c,'#3a2a24',.32),line=mix(o.c,ink,.62);
    const lw=Math.max(.45*UPX,Math.min(1.4*UPX,S*.022));
    ctx.save();ctx.globalAlpha=o.alpha??1;ctx.lineJoin='round';ctx.lineWidth=lw;ctx.strokeStyle=line;
    // tail: two rounded lobes that open and close as it beats
    const tl=.16+.05*flap,tw=.15+.03*Math.cos(ph);
    path([[-.34,.05],[-.38-tl,tw],[-.44-tl*.6,.01],[-.38-tl,-tw],[-.34,-.05]]);ctx.fillStyle=fin;ctx.fill();ctx.stroke();
    // dorsal and pelvic fins behind the body
    path([[.06,.17],[-.02,.29],[-.1,.27],[-.14,.14]]);ctx.fillStyle=fin;ctx.fill();ctx.stroke();
    if(S>16){path([[-.2,.09],[-.24,.15],[-.27,.08]]);ctx.fill();ctx.stroke()}
    path([[0,-.15],[-.08,-.25],[-.13,-.13]]);ctx.fill();ctx.stroke();
    // the body
    const top=[[.5,.0],[.47,.08],[.4,.15],[.27,.2],[.1,.21],[-.08,.18],[-.22,.12],[-.34,.06]];
    const bot=[[-.34,-.05],[-.22,-.1],[-.04,-.16],[.16,-.17],[.32,-.13],[.43,-.07]];
    path([...top,...bot]);ctx.fillStyle=o.c;ctx.fill();
    ctx.save();ctx.clip();
    // a dark back and a pale belly give it roundness; seen from close, a soft shine along the back
    path([[.6,.3],[.6,.06],[.3,.08],[.05,.09],[-.2,.05],[-.5,.02],[-.5,.3]]);ctx.fillStyle=back;ctx.fill();
    path([[.6,-.3],[.6,-.04],[.3,-.08],[.05,-.1],[-.2,-.07],[-.5,-.05],[-.5,-.3]]);ctx.fillStyle=belly;ctx.fill();
    if(S>14){ctx.beginPath();ctx.moveTo(...at(.3,.14));ctx.quadraticCurveTo(...at(.08,.2),...at(-.14,.14));ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=Math.max(.8,S*.035);ctx.lineCap='round';ctx.stroke()}
    if(o.parr&&S>12)for(let i=0;i<5;i++){const q=at(.2-i*.11,.02);ctx.beginPath();ctx.ellipse(q[0],q[1],S*.026,S*.06,Math.atan2(vy,vx)+Math.PI/2+tilt,0,6.283);ctx.fillStyle='rgba(55,62,72,.4)';ctx.fill()}
    if(o.spots&&S>18)for(let i=0;i<6;i++){const q=at(.15-i*.08,.12+.03*(i%2));ctx.beginPath();ctx.arc(q[0],q[1],Math.max(.6,S*.012),0,6.283);ctx.fillStyle='rgba(30,30,36,.55)';ctx.fill()}
    // a rosy cheek and the gill line
    if(S>14){const q=at(.3,-.05);ctx.beginPath();ctx.ellipse(q[0],q[1],S*.05,S*.032,0,0,6.283);ctx.fillStyle='rgba(244,128,128,.5)';ctx.fill()}
    ctx.restore();
    path([...top,...bot]);ctx.lineWidth=lw;ctx.strokeStyle=line;ctx.stroke();
    if(S>12){ctx.beginPath();ctx.moveTo(...at(.25,.15));ctx.quadraticCurveTo(...at(.2,.02),...at(.25,-.12));ctx.lineWidth=lw*.8;ctx.stroke()}
    // pectoral fin
    if(S>12){path([[.16,-.06],[.04,-.12],[.06,-.03]]);ctx.fillStyle=fin;ctx.fill();ctx.lineWidth=lw*.8;ctx.stroke()}
    // yolk sac under an alevin
    if(o.yolk){const q=at(.12,-.17);ctx.beginPath();ctx.ellipse(q[0],q[1],S*.2,S*.12,Math.atan2(uy,ux),0,6.283);ctx.fillStyle='#f6a04a';ctx.fill();ctx.strokeStyle='#b4612c';ctx.lineWidth=lw;ctx.stroke();
      const g=at(.06,-.13);ctx.beginPath();ctx.arc(g[0],g[1],S*.035,0,6.283);ctx.fillStyle='rgba(255,255,255,.6)';ctx.fill()}
    // the face: one big eye with a highlight, and a small smile
    if(S>7){
      const e=at(.33,.05),er=Math.max(1.1,S*.07);
      ctx.beginPath();ctx.arc(e[0],e[1],er,0,6.283);ctx.fillStyle='#fffdf6';ctx.fill();ctx.lineWidth=Math.max(.35*UPX,er*.2);ctx.strokeStyle=line;ctx.stroke();
      const p=at(.345,.045);ctx.beginPath();ctx.arc(p[0],p[1],er*.6,0,6.283);ctx.fillStyle='#1d1a18';ctx.fill();
      if(S>14){ctx.beginPath();ctx.arc(p[0]-er*.25,p[1]-er*.28,er*.24,0,6.283);ctx.fillStyle='#ffffff';ctx.fill()}
      if(S>18){ctx.beginPath();ctx.moveTo(...at(.47,-.035));ctx.quadraticCurveTo(...at(.43,-.075),...at(.39,-.05));ctx.lineWidth=Math.max(.5,lw*.9);ctx.strokeStyle=line;ctx.lineCap='round';ctx.stroke()}
    }
    ctx.restore();
  }
  // krill: a tiny, chubby pink shrimp seen side on: one smooth curled body with faint segment lines, a rounded tail
  // fan, two short curly feelers, little nub legs, a big shiny eye and a rosy cheek
  function krill(x,y,z,dx,ph,alpha,id){
    if(id)[x,y,z,dx]=swimBack(id,x,y,z,dx,0);
    if(hidden(x,y,z)>1)return;
    const [cx,cy]=P2(x,y,z),k=ppm(x,y,z),S=Math.max(10,k*.24),a=P2(x+dx,y,z),f=a[0]>=cx?1:-1;
    if(id)hit(id,'fish',cx,cy,Math.max(12,S*.6),{krill:true});
    const at=(u,v)=>[cx+f*u*S,cy+v*S];
    // the body's spine, head to tail, with its half-thickness: a plump curl
    const spine=[[.27,0,.17],[.13,-.03,.16],[-.02,-.04,.14],[-.15,-.01,.115],[-.24,.06,.09],[-.27,.15,.065]];   // back arched, tail tucked under
    const side=sgn=>spine.map(([u,v,r],i)=>{const [u0,v0]=spine[Math.max(0,i-1)],[u1,v1]=spine[Math.min(spine.length-1,i+1)];
      const tx=u1-u0,ty=v1-v0,l=Math.hypot(tx,ty)||1;return [u-ty/l*r*sgn,v+tx/l*r*sgn]});
    const top=side(1),bottom=side(-1).reverse();
    const fill='#f9a594',edge='#e07f6e',soft='rgba(214,112,98,.22)';
    ctx.save();ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.lineJoin='round';const lw=Math.max(.5,S*.03);
    // feelers: short, curly, with a dot at each tip
    ctx.strokeStyle=edge;ctx.lineWidth=lw;
    for(const [ex,ey,bx,by] of [[.62,-.34,.5,-.05],[.66,-.18,.52,.02]]){const sw=Math.sin(ph*.7)*.03;
      ctx.beginPath();ctx.moveTo(...at(.36,-.06));ctx.quadraticCurveTo(...at(bx,by-.2),...at(ex,ey+sw));ctx.stroke();
      const d=at(ex,ey+sw);ctx.beginPath();ctx.arc(d[0],d[1],Math.max(.7,S*.03),0,6.283);ctx.fillStyle=edge;ctx.fill()}
    // three little nub legs, paddling
    ctx.strokeStyle='#f3b2a4';ctx.lineWidth=Math.max(1,S*.05);
    for(let i=0;i<3;i++){const u=.2-i*.11,sw=Math.sin(ph+i*1.1)*.035;ctx.beginPath();ctx.moveTo(...at(u,.12));ctx.lineTo(...at(u+sw,.2));ctx.stroke()}
    // a rounded tail fan
    {const q=at(-.24,.24);ctx.beginPath();ctx.ellipse(q[0],q[1],S*.09,S*.05,-f*.5,0,6.283);ctx.fillStyle='#fbb9aa';ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=lw;ctx.stroke()}
    // the body
    ctx.beginPath();[...top,...bottom].forEach((p,i)=>i?ctx.lineTo(...at(...p)):ctx.moveTo(...at(...p)));
    const tip=spine.at(-1),head=spine[0];
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=lw;ctx.stroke();
    const h=at(head[0],head[1]);ctx.beginPath();ctx.ellipse(h[0],h[1],head[2]*S*1.05,head[2]*S,0,0,6.283);ctx.fillStyle=fill;ctx.fill();
    // faint segment lines across the back half only
    ctx.strokeStyle=soft;ctx.lineWidth=Math.max(.5,S*.025);
    for(let i=2;i<5;i++){const a2=at(...top[i]),b2=at(...side(-1)[i]);ctx.beginPath();ctx.moveTo(...a2);ctx.lineTo(...b2);ctx.stroke()}
    // a shine on the back, a rosy cheek, and a big eye with a highlight
    ctx.beginPath();ctx.moveTo(...at(.2,-.12));ctx.quadraticCurveTo(...at(.02,-.15),...at(-.13,-.1));ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=Math.max(.8,S*.045);ctx.stroke();
    const c=at(.22,.07);ctx.beginPath();ctx.ellipse(c[0],c[1],S*.05,S*.032,0,0,6.283);ctx.fillStyle='rgba(240,110,120,.45)';ctx.fill();
    const e=at(.31,-.04),er=Math.max(1.4,S*.065);ctx.beginPath();ctx.arc(e[0],e[1],er,0,6.283);ctx.fillStyle='#1d1a18';ctx.fill();
    ctx.beginPath();ctx.arc(e[0]-f*er*.3,e[1]-er*.35,er*.35,0,6.283);ctx.fillStyle='#ffffff';ctx.fill();
    ctx.restore();
  }
  const colourAt=(r,q)=>{if(!r.to)return r.from||'#b9c4c8';const [a,b]=r.turn||[0,1],m=Math.max(0,Math.min(1,(q-a)/((b-a)||1)));return mix(r.from,r.to,m*m*(3-2*m))};
  // fish under water are drawn through it: a little of the water's colour over them, deeper ones fainter
  const submerge=(c,depth)=>mix(c,water,Math.min(.55,.16+depth*.16));

  for(const [ri,r] of SALMON.routes.entries()){
    const len=r.f.c.at(-1),wgt=salmonWeight(r),gap=r.mode==='loop'?0:(r.gap??40);
    for(const F of r.fish){
      if(F.keep>wgt)continue;
      const id='r'+ri+':'+F.k;if(gone.has(id)||held(id))continue;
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
      if(r.krill){krill(x,y,wl-d,dx,t*(r.beat||7)+F.ph,.9*fade,id);continue}
      const look={c:colourAt(r,s/len),back:r.back,size:(r.size||.7)*F.s,parr:r.parr,spots:r.spots,girth:r.girth??.2,minScale:r.minScale,beat:r.beat};
      fish(x,y,wl-d,dx,dy,(r.size||.7)*F.s,{id,look,c:submerge(colourAt(r,s/len),d),back:r.back&&submerge(r.back,d),ph:t*(r.beat||7)+F.ph,alpha:.95*fade,parr:r.parr,spots:r.spots,girth:r.girth??.2,minScale:r.minScale});
    }
  }

  // a salmon leaps the riffle: out of the water, a short arc upstream, a splash where it lands
  for(const [i,L] of SALMON.leaps.entries()){
    if(rnd(i*3.1)>salmonWeight(L))continue;
    const lid='leap'+i;if(gone.has(lid)||held(lid))continue;
    const period=L.every||6,q=((t+i*2.3)%period)/1.15;
    const dx=Math.cos(L.a*Math.PI/180),dy=Math.sin(L.a*Math.PI/180),reach=L.reach||1.6,wl=level(L.x,L.y);
    // from the pool below to the water above: the arc climbs the falls
    const z0=level(L.x-dx*reach*.5,L.y-dy*reach*.5),z1=level(L.x+dx*reach*.5,L.y+dy*reach*.5);
    if(q<1){
      const along=(q-.5)*reach,h=Math.sin(Math.PI*q)*(L.h||.9)+z0+(z1-z0)*q*q*(3-2*q);
      const x=L.x+dx*along,y=L.y+dy*along;
      fish(x,y,h,dx,dy,L.size||.75,{id:lid,look:{c:L.c||'#d4473b',size:L.size||.75,spots:true},c:L.c||'#d4473b',ph:t*12,sway:.25,roll:.35*Math.cos(Math.PI*q),alpha:1});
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
    const hold=Math.sin(t*.7+i)*.12,fid='redd'+i+'f',mid='redd'+i+'m';
    if(!gone.has(fid)&&!held(fid))fish(R.x+dx*hold,R.y+dy*hold,z,dx,dy,.72,{id:fid,look:{c:R.female||'#9c3f3a',size:.72},c:submerge(R.female||'#9c3f3a',d),ph:t*(4+dig*9)+i,roll:dig*.9,sway:.12+dig*.2});
    if(!gone.has(mid)&&!held(mid))fish(R.x+px*.42-dx*.2+dx*hold,R.y+py*.42-dy*.2+dy*hold,z,dx,dy,.8,{id:mid,look:{c:R.male||'#7d2c2f',size:.8,girth:.24,back:'#3e4a3c'},c:submerge(R.male||'#7d2c2f',d),ph:t*4+i+1.3,sway:.1,girth:.24,back:submerge('#3e4a3c',d)});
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
      if(inWater(x,y)<.1)continue;const h=ang+Math.sin(t*1.3+e)*.5,aid='nest'+i+'a'+e;if(gone.has(aid)||held(aid))continue;
      fish(x,y,ground(x,y)+.04,Math.cos(h),Math.sin(h),N.alevin||.3,{id:aid,look:{c:'#ead2ae',size:N.alevin||.3,minScale:.45},c:submerge('#ead2ae',.15),ph:t*9+e,sway:.35,yolk:true,girth:.2,minScale:.45});
    }
    for(let e=0;e<fry;e++){
      const base=rnd(i*3+e*7.7)*6.283,dash=Math.floor(t*.6+rnd(e*1.9)*3),hop=rnd(dash*1.37+e*2.1)*6.283,step=(t*.6+rnd(e*1.9)*3)%1;
      const r0=(N.fryReach||3)*(.4+.6*rnd(e*4.4+dash)),x=N.x+Math.cos(base+hop*.3)*r0+Math.cos(hop)*step*.6,y=N.y+Math.sin(base+hop*.3)*r0+Math.sin(hop)*step*.6;
      if(inWater(x,y)<.15)continue;const z=wl-.12,yid='nest'+i+'f'+e;if(gone.has(yid)||held(yid))continue;
      fish(x,y,z,Math.cos(hop),Math.sin(hop),N.fryLen||.36,{id:yid,look:{c:'#9fb889',size:N.fryLen||.36,parr:true,minScale:.5},c:submerge('#9fb889',.15),ph:t*14+e,sway:.3,parr:true,minScale:.5});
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
  // a round brown bear sitting on the bank, watching the falls; its head follows the leaping fish. Dropped somewhere
  // else, it trots back to its place on the bank.
  function drawBear(X,Y,z,lift,id){
    if(hidden(X,Y,z+1)>1)return;
    const {b,H}=upright(X,Y,z,1.9,22),u=H/10,x=b[0],y=b[1]-lift*H,bob=Math.sin(t*1.3)*u*.25,look=Math.sin(t*.8)*u*.6;
    if(id)hit(id,'bear',x,y-H*.45,H*.55,null);
    const fur='#7b4f2e',dark='#4f3220',light='#c99a6a';
    const blob=(cx,cy,rx,ry,c)=>{ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,6.283);ctx.fillStyle=c;ctx.fill();ctx.lineWidth=Math.max(.6*UPX,u*.22);ctx.strokeStyle=dark;ctx.stroke()};
    ctx.save();ctx.globalAlpha=.25/(1+lift*3);ctx.fillStyle='#2b2420';ctx.beginPath();ctx.ellipse(x,b[1],u*4.6,u*1.3,0,0,6.283);ctx.fill();ctx.restore();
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
  // where something dropped away from home is now: on its way back, home after `dur` seconds
  function homeward(id,home,dur){const r=back.get(id);if(!r)return {p:home,s:1};const s=Math.max(0,Math.min(1,(t-r.t)/dur));if(s>=1)return {p:home,s:1};
    const e=ease(s);return {p:[r.x+(home[0]-r.x)*e,r.y+(home[1]-r.y)*e,(r.z??home[2])+(home[2]-(r.z??home[2]))*e],s}}
  for(const [i,B] of SALMON.bears.entries()){
    if(rnd(i+.37)>salmonWeight(B))continue;
    const id='bear'+i;if(held(id))continue;
    const {p,s}=homeward(id,[B.x,B.y,ground(B.x,B.y)],2.5),z=ground(p[0],p[1]);
    drawBear(p[0],p[1],Math.max(z,p[2]*(1-s)+z*s),s<1?Math.abs(Math.sin(s*Math.PI*5))*.12:0,id);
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

  // ---- birds that hunt salmon: circling overhead, now and then a dive to the water, a splash, and away with a fish
  const BIRD={eagle:{body:'#5b3b25',wing:'#4a2f1d',tip:'#3a2416',head:'#fbf7ee',beak:'#f2b632',tail:'#fbf7ee',span:2},
              gull:{body:'#fdfcf8',wing:'#c7d0d8',tip:'#2f3236',head:'#fdfcf8',beak:'#f2c14e',tail:'#fdfcf8',span:1.3}};
  function flyer(x,y,z,vx,vy,kind,flap,carry,id){
    if(hidden(x,y,z)>1)return;
    const P=BIRD[kind]||BIRD.gull,[sx,sy]=P2(x,y,z),k=ppm(x,y,z),S=Math.max(kind==='eagle'?26:20,P.span*k);
    if(id)hit(id,'bird',sx,sy,Math.max(16,S*.6),{sub:kind});
    const a=P2(x,y,z),b=P2(x+vx,y+vy,z),dir=b[0]>=a[0]?1:-1,u=S/10;
    // its shadow on the ground or water below: it is up in the air
    const g=Math.max(level(x,y),ground(x,y)),[gx,gy]=P2(x,y,g);
    ctx.save();ctx.globalAlpha=.16;ctx.fillStyle='#22302c';ctx.beginPath();ctx.ellipse(gx,gy,u*3.4,u*1.1,0,0,6.283);ctx.fill();ctx.restore();
    if(carry)fish(x,y,z-S*.22/Math.max(k,1e-6),vx/Math.hypot(vx,vy),vy/Math.hypot(vx,vy),.75,{c:'#d4473b',ph:NOW*16,sway:.45,alpha:1});
    ctx.save();ctx.translate(sx,sy);ctx.scale(dir,1);ctx.lineJoin='round';ctx.lineWidth=Math.max(.6*UPX,u*.22);ctx.strokeStyle='#2b2420';
    const up=flap*u*4.2;
    const wing=(c,off)=>{ctx.beginPath();ctx.moveTo(u*.8,-u*.4+off);ctx.quadraticCurveTo(-u*.6,-u*1.4-up*.6+off,-u*2.6,-u*.6-up+off);
      ctx.quadraticCurveTo(-u*1.8,-u*.1-up*.4+off,-u*1.2,u*.25+off);ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-u*2.6,-u*.6-up+off);ctx.quadraticCurveTo(-u*2.2,-u*.5-up*.85+off,-u*1.9,-u*.35-up*.7+off);ctx.strokeStyle=P.tip;ctx.lineWidth=Math.max(1,u*.5);ctx.stroke();
      ctx.strokeStyle='#2b2420';ctx.lineWidth=Math.max(.6*UPX,u*.22)};
    wing(mix(P.wing,'#2b2420',.18),-u*.25);                                   // far wing
    ctx.beginPath();ctx.moveTo(-u*1.6,0);ctx.lineTo(-u*3,-u*.5);ctx.lineTo(-u*3,u*.6);ctx.closePath();ctx.fillStyle=P.tail;ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.ellipse(0,0,u*2,u*.85,-.08,0,6.283);ctx.fillStyle=P.body;ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(u*1.95,-u*.55,u*.8,0,6.283);ctx.fillStyle=P.head;ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(u*2.6,-u*.75);ctx.quadraticCurveTo(u*3.6,-u*.6,u*3.3,-u*.15);ctx.lineTo(u*2.6,-u*.3);ctx.closePath();ctx.fillStyle=P.beak;ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(u*2.15,-u*.75,Math.max(.8,u*.17),0,6.283);ctx.fillStyle='#1d1a18';ctx.fill();
    wing(P.wing,0);                                                            // near wing
    ctx.restore();
  }
  if(SALMON_BIRDS)for(const [i,B] of SALMON.birds.entries()){
    if(rnd(i*9.7+.3)>salmonWeight(B))continue;
    const bid='bird'+i;if(held(bid))continue;
    const every=B.every||10,off=i*3.7;
    const circle=tt=>{const a=tt*(B.speed||8)/(B.r||30)+i*1.9;return [B.x+Math.cos(a)*B.r,B.y+Math.sin(a)*B.r*.8,(B.alt||20)+level(B.x,B.y)+Math.sin(tt*.7+i)*1.5]};
    // where the bird is at any moment: circling, or in a dive (stoop to the water, snatch, climb back to the circle)
    const at=tt=>{
      const cycle=Math.floor((tt+off)/every),q=(tt+off)-cycle*every,dive=B.targets?.length&&rnd(cycle*7.31+i)<(B.chance??.6);
      if(!dive||q>=5)return {pos:circle(tt),stage:'circle'};
      const T=B.targets[Math.floor(rnd(cycle*3.17+i*1.3)*B.targets.length)],tz=level(T[0],T[1])+.4,t0=tt-q;
      if(q<2){const s=ease(q/2),c=circle(t0);return {pos:[c[0]+(T[0]-c[0])*s,c[1]+(T[1]-c[1])*s,c[2]+(tz-c[2])*s*s],stage:'stoop'}}
      if(q<2.4)return {pos:[T[0],T[1],tz],stage:'grab',q,T,tz};
      const s=ease((q-2.4)/2.6),c=circle(t0+5);return {pos:[T[0]+(c[0]-T[0])*s,T[1]+(c[1]-T[1])*s,tz+(c[2]-tz)*Math.sqrt(s)],stage:'climb'};
    };
    // after a drop the bird flies back from where it was put to its own path, over three seconds
    const ret=back.get(bid),blend=tt=>{const p=at(tt).pos;if(!ret)return p;const s=Math.max(0,Math.min(1,(tt-ret.t)/3));if(s>=1)return p;const e=ease(s);
      return [ret.x+(p[0]-ret.x)*e,ret.y+(p[1]-ret.y)*e,ret.z+(p[2]-ret.z)*e]};
    const homing=ret&&t-ret.t<3;
    const now=at(t),pos=blend(t),carry=!homing&&(now.stage==='grab'||now.stage==='climb');
    const flap=now.stage==='stoop'?.9:now.stage==='grab'?Math.sin(t*14):now.stage==='climb'?Math.sin(t*9):Math.sin(t*(B.flap||5)+i);
    if(now.stage==='grab'&&!homing){
      const {q,T,tz}=now,age=(q-2)/.4,[wx,wy]=P2(T[0],T[1],tz-.4),r=Math.max(4,ppm(T[0],T[1],tz)*(.6+age*1.6));
      ctx.save();ctx.globalAlpha=(1-age)*.9;ctx.strokeStyle='#f4fbf8';ctx.lineWidth=Math.max(1,r*.12);ctx.beginPath();ctx.ellipse(wx,wy,r,r*.45,0,0,6.283);ctx.stroke();ctx.restore();
    }
    // it faces the way it is going: the step from a moment ago to a moment ahead (wider while it hovers to grab)
    let vx=0,vy=0;
    for(const h of [.12,.5,1]){const a=blend(t-h),b=blend(t+h);vx=b[0]-a[0];vy=b[1]-a[1];if(Math.hypot(vx,vy)>.05)break}
    flyer(pos[0],pos[1],pos[2],vx||1,vy,B.kind,homing?Math.sin(t*9):flap,carry,bid);
  }
  // a heron wading at the lagoon's edge: still, then a quick strike, and a young salmon in its beak
  function drawHeron(X,Y,z,i,f,still,lift,id){
    if(hidden(X,Y,z+1)>1)return;
    const {b,H}=upright(X,Y,z,1.4,30),u=H/10,x=b[0],y=b[1]-lift*H;
    if(id)hit(id,'heron',x,y-H*.55,H*.55,null);
    const every=8,q=(t+i*2.1)%every,strike=still?0:q<.5?Math.sin(Math.PI*q/.5):0,hold=!still&&q>=.25&&q<3.4;
    const blue='#8fa6b8',dark='#5d6f80',ink2='#2b2420';
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    ctx.globalAlpha=.5;ctx.strokeStyle='#f4fbf8';ctx.lineWidth=Math.max(.8,u*.2);ctx.beginPath();ctx.ellipse(x,y,u*2.4,u*.7,0,0,6.283);ctx.stroke();ctx.globalAlpha=1;
    ctx.strokeStyle='#c98c3a';ctx.lineWidth=Math.max(1,u*.35);for(const s of [-.5,.5]){ctx.beginPath();ctx.moveTo(x+s*u,y);ctx.lineTo(x+s*u*.6,y-u*4.6);ctx.stroke()}
    ctx.lineWidth=Math.max(.6*UPX,u*.22);ctx.strokeStyle=ink2;
    ctx.beginPath();ctx.ellipse(x-f*u*.4,y-u*5.6,u*2.4,u*1.3,-f*.35,0,6.283);ctx.fillStyle=blue;ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-f*u*1.4,y-u*6.2);ctx.quadraticCurveTo(x-f*u*3.4,y-u*5.6,x-f*u*3.6,y-u*4.6);ctx.strokeStyle=dark;ctx.lineWidth=Math.max(1,u*.6);ctx.stroke();
    // the neck: an S at rest, thrown forward and down in a strike
    const hx=x+f*u*(1.3+3.2*strike),hy=y-u*(9.6-4.6*strike);
    ctx.beginPath();ctx.moveTo(x+f*u*.9,y-u*6.3);ctx.bezierCurveTo(x+f*u*(2.2+strike),y-u*7.2,x-f*u*.4*(1-strike),y-u*8.4,hx,hy);
    ctx.strokeStyle=ink2;ctx.lineWidth=Math.max(1.6,u*.95);ctx.stroke();ctx.strokeStyle='#dfe7ee';ctx.lineWidth=Math.max(1,u*.6);ctx.stroke();
    ctx.beginPath();ctx.arc(hx,hy,u*.75,0,6.283);ctx.fillStyle='#e9eef2';ctx.fill();ctx.lineWidth=Math.max(.6*UPX,u*.2);ctx.strokeStyle=ink2;ctx.stroke();
    ctx.beginPath();ctx.moveTo(hx-f*u*.4,hy-u*.5);ctx.quadraticCurveTo(hx-f*u*1.6,hy-u*.9,hx-f*u*2.4,hy-u*.3);ctx.strokeStyle='#2f3b46';ctx.lineWidth=Math.max(1,u*.3);ctx.stroke();
    ctx.beginPath();ctx.moveTo(hx+f*u*.6,hy-u*.1);ctx.lineTo(hx+f*u*2.6,hy+u*.25*(1+strike));ctx.lineTo(hx+f*u*.6,hy+u*.35);ctx.closePath();ctx.fillStyle='#e8b43c';ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(hx+f*u*.25,hy-u*.15,Math.max(.8,u*.16),0,6.283);ctx.fillStyle='#1d1a18';ctx.fill();
    if(hold){const bx=hx+f*u*2.2,by=hy+u*.4;ctx.save();ctx.translate(bx,by);ctx.rotate(.5*f+Math.sin(t*14)*.25);
      ctx.beginPath();ctx.ellipse(0,0,u*1.1,u*.38,0,0,6.283);ctx.fillStyle='#c8c09c';ctx.fill();ctx.lineWidth=Math.max(.5,u*.15);ctx.stroke();
      ctx.beginPath();ctx.moveTo(-u*1,0);ctx.lineTo(-u*1.6,-u*.4);ctx.lineTo(-u*1.6,u*.4);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.arc(u*.6,-u*.08,Math.max(.6,u*.12),0,6.283);ctx.fillStyle='#1d1a18';ctx.fill();ctx.restore()}
    if(strike>.3){const [wx,wy]=P2(X+f*1.4,Y,z),r=u*(1+strike*1.5);ctx.globalAlpha=.7;ctx.strokeStyle='#f4fbf8';ctx.lineWidth=Math.max(1,u*.2);ctx.beginPath();ctx.ellipse(wx,wy,r,r*.4,0,0,6.283);ctx.stroke()}
    ctx.restore();
  }
  if(SALMON_BIRDS)for(const [i,R] of SALMON.herons.entries()){
    const id='heron'+i;if(held(id))continue;
    const z0=Math.max(level(R.x,R.y),ground(R.x,R.y)-.2),{p,s}=homeward(id,[R.x,R.y,z0],2.5);
    drawHeron(p[0],p[1],s<1?Math.max(level(p[0],p[1]),ground(p[0],p[1])):z0,i,R.face??1,s<1,s<1?Math.abs(Math.sin(s*Math.PI*4))*.15:0,id);
  }
  // the animal being dragged: lifted off the ground under the pointer, wriggling or flapping
  if(drag&&SALMON_DRAG_AT){
    const {x,y,z}=SALMON_DRAG_AT,L=drag.look||{};
    if(drag.kind==='fish'){if(L.krill)krill(x,y,z+.6,1,t*14,1);
      else fish(x,y,z+.9,1,0,L.size||.7,{c:L.c||'#c6d1d8',back:L.back,ph:t*18,sway:.6,roll:Math.sin(t*7)*.35,parr:L.parr,spots:L.spots,girth:L.girth??.2,minScale:L.minScale,alpha:1})}
    else if(drag.kind==='bird')flyer(x,y,z+3,1,0,L.sub||'gull',Math.sin(t*13),false);
    else if(drag.kind==='bear')drawBear(x,y,z,.35+Math.sin(t*8)*.04,null);
    else if(drag.kind==='heron')drawHeron(x,y,z,0,1,true,.3+Math.sin(t*8)*.04,null);
  }
}
