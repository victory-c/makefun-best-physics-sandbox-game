import { vec,sub,length,worldPoint,localPoint } from './physics.js';
import { contains,pointSegment } from './collision.js';
export const toolHints={grab:'Grab and throw anything. Shift + click to pin.',beam:'Drag between joints. Triangles make strong structures.',rope:'Drag between parts. Cables pull, but never push.',box:'Click to place a wooden crate. Stack them. Break them.',ball:'Click to place a heavy steel weight.',rocket:'Click to place a live thruster. Connect it with girders.',blast:'Click to send a shockwave through your construction.',cut:'Click a part or cable to sever it. Undo with Z.'};
export class Input{
 constructor(canvas,renderer,app){
  this.canvas=canvas;this.r=renderer;this.app=app;this.tool='grab';this.pointer=null;this.start=null;this.hover=null;this.snapPoint=null;this.drag=null;this.pan=null;
  canvas.addEventListener('pointerdown',e=>this.down(e));canvas.addEventListener('pointermove',e=>this.move(e));canvas.addEventListener('pointerup',e=>this.up(e));
  canvas.addEventListener('pointercancel',()=>this.cancel());canvas.addEventListener('lostpointercapture',()=>this.cancel());canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('dblclick',()=>{this.r.fit();app.toast('View centered.');});
  canvas.addEventListener('wheel',e=>{e.preventDefault();const s=this.screen(e),before=this.r.toWorld(s);this.r.camera.zoom=Math.max(.55,Math.min(2.5,this.r.camera.zoom*Math.exp(-e.deltaY*.001)));const after=this.r.toScreen(before);this.r.camera.x+=s.x-after.x;this.r.camera.y+=s.y-after.y;},{passive:false});
  window.addEventListener('blur',()=>this.cancel());
 }
 screen(e){const r=this.canvas.getBoundingClientRect();return vec(e.clientX-r.left,e.clientY-r.top);}
 pick(p){return [...this.app.world.bodies].reverse().find(b=>b.kind!=='hub'&&contains(b,p,3))||this.app.world.bodies.find(b=>b.kind==='hub'&&contains(b,p,9));}
 snap(p){
  let best=null,dist=17;
  const w=this.app.world;
  for(const b of w.bodies){if(b.kind==='terrain')continue;const points=[b.p];if(!b.radius)points.push(worldPoint(b,vec(-b.width/2,0)),worldPoint(b,vec(b.width/2,0)));
   for(const q of points){const d=length(sub(p,q));if(d<dist){dist=d;best={p:{...q},body:b};}}}
  if(best)return best;const b=this.pick(p);return {p:{...p},body:b||null};
 }
 setTool(tool){this.cancel();this.tool=tool;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('selected',b.dataset.tool===tool));document.querySelector('#tool-hint').textContent=toolHints[tool];this.canvas.style.cursor=tool==='grab'?'grab':'crosshair';}
 down(e){
  if(e.button===1||e.button===2){this.pan={screen:this.screen(e),x:this.r.camera.x,y:this.r.camera.y};this.canvas.setPointerCapture(e.pointerId);return;}
  if(e.button!==0)return;const p=this.r.toWorld(this.screen(e)),w=this.app.world,b=this.pick(p);this.pointer=p;this.canvas.setPointerCapture(e.pointerId);
  if(e.shiftKey&&b&&b.kind!=='terrain'){this.app.remember();b.pin();this.app.toast(b.static?'Part pinned to the world.':'Part released.');return;}
  if(this.tool==='grab'){
   if(!b||b.static)return;this.app.remember();const local=localPoint(b,p);this.drag={body:b,local,offset:sub(b.p,p)};
   if(this.app.running)w.mouse={body:b,local,target:p};this.canvas.style.cursor='grabbing';return;
  }
  if(this.tool==='beam'||this.tool==='rope'){this.start=this.snap(p);return;}
  this.app.remember();
  if(this.tool==='cut'){
   if(b&&b.kind!=='terrain'){w.burst(b.p,12,'#d9be91');w.remove(b);this.app.toast('Part severed. Load paths changed.');}
   else for(const j of w.joints)if(j.rope&&!j.broken&&length(sub(p,pointSegment(p,worldPoint(j.a,j.la),worldPoint(j.b,j.lb))))<12){w.breakJoint(j);break;}
   return;
  }
  if(this.tool==='blast'){w.blast(p);this.app.shake=8;this.app.toast('Shockwave applied. Press Space to release the energy.');return;}
  let added;
  if(this.tool==='box')added=w.box(p.x,p.y,38,38,{kind:'crate',mass:1.6});
  if(this.tool==='ball')added=w.circle(p.x,p.y,23,{kind:'weight',mass:6});
  if(this.tool==='rocket')added=w.box(p.x,p.y,25,46,{kind:'thruster',mass:1.1,thrust:2700});
  if(!added)this.app.toast('Workbench limit: 160 parts. Cut a part to make room.');
 }
 move(e){
  const s=this.screen(e);if(this.pan){this.r.camera.x=this.pan.x+s.x-this.pan.screen.x;this.r.camera.y=this.pan.y+s.y-this.pan.screen.y;return;}
  const p=this.r.toWorld(s);this.pointer=p;this.hover=this.pick(p);this.snapPoint=null;
  if(this.start){const snap=this.snap(p);this.snapped=snap.p;if(snap.body)this.snapPoint=snap.p;}
  if(this.drag){if(this.app.running){if(this.app.world.mouse)this.app.world.mouse.target=p;}else this.drag.body.p={x:p.x+this.drag.offset.x,y:p.y+this.drag.offset.y};}
 }
 up(e){
  const w=this.app.world;
  if(this.start){const end=this.snap(this.r.toWorld(this.screen(e))),start=this.start;const len=length(sub(end.p,start.p));
   if(len>=15&&len<850&&start.body!==end.body||len>=15&&!start.body&&!end.body){
    if(w.bodies.length>156){this.app.toast('Not enough room for a new connection.');this.cancel();return;}
    this.app.remember();
    const ensure=s=>{if(s.body)return s.body;return w.circle(s.p.x,s.p.y,4,{kind:'hub',mass:.15,layer:1});};
    const a=ensure(start),b=ensure(end);
    if(this.tool==='rope'){w.joint(a,b,start.p,end.p,{rope:true,strength:12000});this.app.toast('Cable connected. Tension only.');}
    else{const beam=w.girder(start.p,end.p,{layer:1});w.joint(a,beam,start.p,start.p,{strength:18000});w.joint(beam,b,end.p,end.p,{strength:18000});this.app.toast('Girder connected. Ready to carry load.');}
   }
  }
  this.cancel();if(this.canvas.hasPointerCapture(e.pointerId))this.canvas.releasePointerCapture(e.pointerId);
 }
 cancel(){this.start=null;this.drag=null;this.pan=null;this.snapped=null;this.snapPoint=null;this.app.world.mouse=null;this.canvas.style.cursor=this.tool==='grab'?'grab':'crosshair';}
}
