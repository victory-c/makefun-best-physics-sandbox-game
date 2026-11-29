// Original fixed-step rigid-body solver. Distances are pixels; time is seconds.
import { collide } from './collision.js';
export const vec=(x=0,y=0)=>({x,y});
export const add=(a,b)=>vec(a.x+b.x,a.y+b.y);
export const sub=(a,b)=>vec(a.x-b.x,a.y-b.y);
export const mul=(a,s)=>vec(a.x*s,a.y*s);
export const dot=(a,b)=>a.x*b.x+a.y*b.y;
export const cross=(a,b)=>a.x*b.y-a.y*b.x;
export const length=a=>Math.hypot(a.x,a.y);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function rotate(p,a){const c=Math.cos(a),s=Math.sin(a);return vec(c*p.x-s*p.y,s*p.x+c*p.y);}
export function worldPoint(b,p){return add(b.p,rotate(p,b.angle));}
export function localPoint(b,p){return rotate(sub(p,b.p),-b.angle);}
export function velocityAt(b,r){return vec(b.v.x-b.w*r.y,b.v.y+b.w*r.x);}
export function impulse(b,j,r){if(!b.im)return;b.v.x+=j.x*b.im;b.v.y+=j.y*b.im;b.w+=cross(r,j)*b.ii;}
export class Body {
 constructor(id,x,y,w,h,options={}){
  this.id=id;this.p=vec(x,y);this.v=vec();this.angle=options.angle||0;this.w=0;
  this.width=w;this.height=h;this.radius=options.radius||0;this.kind=options.kind||'steel';
  this.mass=options.mass||Math.max(.4,w*h/1300);this.static=!!options.static;
  this.im=this.static?0:1/this.mass;this.ii=this.static?0:1/(this.radius?this.mass*this.radius**2/2:this.mass*(w*w+h*h)/12);
  this.baseIm=1/this.mass;this.baseIi=this.radius?2/(this.mass*this.radius**2):12/(this.mass*(w*w+h*h));
  this.layer=options.layer||0;this.thrust=options.thrust||0;this.tag=options.tag||'';
  this.firing=true;
  this.health=1;this.trail=[];
 }
 pin(){this.static=!this.static;this.im=this.static?0:this.baseIm;this.ii=this.static?0:this.baseIi;this.v=vec();this.w=0;}
 vertices(){return [vec(-this.width/2,-this.height/2),vec(this.width/2,-this.height/2),vec(this.width/2,this.height/2),vec(-this.width/2,this.height/2)].map(p=>worldPoint(this,p));}
}
export class World {
 constructor(){this.bodies=[];this.joints=[];this.effects=[];this.time=0;this.gravity=1;this.nextId=1;this.fractures=0;this.onImpact=()=>{};this.mouse=null;this.maxBodies=160;}
 box(x,y,w,h,o={}){if(this.bodies.length>=this.maxBodies)return null;const b=new Body(this.nextId++,x,y,w,h,o);this.bodies.push(b);return b;}
 circle(x,y,r,o={}){return this.box(x,y,r*2,r*2,{...o,radius:r});}
 joint(a,b,pa,pb,o={}){
  const j={a,b,la:localPoint(a,pa),lb:localPoint(b,pb),rest:o.rope?length(sub(pa,pb)):0,rope:!!o.rope,
   strength:o.strength??16000,stress:0,overload:0,broken:false};this.joints.push(j);return j;
 }
 girder(a,b,o={}){
  const d=sub(b,a),len=length(d);if(len<12)return null;
  const body=this.box((a.x+b.x)/2,(a.y+b.y)/2,len,10,{kind:'steel',mass:len/95,angle:Math.atan2(d.y,d.x),...o});
  return body;
 }
 remove(body){this.bodies=this.bodies.filter(b=>b!==body);for(const j of this.joints)if(j.a===body||j.b===body)this.breakJoint(j);}
 breakJoint(j){if(j.broken)return;j.broken=true;this.fractures++;const p=worldPoint(j.a,j.la);this.burst(p,8,'#ffb06a',90);this.onImpact(1);}
 burst(p,n,color,speed=130){for(let i=0;i<n;i++){const a=i*2.399+this.time*12;this.effects.push({p:{...p},v:vec(Math.cos(a)*speed*(.3+i/n),Math.sin(a)*speed*(.3+i/n)),life:.7,total:.7,color,size:1+i%3});}}
 blast(p,power=1000){
  this.burst(p,40,'#ffbb78',300);this.effects.push({p:{...p},v:vec(),life:.45,total:.45,color:'#ffb671',ring:true});
  for(const b of this.bodies){if(!b.im)continue;const d=sub(b.p,p),l=length(d);if(l>225)continue;const n=l>1?mul(d,1/l):vec(0,-1);impulse(b,mul(n,power*(1-l/225)),vec(0,6));}
  for(const j of this.joints)if(length(sub(worldPoint(j.a,j.la),p))<68)this.breakJoint(j);
  this.onImpact(4);
 }
 step(dt){
  this.time+=dt;
  for(const b of this.bodies){if(!b.im)continue;b.v.y+=480*this.gravity*dt;b.v.x*=.9995;b.v.y*=.9995;b.w*=.999;
   if(b.thrust&&b.firing){const force=rotate(vec(0,-b.thrust),b.angle);impulse(b,mul(force,dt),vec());}
   b.v.x=clamp(b.v.x,-1800,1800);b.v.y=clamp(b.v.y,-1800,1800);b.w=clamp(b.w,-24,24);
  }
  for(const j of this.joints)j.peak=0;
  for(let n=0;n<12;n++){
   for(const j of this.joints)if(!j.broken)this.solveJoint(j,dt);
   if(this.mouse)this.solveMouse(dt);
  }
  for(const b of this.bodies){if(!b.im)continue;b.p.x+=b.v.x*dt;b.p.y+=b.v.y*dt;b.angle+=b.w*dt;
   if(Math.floor(this.time*20)!==Math.floor((this.time-dt)*20)){b.trail.push({...b.p});if(b.trail.length>20)b.trail.shift();}
  }
  const contacts=[];
  for(let i=0;i<this.bodies.length;i++)for(let k=i+1;k<this.bodies.length;k++){
   const a=this.bodies[i],b=this.bodies[k];if((!a.im&&!b.im)||(a.layer&&a.layer===b.layer))continue;
   // A truss is beside the road, not across it: only its deck contacts the crawler.
   if((a.kind==='brace'&&a.layer===4)||(b.kind==='brace'&&b.layer===4))continue;
   if((a.layer===1&&b.layer===2&&a.kind!=='deck')||(b.layer===1&&a.layer===2&&b.kind!=='deck'))continue;
   const boundA=a.radius||Math.hypot(a.width,a.height)/2,boundB=b.radius||Math.hypot(b.width,b.height)/2;
   if(Math.abs(a.p.x-b.p.x)>boundA+boundB||Math.abs(a.p.y-b.p.y)>boundA+boundB)continue;
   if(this.joints.some(j=>!j.broken&&!j.rope&&((j.a===a&&j.b===b)||(j.a===b&&j.b===a))))continue;
   const contact=collide(a,b);if(contact)contacts.push({a,b,...contact});
  }
  for(let n=0;n<5;n++)for(const c of contacts)this.solveContact(c,n===0);
  for(const c of contacts){const inv=c.a.im+c.b.im;if(!inv)continue;const fix=Math.max(0,c.depth-.3)*.55/inv;
   c.a.p.x-=c.n.x*fix*c.a.im;c.a.p.y-=c.n.y*fix*c.a.im;c.b.p.x+=c.n.x*fix*c.b.im;c.b.p.y+=c.n.y*fix*c.b.im;}
  for(const j of this.joints){if(j.broken)continue;j.stress=j.stress*.92+Math.min(2,j.peak/j.strength)*.08;
   if(j.peak>j.strength)j.overload+=dt;else j.overload=Math.max(0,j.overload-dt*2);
   if(j.overload>.065)this.breakJoint(j);
  }
  for(const e of this.effects){e.life-=dt;e.p.x+=e.v.x*dt;e.p.y+=e.v.y*dt;e.v.y+=150*dt;}
  this.effects=this.effects.filter(e=>e.life>0).slice(-450);
  for(const b of this.bodies)if(b.p.y>1600){b.v=vec();b.w=0;}
 }
 solveJoint(j,dt){
  const a=j.a,b=j.b,ra=rotate(j.la,a.angle),rb=rotate(j.lb,b.angle),d=sub(add(b.p,rb),add(a.p,ra));
  const relative=sub(velocityAt(b,rb),velocityAt(a,ra));let force;
  if(j.rope){const l=length(d);if(l<j.rest)return;const n=mul(d,1/(l||1));const denom=a.im+b.im+cross(ra,n)**2*a.ii+cross(rb,n)**2*b.ii;
   if(!denom)return;force=mul(n,-Math.max(0,dot(relative,n)+(l-j.rest)*.16/dt)/denom);
  }else{
   const base=a.im+b.im;if(!base)return;
   const xx=base+ra.y*ra.y*a.ii+rb.y*rb.y*b.ii,yy=base+ra.x*ra.x*a.ii+rb.x*rb.x*b.ii,xy=-ra.x*ra.y*a.ii-rb.x*rb.y*b.ii;
   const det=xx*yy-xy*xy;if(det<1e-12)return;
   const error=add(relative,mul(d,.18/dt));force=vec((-yy*error.x+xy*error.y)/det,(xy*error.x-xx*error.y)/det);
  }
  impulse(a,mul(force,-1),ra);impulse(b,force,rb);j.peak=Math.max(j.peak,length(force)/dt);
 }
 solveMouse(dt){const {body:b,local,target}=this.mouse;if(!b.im)return;const r=rotate(local,b.angle),p=add(b.p,r),v=velocityAt(b,r);
  const desired=sub(mul(sub(target,p),18),mul(v,.8)),j=mul(desired,dt*b.mass*12);const l=length(j);impulse(b,l>90?mul(j,90/l):j,r);}
 solveContact(c,first){
  const {a,b,n,p}=c,ra=sub(p,a.p),rb=sub(p,b.p),rv=sub(velocityAt(b,rb),velocityAt(a,ra)),vn=dot(rv,n);
  if(vn>0)return;const denom=a.im+b.im+cross(ra,n)**2*a.ii+cross(rb,n)**2*b.ii;if(!denom)return;
  const j=-(1+(first&&vn<-40?.14:0))*vn/denom;const v=mul(n,j);impulse(a,mul(v,-1),ra);impulse(b,v,rb);
  const t=vec(-n.y,n.x),fricDen=a.im+b.im+cross(ra,t)**2*a.ii+cross(rb,t)**2*b.ii;
  const jt=clamp(-dot(rv,t)/(fricDen||1),-j*.65,j*.65);impulse(a,mul(t,-jt),ra);impulse(b,mul(t,jt),rb);
  if(first&&j>110&&this.effects.length<300){this.burst(p,Math.min(10,Math.floor(j/40)),'#f7cb92',65);this.onImpact(Math.min(3,j/200));}
 }
}
