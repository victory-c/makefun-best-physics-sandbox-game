import { makeExperiment,experiments,updateExperiment } from './experiments.js';
import { Renderer } from './render.js';
import { Input } from './input.js';
import { snapshot,restore } from './blueprints.js';
import { Sound } from './audio.js';
const $=s=>document.querySelector(s);
class TidalWorks{
 constructor(){
  this.world=makeExperiment('bridge');this.renderer=new Renderer($('#world'));this.sound=new Sound();this.running=false;this.slow=false;this.history=[];this.accumulator=0;this.shake=0;this.toastTimer=null;this.last=performance.now();this.uiTime=0;
  this.input=new Input($('#world'),this.renderer,this);this.connectWorld();this.bind();this.metadata();this.updateUI();this.frame=this.frame.bind(this);requestAnimationFrame(this.frame);
 }
 connectWorld(){this.world.onImpact=n=>{this.sound.hit(n);this.shake=Math.max(this.shake,Math.min(6,n));};}
 toast(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2400);}
 remember(){this.history.push(snapshot(this.world));if(this.history.length>30)this.history.shift();}
 setScene(scene){if(!experiments[scene])return;this.input.cancel();this.world=makeExperiment(scene);this.running=false;this.accumulator=0;this.history=[];this.connectWorld();this.renderer.fit();this.metadata();this.updateUI();}
 metadata(){const m=experiments[this.world.scene];$('#mission-title').textContent=m.title;$('#mission-copy').textContent=m.copy;$('#objective').textContent=m.objective;$('#tip').textContent=m.tip;$('#site-name').textContent=m.site;$('#chapter').textContent=m.chapter;document.querySelectorAll('[data-scene]').forEach(b=>b.classList.toggle('active',b.dataset.scene===this.world.scene));$('#gravity').value=this.world.gravity;$('#gravity-value').textContent=`${Number(this.world.gravity).toFixed(1)} g`;}
 toggle(){this.running=!this.running;this.world.running=this.running;this.input.cancel();this.accumulator=0;this.updateUI();}
 undo(){if(!this.history.length){this.toast('No edits to undo.');return;}this.input.cancel();this.world=restore(this.history.pop());this.connectWorld();this.running=false;this.metadata();this.updateUI();this.toast('Last edit undone.');}
 save(){try{localStorage.setItem('tidal-works-blueprint-v1',JSON.stringify(snapshot(this.world)));this.toast('Blueprint saved in this browser.');}catch{this.toast('Storage unavailable. Your experiment is still here.');}}
 load(){try{const raw=localStorage.getItem('tidal-works-blueprint-v1');if(!raw){this.toast('No saved blueprint yet.');return;}const next=restore(JSON.parse(raw));this.remember();this.input.cancel();this.world=next;this.running=false;this.connectWorld();this.metadata();this.updateUI();this.toast('Blueprint restored. Press Space to test.');}catch{this.toast('Unable to load that blueprint. The current build is unchanged.');}}
 bind(){
  document.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>this.setScene(b.dataset.scene));
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>this.input.setTool(b.dataset.tool));
  $('#play').onclick=()=>this.toggle();$('#reset').onclick=()=>{this.setScene(this.world.scene);this.toast('Fresh experiment. A clean slate.');};
  $('#undo').onclick=()=>this.undo();$('#save').onclick=()=>this.save();$('#load').onclick=()=>this.load();
  $('#slow').onclick=()=>{this.slow=!this.slow;$('#slow').classList.toggle('active',this.slow);$('#slow').textContent=this.slow?'¼×':'1×';};
  $('#step').onclick=()=>{this.running=false;this.advance(1);this.updateUI();};
  $('#stress').onchange=e=>this.renderer.stress=e.target.checked;
  $('#sound').onchange=e=>{try{this.sound.enable(e.target.checked);}catch{e.target.checked=false;this.toast('Sound is not available in this browser.');}};
  $('#gravity').oninput=e=>{this.world.gravity=Number(e.target.value);$('#gravity-value').textContent=`${this.world.gravity.toFixed(1)} g`;};
  $('#help').onclick=()=>$('#help-dialog').showModal();$('#close-help').onclick=()=>$('#help-dialog').close();
  window.addEventListener('resize',()=>this.renderer.resize());
  window.addEventListener('keydown',e=>{
   if($('#help-dialog').open||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName))return;
   if(e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='Space'){e.preventDefault();this.toggle();}
   if(e.key.toLowerCase()==='r')this.setScene(this.world.scene);
   if(e.key.toLowerCase()==='z')this.undo();
   if(e.key.toLowerCase()==='f'&&!e.repeat){const engines=this.world.bodies.filter(b=>b.thrust);if(engines.length){this.remember();const active=!engines.some(b=>b.firing);for(const b of engines)b.firing=active;this.toast(active?'Engines ignited. F to cut thrust.':'Engines off. F to reignite.');}}
   if(['q','e'].includes(e.key.toLowerCase())&&!e.repeat&&!this.running&&this.input.hover&&!this.input.hover.static){this.remember();this.input.hover.angle+=(e.key.toLowerCase()==='q'?-1:1)*Math.PI/12;this.toast('Part rotated 15°.');}
   const keys=['grab','beam','rope','box','ball','rocket','blast','cut'];if(+e.key>=1&&+e.key<=8)this.input.setTool(keys[+e.key-1]);
   if(e.key==='Escape')this.input.cancel();
  });
  document.addEventListener('visibilitychange',()=>{this.last=performance.now();this.accumulator=0;});
 }
 advance(steps){for(let i=0;i<steps;i++){const won=this.world.won;this.world.running=true;this.world.step(1/120);updateExperiment(this.world,1/120);if(!won&&this.world.won){this.sound.success();this.toast('Experiment complete. Keep building, or try the next test.');}}this.world.running=this.running;}
 updateUI(){
  const w=this.world;$('#parts').textContent=w.bodies.filter(b=>!['terrain','hub'].includes(b.kind)).length;$('#broken').textContent=w.fractures;$('#clock').textContent=w.time.toFixed(1);
  $('#progress').style.width=`${(w.won?1:w.goal||0)*100}%`;$('#result').textContent=w.won?'✓ Objective complete':w.time>0?`${Math.round((w.goal||0)*100)}% · test in progress`:'Ready when you are.';
  $('#scene-state').textContent=w.won?'SUCCESS / KEEP EXPERIMENTING':this.running?(this.slow?'LIVE TEST / QUARTER SPEED':'LIVE TEST / PHYSICS ACTIVE'):'ENGINEERING MODE / PAUSED';
  $('#play').innerHTML=this.running?'Ⅱ Pause test <kbd>SPACE</kbd>':'▶ Run test <kbd>SPACE</kbd>';
  $('#status').textContent=`120 Hz · ${w.bodies.length} bodies · ${w.joints.filter(j=>!j.broken).length} joints`;
 }
 frame(now){
  const elapsed=Math.min(.05,(now-this.last)/1000);this.last=now;
  if(this.running){this.accumulator+=elapsed*(this.slow?.25:1);let steps=0;while(this.accumulator>=1/120&&steps<8){this.advance(1);this.accumulator-=1/120;steps++;}}
  this.uiTime+=elapsed;if(this.uiTime>.1){this.updateUI();this.uiTime=0;}
  this.world.running=this.running;
  this.renderer.shake=this.shake;this.shake*=Math.exp(-elapsed*14);
  this.renderer.draw(this.world,this.input);
  requestAnimationFrame(this.frame);
 }
}
// Public lab handle: useful for deterministic replays and inspecting constructions.
window.tidal=new TidalWorks();
