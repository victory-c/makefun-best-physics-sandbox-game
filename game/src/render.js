// Procedural scenery and material rendering. All artwork is drawn by this game.
import { vec,worldPoint,clamp,rotate } from './physics.js';
const palette={steel:['#455e60','#aec5bd'],brace:['#8f6749','#dca777'],deck:['#476a68','#a4c6b6'],wood:['#83634b','#cda982'],crate:['#906c47','#d1a571'],core:['#d58b3d','#ffe4a2'],crawler:['#dcac6d','#ffe1a2'],wheel:['#172d33','#849791'],weight:['#465365','#a6b7c8'],thruster:['#5e8081','#b9e4d5'],pad:['#30494e','#789a96'],gantry:['#5b6260','#a3a79a']};
export class Renderer{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.camera={x:0,y:0,zoom:1};this.width=0;this.height=0;this.stress=true;this.frame=0;this.resize();}
 resize(){const r=this.canvas.getBoundingClientRect();this.width=r.width;this.height=r.height;const dpr=Math.min(2,devicePixelRatio||1);this.canvas.width=Math.round(r.width*dpr);this.canvas.height=Math.round(r.height*dpr);this.dpr=dpr;this.fit();}
 fit(){const left=this.width<1100?225:258;this.baseScale=Math.min((this.width-left-25)/1120,(this.height-190)/600);this.origin=vec(left+10,76);this.camera={x:0,y:0,zoom:1};}
 toWorld(p){const s=this.baseScale*this.camera.zoom;return vec((p.x-this.origin.x-this.camera.x)/s,(p.y-this.origin.y-this.camera.y)/s);}
 toScreen(p){const s=this.baseScale*this.camera.zoom;return vec(p.x*s+this.origin.x+this.camera.x,p.y*s+this.origin.y+this.camera.y);}
 line(a,b,color,width=1){const c=this.ctx;c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}
 text(text,x,y,color='#86a7a7',size=10,align='left'){const c=this.ctx;c.fillStyle=color;c.font=`${size}px ui-monospace,monospace`;c.textAlign=align;c.fillText(text,x,y);}
 draw(w,input){
  const c=this.ctx;this.frame++;c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);
  const g=c.createLinearGradient(0,0,0,this.height);g.addColorStop(0,'#19343e');g.addColorStop(.5,'#294a50');g.addColorStop(1,'#0d2631');c.fillStyle=g;c.fillRect(0,0,this.width,this.height);
  this.sky(w);
  c.save();const shake=this.shake||0;c.translate(this.origin.x+this.camera.x+Math.sin(this.frame*2.7)*shake,this.origin.y+this.camera.y+Math.cos(this.frame*3.1)*shake*.6);c.scale(this.baseScale*this.camera.zoom,this.baseScale*this.camera.zoom);
  this.landscape(w);this.blueprint(w);
  for(const b of w.bodies)if(b.kind==='terrain')this.terrain(b,w);
  for(const j of w.joints)if(j.rope&&!j.broken)this.cable(j);
  const ordered=[...w.bodies].filter(b=>b.kind!=='terrain').sort((a,b)=>(a.kind==='hub'?1:0)-(b.kind==='hub'?1:0));
  for(const b of ordered)this.body(b,w);
  this.motion(w);
  for(const j of w.joints){if(j.broken||j.rope)continue;const p=worldPoint(j.a,j.la);c.fillStyle=this.stress&&j.stress>.45?'#ffa869':'#b1c3af';c.beginPath();c.arc(p.x,p.y,2.8,0,Math.PI*2);c.fill();if(this.stress&&j.stress>.65){c.strokeStyle='#ff956d77';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,6+j.stress*2,0,7);c.stroke();}}
  for(const b of w.anchors)this.anchor(b.p);
  this.effects(w);this.annotations(w);
  if(input)this.preview(input,w);
  c.restore();
  // Edge vignette sits behind the HTML workbench.
  const vignette=c.createLinearGradient(this.width,0,this.width-130,0);vignette.addColorStop(0,'#06192155');vignette.addColorStop(1,'#06192100');c.fillStyle=vignette;c.fillRect(this.width-130,0,130,this.height);
 }
 sky(w){const c=this.ctx;const sx=this.width*.84,sy=this.height*.24;
  const glow=c.createRadialGradient(sx,sy,5,sx,sy,210);glow.addColorStop(0,'#f5bb6d20');glow.addColorStop(1,'#f5bb6d00');c.fillStyle=glow;c.fillRect(sx-210,sy-210,420,420);
  c.strokeStyle='#b7cec211';c.lineWidth=1;c.beginPath();c.arc(sx,sy,46,0,7);c.stroke();c.beginPath();c.arc(sx,sy,40,0,7);c.stroke();
  for(let i=0;i<35;i++){const x=(i*193.3+130)%this.width,y=(i*71.7+20)%(this.height*.6);c.fillStyle='#c4ddd21b';c.fillRect(x,y,1,1);}
  c.fillStyle='#091e282b';c.beginPath();c.moveTo(0,this.height*.64);for(let x=0;x<=this.width+60;x+=60)c.lineTo(x,this.height*.54+Math.sin(x*.009)*30+Math.cos(x*.017)*22);c.lineTo(this.width,this.height);c.lineTo(0,this.height);c.fill();
  c.fillStyle='#45616433';for(let i=0;i<12;i++){const x=280+i*97,y=this.height*.45+Math.sin(i*2)*17;c.fillRect(x,y,18+i%3*11,120);this.line(vec(x+10,y),vec(x+10,y-40),'#49656a44',2);this.line(vec(x+10,y-40),vec(x+65,y-32),'#49656a44',2);}
 }
 landscape(w){const c=this.ctx;
  c.strokeStyle='#88b1b10b';c.lineWidth=1;
  for(let x=-200;x<1400;x+=40){c.beginPath();c.moveTo(x,0);c.lineTo(x,640);c.stroke();}
  for(let y=0;y<=640;y+=40){c.beginPath();c.moveTo(-200,y);c.lineTo(1400,y);c.stroke();}
  if(w.scene==='bridge'){
   const sea=c.createLinearGradient(0,515,0,680);sea.addColorStop(0,'#47777788');sea.addColorStop(1,'#112f3e');c.fillStyle=sea;c.fillRect(-400,550,2000,300);
   for(let i=0;i<35;i++){const x=210+(i*89)%700,y=555+(i*31)%140,len=15+(i*47)%60;this.line(vec(x+Math.sin(w.time+i)*6,y),vec(x+len,y),'#a7d7c518',1);}
   c.fillStyle='#142e38';c.beginPath();c.moveTo(220,600);c.lineTo(305,555);c.lineTo(341,590);c.lineTo(380,566);c.lineTo(424,610);c.closePath();c.fill();
  }
 }
 blueprint(w){const c=this.ctx;
  if(w.scene==='bridge'){
   this.dimension(210,850,211,'640 m / MODULAR TRUSS');
   c.setLineDash([4,7]);this.line(vec(935,210),vec(935,348),'#a4dfb366');c.setLineDash([]);
   this.text('DELIVERY',935,190,'#b5d2bc',10,'center');this.text('ZONE',935,204,'#83a89f',8,'center');
   c.fillStyle='#a3d1aa0c';c.fillRect(895,222,80,125);
   this.text('01',32,150,'#8badad16',100);this.text('NORTH CHANNEL',550,520,'#9cc9c34a',13,'center');
  }else if(w.scene==='tower'){
   c.setLineDash([5,6]);c.strokeStyle='#9ddab780';c.lineWidth=1;c.strokeRect(240,432,250,78);c.setLineDash([]);c.fillStyle='#9ddab70c';c.fillRect(240,432,250,78);
   this.text('RECOVERY ZONE',365,420,'#b3d4c1',11,'center');this.dimension(560,775,65,'07 / SIGNAL ARRAY');this.text('02',40,160,'#8badad16',100);
  }else{
   c.setLineDash([6,8]);this.line(vec(300,120),vec(720,120),'#a4dfb3aa',2);c.setLineDash([]);
   this.text('FLIGHT GATE / 283 m',715,106,'#a8d8c1',11,'right');this.text('03',45,160,'#8badad16',100);
   for(let y=160;y<500;y+=40){this.line(vec(870,y),vec(883,y),'#93bbb555',1);this.text(String(520-y),895,y+3,'#93bbb577',8);}
  }
 }
 dimension(x1,x2,y,label){this.line(vec(x1,y),vec(x2,y),'#99c5bc55');for(const x of [x1,x2])this.line(vec(x,y-5),vec(x,y+5),'#99c5bc77');this.text(label,(x1+x2)/2,y-9,'#a1c1b9',9,'center');}
 terrain(b,w){const c=this.ctx,x=b.p.x-b.width/2,y=b.p.y-b.height/2;
  c.fillStyle='#1a343a';c.fillRect(x,y,b.width,b.height+200);c.fillStyle='#39534e';c.fillRect(x,y,b.width,10);c.fillStyle='#758879';c.fillRect(x,y,b.width,3);
  c.save();c.beginPath();c.rect(x,y+12,b.width,b.height+200);c.clip();
  for(let i=0;i<14;i++){const yy=y+24+i*27;c.fillStyle=i%3===0?'#45605a55':'#264249';c.beginPath();c.moveTo(x,yy);for(let k=0;k<8;k++)c.lineTo(x+k*b.width/7,yy+Math.sin(k*2.1+i*5)*11);c.lineTo(x+b.width,yy+18);c.lineTo(x,yy+21);c.fill();}
  for(let i=0;i<24;i++){const xx=x+((i*97)%b.width),yy=y+30+(i*53)%(b.height+100);this.line(vec(xx,yy),vec(xx+14,yy+24),'#112a3277',2);}
  c.restore();
  c.fillStyle='#91b2a266';for(let i=0;i<b.width/24;i++){const xx=x+i*24;if(xx<0||xx>1120)continue;c.fillRect(xx,y-3,8,2);}
 }
 body(b,w){
  const c=this.ctx;if(b.p.y>1000)return;c.save();c.translate(b.p.x,b.p.y);c.rotate(b.angle);
  const colors=palette[b.kind]||palette.steel,hw=b.width/2,hh=b.height/2;
  c.shadowColor='#05171a66';c.shadowBlur=5;c.shadowOffsetY=4;
  if(b.radius){
   c.fillStyle=colors[0];c.strokeStyle=colors[1];c.lineWidth=b.kind==='hub'?1:2;c.beginPath();c.arc(0,0,b.radius,0,7);c.fill();c.stroke();c.shadowBlur=0;c.shadowOffsetY=0;
   if(b.kind==='wheel'){
    c.strokeStyle='#0a2028';c.lineWidth=3;for(let i=0;i<12;i++){const a=i*Math.PI/6;this.line(vec(Math.cos(a)*(b.radius-4),Math.sin(a)*(b.radius-4)),vec(Math.cos(a)*(b.radius-1),Math.sin(a)*(b.radius-1)),'#587074',2);}
    c.fillStyle='#8caa9c';c.beginPath();c.arc(0,0,10,0,7);c.fill();c.fillStyle='#1d3638';c.beginPath();c.arc(0,0,4,0,7);c.fill();
    for(let i=0;i<5;i++){const a=i*1.256;this.line(vec(Math.cos(a)*5,Math.sin(a)*5),vec(Math.cos(a)*9,Math.sin(a)*9),'#d1dec3',1);}
   }else if(b.kind==='weight'){c.beginPath();c.arc(0,0,b.radius-6,.5,5.5);c.strokeStyle='#8b9ca7';c.lineWidth=1;c.stroke();this.text('W',0,4,'#c3d4d4',11,'center');}
  }else{
   c.fillStyle=colors[0];c.strokeStyle=colors[1];c.lineWidth=1;c.fillRect(-hw,-hh,b.width,b.height);c.strokeRect(-hw,-hh,b.width,b.height);c.shadowBlur=0;c.shadowOffsetY=0;
   if(['steel','brace','deck'].includes(b.kind)){
    c.fillStyle='#0b252a66';c.fillRect(-hw+4,-hh+3,b.width-8,Math.max(1,b.height-6));c.fillStyle=colors[1];c.fillRect(-hw,-hh,b.width,1);
    for(const x of [-hw+5,hw-5]){c.fillStyle='#c8d1b7';c.beginPath();c.arc(x,0,1.8,0,7);c.fill();}
    if(b.kind==='deck'&&b.width>40){for(let x=-hw+12;x<hw-5;x+=16)this.line(vec(x,-hh),vec(x+4,-hh),'#d6bc7b',2);}
   }else if(b.kind==='crate'||b.kind==='wood'){
    c.strokeStyle='#412e2477';c.lineWidth=2;c.strokeRect(-hw+4,-hh+4,b.width-8,b.height-8);
    if(b.kind==='crate'){this.line(vec(-hw+3,-hh+3),vec(hw-3,hh-3),'#c7a16c',3);this.line(vec(hw-3,-hh+3),vec(-hw+3,hh-3),'#3d332a99',3);}
    else for(let x=-hw+4;x<hw;x+=5)this.line(vec(x,-hh+2),vec(x+1,hh-2),'#d0a47333',1);
   }else if(b.kind==='core'){
    c.fillStyle='#f6c675';c.fillRect(-hw+5,-hh+5,b.width-10,b.height-10);c.fillStyle='#876341';c.fillRect(-hw+9,-hh+9,b.width-18,b.height-18);
    c.shadowBlur=13;c.shadowColor='#ffd887';c.fillStyle='#ffdfa0';c.beginPath();c.moveTo(0,-hh*.43);c.lineTo(hw*.38,0);c.lineTo(0,hh*.43);c.lineTo(-hw*.38,0);c.closePath();c.fill();c.shadowBlur=0;
    for(const x of [-hw+3,hw-3])for(const y of [-hh+3,hh-3]){c.fillStyle='#fcdfa5';c.fillRect(x-1,y-1,2,2);}
   }else if(b.kind==='crawler'){
    c.fillStyle='#967049';c.fillRect(-hw,-hh+4,b.width,4);c.fillStyle='#aec7bc';c.fillRect(-hw+5,-hh-27,31,26);c.strokeStyle='#e2d9a8';c.strokeRect(-hw+5,-hh-27,31,26);c.fillStyle='#2e5559';c.fillRect(-hw+10,-hh-23,21,12);
    this.text('TW—08',0,4,'#4f4a33',8,'center');c.fillStyle='#feebbc';c.fillRect(hw-5,-hh+3,7,6);c.fillStyle='#66887f';c.fillRect(-hw-3,-hh+3,5,5);
   }else if(b.kind==='thruster'){
    c.fillStyle='#2d454d';c.fillRect(-hw+3,hh-10,b.width-6,14);c.fillStyle='#b5bfa0';c.fillRect(-hw+4,-hh+5,b.width-8,3);c.fillRect(-hw+4,-hh+12,b.width-8,3);
    if(w.running&&b.firing){const flicker=1+Math.sin(w.time*78+b.id)*.2,flame=48*flicker;c.shadowBlur=20;c.shadowColor='#ffab52';c.fillStyle='#ffb56c';c.beginPath();c.moveTo(-hw+4,hh+4);c.quadraticCurveTo(-hw,hh+flame*.45,0,hh+flame);c.quadraticCurveTo(hw,hh+flame*.45,hw-4,hh+4);c.fill();c.fillStyle='#fff0b8';c.beginPath();c.moveTo(-5,hh+3);c.lineTo(0,hh+flame*.7);c.lineTo(5,hh+3);c.fill();}
   }else if(b.kind==='pad'||b.kind==='gantry'){
    for(let x=-hw+5;x<hw;x+=16)this.line(vec(x,-hh+1),vec(x+8,Math.min(hh,-hh+10)),'#c1aa6b88',3);
   }
  }
  if(b.static&&b.kind!=='hub'&&b.kind!=='pad'&&b.kind!=='gantry'){c.fillStyle='#8af5cd';c.fillRect(-2,-2,4,4);}
  c.restore();
 }
 anchor(p){const c=this.ctx;c.save();c.translate(p.x,p.y);c.fillStyle='#91c4b5';c.beginPath();c.moveTo(0,-7);c.lineTo(-8,8);c.lineTo(8,8);c.closePath();c.fill();this.line(vec(-11,11),vec(11,11),'#91c4b5',2);for(let x=-10;x<10;x+=5)this.line(vec(x,11),vec(x-3,15),'#91c4b577');c.restore();}
 motion(w){const c=this.ctx;
  for(const b of w.bodies){
   if(!['core','crawler','weight'].includes(b.kind)||Math.hypot(b.v.x,b.v.y)<30)continue;
   if(b.kind!=='crawler'&&b.trail.length>2){c.strokeStyle=b.kind==='core'?'#f6cc8644':'#bed4d333';c.lineWidth=2;c.setLineDash([3,5]);c.beginPath();b.trail.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();c.setLineDash([]);}
   if(!this.stress)continue;
   const speed=Math.hypot(b.v.x,b.v.y),nx=b.v.x/speed,ny=b.v.y/speed,dist=Math.min(65,18+speed*.12),start=vec(b.p.x,b.p.y-b.height/2-16),end=vec(start.x+nx*dist,start.y+ny*dist);
   this.line(start,end,'#b1efceaa',1.3);this.line(end,vec(end.x-nx*7-ny*4,end.y-ny*7+nx*4),'#b1efceaa',1.3);this.line(end,vec(end.x-nx*7+ny*4,end.y-ny*7-nx*4),'#b1efceaa',1.3);
   if(b.kind==='crawler')this.text(`${Math.round(speed)} m/s`,start.x,start.y-9,'#b9d8bd',8);
  }
 }
 cable(j){const a=worldPoint(j.a,j.la),b=worldPoint(j.b,j.lb),c=this.ctx;c.strokeStyle=j.stress>.7?'#ffb77e':'#92d5bd';c.lineWidth=2;c.beginPath();c.moveTo(a.x,a.y);const sag=Math.max(0,j.rest-Math.hypot(a.x-b.x,a.y-b.y))*.4;c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+sag,b.x,b.y);c.stroke();}
 effects(w){const c=this.ctx;for(const e of w.effects){const a=e.life/e.total;c.globalAlpha=a;c.fillStyle=e.color;if(e.ring){c.strokeStyle=e.color;c.lineWidth=4*a;c.beginPath();c.arc(e.p.x,e.p.y,180*(1-a)+5,0,7);c.stroke();}else{c.fillRect(e.p.x,e.p.y,e.size,e.size);}}c.globalAlpha=1;}
 annotations(w){
  if(w.core&&w.core.p.y<850){const p=w.core.p;this.line(vec(p.x+22,p.y-17),vec(p.x+47,p.y-37),'#ecd29999');this.line(vec(p.x+47,p.y-37),vec(p.x+107,p.y-37),'#ecd29999');this.text('AMBER CORE',p.x+50,p.y-43,'#f2d395',8);}
  if(w.scene==='bridge'){this.text('FIXED ABUTMENT',205,392,'#84b4a0',8,'right');this.text('FIXED ABUTMENT',858,392,'#84b4a0',8);}
  if(w.won){const c=this.ctx;c.fillStyle='#122d2eea';c.fillRect(345,8,410,59);c.strokeStyle='#a6e6b588';c.strokeRect(345,8,410,59);this.text('EXPERIMENT COMPLETE',550,33,'#bdf7d2',14,'center');this.text('REBUILD · REFINE · TRY SOMETHING IMPOSSIBLE',550,52,'#91bbaa',8,'center');}
 }
 preview(input,w){const c=this.ctx,p=input.pointer;if(!p)return;
  if(input.start){const a=input.start.p,b=input.snapped||p;c.setLineDash([6,4]);this.line(a,b,input.tool==='rope'?'#9df4cd':'#ffca87',3);c.setLineDash([]);this.text(`${Math.round(Math.hypot(a.x-b.x,a.y-b.y))} m`,(a.x+b.x)/2,(a.y+b.y)/2-12,'#c7e0cd',10,'center');}
  if(input.tool==='blast'){c.beginPath();c.arc(p.x,p.y,68,0,7);c.strokeStyle='#ffba7877';c.lineWidth=1;c.stroke();this.line(vec(p.x-9,p.y),vec(p.x+9,p.y),'#ffd09c');this.line(vec(p.x,p.y-9),vec(p.x,p.y+9),'#ffd09c');}
  if(input.hover&&!input.hover.static){const b=input.hover;c.save();c.translate(b.p.x,b.p.y);c.rotate(b.angle);c.strokeStyle='#b2f0d399';c.lineWidth=1.5;c.setLineDash([4,3]);if(b.radius){c.beginPath();c.arc(0,0,b.radius+5,0,7);c.stroke();}else c.strokeRect(-b.width/2-4,-b.height/2-4,b.width+8,b.height+8);c.restore();}
  if(input.snapPoint){c.strokeStyle='#c5ffdf';c.lineWidth=1;c.beginPath();c.arc(input.snapPoint.x,input.snapPoint.y,8,0,7);c.stroke();}
 }
}
