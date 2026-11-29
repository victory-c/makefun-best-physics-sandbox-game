import assert from 'node:assert/strict';
import { World,vec,length,sub,worldPoint } from '../game/src/physics.js';
import { makeExperiment,updateExperiment } from '../game/src/experiments.js';
import { snapshot,restore } from '../game/src/blueprints.js';
import { collide } from '../game/src/collision.js';
const run=(w,n)=>{for(let i=0;i<n;i++){w.step(1/120);updateExperiment(w,1/120);}};
const finite=w=>w.bodies.every(b=>[b.p.x,b.p.y,b.v.x,b.v.y,b.angle,b.w].every(Number.isFinite));
const output=[];
for(const scene of ['bridge','tower','rocket']){
 const w=makeExperiment(scene);run(w,120*12);assert(finite(w),scene+' stays finite');
 if(scene==='bridge'||scene==='rocket')assert(w.won,scene+' stock build meets its objective');
 if(scene==='tower'){assert.equal(w.fractures,0,'tower does not break without player input');assert(Math.abs(w.core.p.x-665)<8&&Math.abs(w.core.p.y-83)<8,'tower stands until disturbed');}
 output.push({scene,time:w.time,core:w.core.p,fractures:w.fractures,won:w.won,goal:w.goal,parts:w.bodies.length,maxJointError:Math.max(...w.joints.filter(j=>!j.broken&&!j.rope).map(j=>length(sub(worldPoint(j.a,j.la),worldPoint(j.b,j.lb)))))});
 const roundTrip=restore(snapshot(w));assert.deepEqual(snapshot(roundTrip),snapshot(w),'blueprint round trip');
}
const a=new World();a.box(0,100,500,20,{static:true});const crate=a.box(0,0,30,30);for(let i=0;i<1200;i++)a.step(1/120);assert(Math.abs(crate.p.y-75)<2,'crate rests on floor');assert(Math.abs(crate.v.y)<5);
const b=new World();const ball=b.circle(20,20,10),box=b.box(36,20,20,20);assert(collide(ball,box));box.p.x=50;assert.equal(collide(ball,box),null);
const bridge=makeExperiment('bridge');bridge.blast(vec(500,330));run(bridge,600);assert(bridge.fractures>0);assert(finite(bridge));
const first=makeExperiment('rocket'),second=makeExperiment('rocket');run(first,300);run(second,300);assert.deepEqual(snapshot(first),snapshot(second),'simulation deterministic');
console.log(JSON.stringify({checks:'resting contacts, circle contacts, 3 scenarios, save roundtrip, blast, deterministic replay',scenarios:output},null,2));
