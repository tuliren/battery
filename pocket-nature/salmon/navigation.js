// Salmon Creek's navigation, in place of the Pocket Nature default (build.py swaps it in).
// Drag, or one finger, pans. Right-drag (or Shift- or Alt-drag) turns the view, as do two fingers, which also pinch to
// zoom. Turning keeps the camera's centre, so the view always turns about the middle of the screen. The wheel zooms.
// Pointer positions stay in CSS pixels so touch, high-DPI and desktop share a camera scale.
let panEnabled=false;   // the keyboard keeps the default: arrows turn, Shift and arrows pan
const touches=new Map();
let baseline=null,turning=false;
function gestureHint(){
  $('hint').textContent=phone?'Drag to pan · Two fingers to turn and zoom':'Drag to pan · Right-drag to turn · Scroll to zoom';
  canvas.setAttribute('aria-label','Interactive diorama of '+CITY.name+'. Drag to pan, right-drag to turn. Arrow keys turn, Shift and arrows pan, plus and minus zoom, Home resets.');
}
gestureHint();
function pointerPair(){
  const [a,b]=touches.values();
  if(!a)return null;
  return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)}:{...a,dist:0,angle:0};
}
function rebase(c){const p=pointerPair();baseline=p?{p,c:{...c}}:null}
function panFrom(c,from,to,zoom){
  const rect=canvas.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
  const k=Math.sqrt(1.5)*Math.min(rect.width/302,rect.height/202);
  const r=((from.x-cx)/c.zoom-(to.x-cx)/zoom)/k;
  const u=((to.y-cy)/zoom-(from.y-cy)/c.zoom)/k;
  const a=c.yaw*Math.PI/180,b=c.pitch*Math.PI/180;
  return {...c,zoom,x:c.x-r*Math.sin(a)-u*Math.sin(b)*Math.cos(a),
    y:c.y+r*Math.cos(a)-u*Math.sin(b)*Math.sin(a),z:c.z+u*Math.cos(b)};
}
const tilt=(pitch,dy)=>Math.max(12,Math.min(74,pitch+dy*.22));
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.onpointerdown=e=>{
  const mouse=e.pointerType==='mouse';
  if(mouse&&e.button!==0&&e.button!==2)return;
  if(touches.size>=2)return;
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(touches.size===1)turning=mouse&&(e.button===2||e.shiftKey||e.altKey);
  rebase(touches.size===1?camera:goal);
};
canvas.onpointermove=e=>{
  if(!touches.has(e.pointerId)||!baseline)return;
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const p=pointerPair(),{c,p:start}=baseline,dx=p.x-start.x,dy=p.y-start.y;
  if(!p.dist&&Math.hypot(dx,dy)<2)return;
  freeView();
  if(p.dist&&start.dist){
    // two fingers: twist to turn, slide up or down to tilt, pinch to zoom; the centre stays put
    let twist=p.angle-start.angle;twist=Math.atan2(Math.sin(twist),Math.cos(twist));
    const zoom=Math.max(minZoom,Math.min(maxZoom,c.zoom*p.dist/start.dist));
    goal={...c,zoom,yaw:c.yaw+twist*180/Math.PI,pitch:tilt(c.pitch,dy)};
  }else if(turning)goal={...c,yaw:c.yaw-dx*.36,pitch:tilt(c.pitch,dy)};
  else goal=panFrom(c,start,p,c.zoom);
  redraw();
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
  if(touches.delete(e.pointerId)){if(!touches.size)turning=false;rebase(goal)}
};
