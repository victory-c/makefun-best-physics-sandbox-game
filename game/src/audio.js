// Short, original Web Audio transients, only after the player opts in.
export class Sound{
 constructor(){this.enabled=false;this.ctx=null;this.last=0;}
 enable(value){this.enabled=value;if(value){this.ctx??=new (window.AudioContext||window.webkitAudioContext)();this.ctx.resume().catch(()=>{});}}
 hit(strength){if(!this.enabled||!this.ctx)return;const now=this.ctx.currentTime;if(now-this.last<.055)return;this.last=now;
  const oscillator=this.ctx.createOscillator(),gain=this.ctx.createGain();oscillator.type='triangle';oscillator.frequency.setValueAtTime(80+80/Math.max(.5,strength),now);oscillator.frequency.exponentialRampToValueAtTime(28,now+.15);
  gain.gain.setValueAtTime(Math.min(.13,strength*.035),now);gain.gain.exponentialRampToValueAtTime(.001,now+.18);oscillator.connect(gain);gain.connect(this.ctx.destination);oscillator.start(now);oscillator.stop(now+.2);
 }
 success(){if(!this.enabled||!this.ctx)return;for(const [i,f] of [261.63,329.63,392,523.25].entries()){const t=this.ctx.currentTime+i*.1,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.frequency.value=f;o.type='sine';g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g);g.connect(this.ctx.destination);o.start(t);o.stop(t+.45);}}
}
