import { World,vec,sub,length } from './physics.js';
export const experiments={
 bridge:{title:'The long way over.',copy:'A loaded crawler. An open channel. Your bridge is the only way across.',objective:'Deliver the amber core to the far bank.',tip:'Triangles share the load. Cut a diagonal, then watch the stress find a new path.',site:'NORTH CHANNEL / SPAN 08',chapter:'01 / 03'},
 tower:{title:'A beautiful collapse.',copy:'A decommissioned signal tower, one fragile payload. Bring it down on your terms.',objective:'Drop the amber core into the recovery zone.',tip:'Blast the footings, not the payload. Try a cable to guide the falling tower.',site:'SALT YARD / TOWER 07',chapter:'02 / 03'},
 rocket:{title:'Against the pull.',copy:'Bolt a machine together. Light the engines. See what survives the climb.',objective:'Lift the amber core above the flight gate.',tip:'Balanced thrust flies straight. Extra cargo needs extra engines — and stronger joints.',site:'EAST DOCK / FLIGHT RANGE',chapter:'03 / 03'}
};
export function makeExperiment(name){
 const w=new World();w.scene=name;w.anchors=[];w.vehicle=null;w.core=null;w.goal=0;w.won=false;w.best=0;
 const hub=(x,y,fixed=false)=>{const b=w.circle(x,y,4,{kind:'hub',mass:.12,static:fixed,layer:1});if(fixed)w.anchors.push(b);return b;};
 const join=(a,b,options={})=>{
  const beam=w.girder(a.p,b.p,{layer:1,...options});if(!beam)return;
  w.joint(a,beam,a.p,a.p,{strength:22000});w.joint(beam,b,b.p,b.p,{strength:22000});return beam;
 };
 if(name==='bridge'){
  w.box(-90,480,600,260,{static:true,kind:'terrain'});w.box(1100,480,500,260,{static:true,kind:'terrain'});
  const bottom=[],top=[];
  for(let i=0;i<=8;i++){const x=210+i*80;bottom.push(hub(x,350,i===0||i===8));top.push(hub(x,264,i===0||i===8));}
  for(let i=0;i<8;i++){join(bottom[i],bottom[i+1],{kind:'deck',mass:.65});join(top[i],top[i+1]);join(bottom[i],top[i+1],{kind:'brace'});if(i%2===0)join(top[i],bottom[i+1],{kind:'brace'});}
  for(let i=1;i<8;i++)join(bottom[i],top[i],{kind:'brace'});
  const truck=w.box(110,307,100,25,{kind:'crawler',mass:4,layer:2});w.vehicle=truck;
  for(const x of [77,143]){const wheel=w.circle(x,330,19,{kind:'wheel',mass:1,layer:2});wheel.motor=true;w.joint(truck,wheel,wheel.p,wheel.p,{strength:40000});}
  w.core=w.box(117,275,31,31,{kind:'core',mass:1.8,layer:2});
  for(const x of [105,129])w.joint(truck,w.core,vec(x,290),vec(x,290),{strength:8500});
  w.drive=true;w.goalX=935;
 }else if(name==='tower'){
  w.box(550,560,1500,100,{static:true,kind:'terrain'});
  const floors=[];
  for(let level=0;level<6;level++){
   const y=480-level*64;
   const left=w.box(575,y,15,53,{kind:'wood',mass:1.1,static:level===0});
   const right=w.box(755,y,15,53,{kind:'wood',mass:1.1,static:level===0});
   const deck=w.box(665,y-32,208,13,{kind:'deck',mass:2});
   if(level===0){left.tag='footing';right.tag='footing';}
   w.joint(left,deck,vec(575,y-26),vec(575,y-26),{strength:9000});w.joint(right,deck,vec(755,y-26),vec(755,y-26),{strength:9000});
   if(floors.length){const below=floors.at(-1);w.joint(left,below,vec(575,y+27),vec(575,y+27),{strength:14000});w.joint(right,below,vec(755,y+27),vec(755,y+27),{strength:14000});
    const a=vec(575,y-27),b=vec(755,y+27),brace=w.girder(a,b,{kind:'brace',mass:.7,layer:4});
    w.joint(deck,brace,a,a,{strength:11000});w.joint(brace,below,b,b,{strength:11000});
   }
   floors.push(deck);
   if(level<4)w.box(640+(level%2)*38,y-56,31,31,{kind:'crate',mass:1.2});
  }
  w.core=w.box(665,83,34,34,{kind:'core',mass:2});
  for(const x of [653,677])w.joint(floors.at(-1),w.core,vec(x,101),vec(x,101),{strength:6000});
  w.circle(260,482,27,{kind:'weight',mass:8});w.circle(325,489,20,{kind:'weight',mass:5});
  w.goalX=410;
 }else{
  w.box(550,570,1500,100,{static:true,kind:'terrain'});
  w.box(415,500,200,40,{static:true,kind:'pad'});
  const platform=w.box(415,450,146,17,{kind:'deck',mass:2.5,layer:3});
  const payload=w.box(415,403,46,70,{kind:'core',mass:2,layer:3});w.core=payload;
  for(const x of [400,430])w.joint(platform,payload,vec(x,440),vec(x,440),{strength:18000});
  for(const x of [366,464]){
   const engine=w.box(x,464,25,46,{kind:'thruster',mass:1.1,thrust:2700,layer:3});
   for(const dx of [-8,8])w.joint(platform,engine,vec(x+dx,449),vec(x+dx,449),{strength:18000});
  }
  const gantry=w.box(240,360,18,320,{static:true,kind:'gantry'});w.anchors.push(gantry);
  w.box(295,200,125,12,{static:true,kind:'gantry'});
  w.box(790,496,44,44,{kind:'crate',mass:2});w.box(837,496,44,44,{kind:'crate',mass:2});w.box(814,450,44,44,{kind:'crate',mass:2});
  w.goalY=120;
 }
 return w;
}
export function updateExperiment(w,dt){
 if(w.drive&&w.vehicle&&w.vehicle.p.x<1030&&w.vehicle.p.y<460){
  const truck=w.vehicle;truck.v.x+=Math.max(0,85-truck.v.x)*dt*1.2;
  for(const b of w.bodies)if(b.motor)b.w+=(4.8-b.w)*dt*5;
 }
 const c=w.core;if(!c)return;
 if(w.scene==='bridge'){w.goal=Math.max(0,Math.min(1,(c.p.x-117)/(w.goalX-117)));if(c.p.x>w.goalX&&c.p.y<380)w.won=true;}
 if(w.scene==='tower'){w.goal=Math.max(0,Math.min(.95,(c.p.y-83)/425));if(c.p.y>475&&c.p.x>240&&c.p.x<490&&length(c.v)<50)w.won=true;}
 if(w.scene==='rocket'){w.goal=Math.max(0,Math.min(1,(403-c.p.y)/(403-w.goalY)));if(c.p.y<w.goalY)w.won=true;}
 w.best=Math.max(w.best,w.goal);if(w.won)w.goal=1;
}
