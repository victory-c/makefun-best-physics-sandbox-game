import { World,Body,vec } from './physics.js';
// Blueprints are data, never executable code. Also used for bounded edit history.
export function snapshot(w){return {
 version:1,scene:w.scene,time:w.time,gravity:w.gravity,nextId:w.nextId,fractures:w.fractures,drive:w.drive,goalX:w.goalX,goalY:w.goalY,goal:w.goal,won:w.won,best:w.best,
 vehicle:w.vehicle?.id,core:w.core?.id,anchors:w.anchors.map(b=>b.id),
 bodies:w.bodies.map(b=>({id:b.id,x:b.p.x,y:b.p.y,w:b.width,h:b.height,options:{radius:b.radius,kind:b.kind,mass:b.mass,static:b.static,angle:b.angle,layer:b.layer,thrust:b.thrust,tag:b.tag},vx:b.v.x,vy:b.v.y,omega:b.w,motor:!!b.motor,firing:b.firing})),
 joints:w.joints.map(j=>({a:j.a.id,b:j.b.id,la:j.la,lb:j.lb,rest:j.rest,rope:j.rope,strength:j.strength,stress:j.stress,overload:j.overload,broken:j.broken}))
};}
export function restore(s){
 if(!s||s.version!==1||!Array.isArray(s.bodies)||s.bodies.length>160||!Array.isArray(s.joints)||s.joints.length>1000)throw Error('Unsupported blueprint');
 const w=new World();for(const key of ['scene','time','gravity','nextId','fractures','drive','goalX','goalY','goal','won','best'])w[key]=s[key];
 const byId=new Map();for(const d of s.bodies){if(![d.id,d.x,d.y,d.w,d.h,d.vx,d.vy,d.omega].every(Number.isFinite))throw Error('Invalid part');
  const b=new Body(d.id,d.x,d.y,d.w,d.h,d.options);b.v=vec(d.vx,d.vy);b.w=d.omega;b.motor=d.motor;b.firing=d.firing!==false;w.bodies.push(b);byId.set(b.id,b);}
 w.vehicle=byId.get(s.vehicle);w.core=byId.get(s.core);w.anchors=s.anchors.map(id=>byId.get(id)).filter(Boolean);
 for(const j of s.joints){if(!byId.has(j.a)||!byId.has(j.b))continue;w.joints.push({...j,a:byId.get(j.a),b:byId.get(j.b)});}
 return w;
}
