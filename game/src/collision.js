// Convex SAT, circle contact and polygon clipping; no external engine.
import { vec,add,sub,mul,dot,length,rotate,clamp } from './physics.js';
function polygonIntersection(subject,clip){
 let out=subject;
 for(let i=0;i<clip.length;i++){
  const a=clip[i],b=clip[(i+1)%clip.length],edge=sub(b,a),normal=vec(edge.y,-edge.x),input=out;out=[];
  for(let j=0;j<input.length;j++){
   const p=input[j],q=input[(j+1)%input.length],dp=dot(sub(p,a),normal),dq=dot(sub(q,a),normal);
   if(dp<=.001)out.push(p);
   if((dp<0)!==(dq<0))out.push(add(p,mul(sub(q,p),dp/(dp-dq))));
  }
  if(!out.length)break;
 }
 return out;
}
export function collide(a,b){
 if(a.radius&&b.radius){const d=sub(b.p,a.p),l=length(d),depth=a.radius+b.radius-l;if(depth<=0)return null;
  const n=l>.001?mul(d,1/l):vec(0,-1);return {n,depth,p:add(a.p,mul(n,a.radius-depth/2))};}
 if(a.radius||b.radius){
  const circle=a.radius?a:b,box=a.radius?b:a,local=rotate(sub(circle.p,box.p),-box.angle);
  const closest=vec(clamp(local.x,-box.width/2,box.width/2),clamp(local.y,-box.height/2,box.height/2));
  const d=sub(local,closest),l=length(d);let n,depth;
  if(l>.0001){depth=circle.radius-l;if(depth<=0)return null;n=mul(d,1/l);}
  else{const dx=box.width/2-Math.abs(local.x),dy=box.height/2-Math.abs(local.y);
   n=dx<dy?vec(Math.sign(local.x)||1,0):vec(0,Math.sign(local.y)||1);depth=circle.radius+Math.min(dx,dy);}
  n=rotate(n,box.angle);const p=add(box.p,rotate(closest,box.angle));
  return {n:a.radius?mul(n,-1):n,depth,p};
 }
 const av=a.vertices(),bv=b.vertices(),axes=[rotate(vec(1,0),a.angle),rotate(vec(0,1),a.angle),rotate(vec(1,0),b.angle),rotate(vec(0,1),b.angle)];
 let depth=Infinity,n;
 for(const axis of axes){const ap=av.map(v=>dot(v,axis)),bp=bv.map(v=>dot(v,axis));
  const overlap=Math.min(Math.max(...ap),Math.max(...bp))-Math.max(Math.min(...ap),Math.min(...bp));if(overlap<=0)return null;
  if(overlap<depth){depth=overlap;n=axis;}}
 if(dot(sub(b.p,a.p),n)<0)n=mul(n,-1);
 const points=polygonIntersection(av,bv);let p;
 if(points.length)p=mul(points.reduce((s,v)=>add(s,v),vec()),1/points.length);
 else p=mul(add(a.p,b.p),.5);
 return {n,depth,p};
}
export function contains(body,p,padding=0){
 const local=rotate(sub(p,body.p),-body.angle);
 return body.radius?length(local)<=body.radius+padding:Math.abs(local.x)<=body.width/2+padding&&Math.abs(local.y)<=body.height/2+padding;
}
export function pointSegment(p,a,b){const d=sub(b,a),t=clamp(dot(sub(p,a),d)/(dot(d,d)||1),0,1);return add(a,mul(d,t));}
