/* Original six-track mono looper. Records input only; returns loop playback only.
   Shared sample clock, no lookahead, no microphone or network access. */

/* Original synthesised drum kit and deterministic rhythm generator. No samples. */
class RBSDrummer {
 constructor(){this.bpm=120;this.style="rock";this.section="verse";this.queued=null;this.intensity=.55;this.volume=.32;this.sync=true;this.bars=2;this.enabled=false;this.freePos=0;this.lastStep=-1;this.bar=0;this.fill=false;this.voices=[];this.barFrames=Math.round(sampleRate*240/this.bpm);this.kit=this.makeKit();this.learned={};this.learning=false;this.learnSection=null;this.onsets=[];this.learnMessage='Play a rhythm to teach the selected section.';this.learnFrames=0;this.fastK=1-Math.exp(-1/(sampleRate*.003));this.slowK=1-Math.exp(-1/(sampleRate*.065));}

 /* Attack detection on the dry selected instrument channel, independent of the drum/loop mix. */
 startLearning(loop){
  if(loop.recording>=0||loop.armed>=0){this.learnMessage="Finish or cancel the current loop recording first.";return;}
  this.enabled=false;this.voices=[];this.freePos=0;this.lastStep=-1;this.fill=false;
  if(this.queued){this.section=this.queued;this.queued=null;}
  this.learning=true;this.learnSection=this.section;this.learnFrames=0;this.onsets=[];this.fast=0;this.slow=0;this.armedAttack=true;this.lastAttack=-sampleRate;this.attackStrength=0;
  this.learnMessage="Listening… play a few bars of distinct notes or muted strums.";
 }
 observe(raw,loop){
  if(!this.learning)return;
  const a=Math.abs(raw||0);this.fast+=(a-this.fast)*this.fastK;this.slow+=(a-this.slow)*this.slowK;const now=this.learnFrames++;
  if(this.fast<Math.max(.001,this.slow*1.17))this.armedAttack=true;
  const strong=this.fast>Math.max(.0014,this.slow*1.65);
  if(this.armedAttack&&strong&&now-this.lastAttack>=sampleRate*.075){
   this.onsets.push({t:now,level:this.fast});this.armedAttack=false;this.lastAttack=now;
  }
  if(now>=sampleRate*15||this.onsets.length>=96)this.finishLearning(loop);
 }
 inferTempo(events,prior){
  const valid=[];for(let i=1;i<events.length;i++){const dt=(events[i].t-events[i-1].t)/sampleRate;if(dt>=.075&&dt<=2.4)valid.push(dt);}
  if(valid.length<2)return null;let best=null;
  for(let bpm=40;bpm<=220;bpm++){
   const step=15/bpm;let score=0;
   for(const dt of valid){const q=dt/step;const n=Math.max(1,Math.round(q));const err=Math.min(1,Math.abs(q-n));const typical=[1,2,3,4,6,8,12,16].includes(n);score+=err*err+(typical?0:.15);}
   score=score/valid.length+.035*Math.abs(Math.log(bpm/prior));
   if(!best||score<best.score)best={bpm,score};
  }
  return best;
 }
 finishLearning(loop){
  if(!this.learning)return;this.learning=false;
  if(this.onsets.length<3){this.learnMessage="Not enough distinct attacks. Try again with clearer single notes or muted strums.";return;}
  const lock=this.sync&&loop.length>0,prior=this.effectiveBpm(loop),fit=this.inferTempo(this.onsets,Math.max(40,Math.min(220,prior)));
  if(!fit){this.learnMessage="Could not estimate a steady rhythm. Try again.";return;}
  if(!lock)this.setTempo(fit.bpm);
  const bpm=lock?prior:fit.bpm,stepFrames=sampleRate*15/bpm,start=this.onsets[0].t,bins=Array(16).fill(0);
  for(const event of this.onsets){const q=Math.round((event.t-start)/stepFrames);bins[((q%16)+16)%16]+=1+Math.min(.5,event.level);}
  const chosen=bins.map((weight,i)=>({weight,i})).filter(x=>x.weight>0).sort((a,b)=>b.weight-a.weight||a.i-b.i).slice(0,7).map(x=>x.i);
  if(!chosen.includes(0))chosen.push(0);this.learned[this.learnSection]=chosen.sort((a,b)=>a-b);
  this.learnMessage="Learned "+this.learnSection+" from "+this.onsets.length+" attacks; "+(lock?"tempo locked to loop.":"estimated "+fit.bpm+" BPM.")+" Start drums to audition.";
 }

 makeKit(){let seed=918273;const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return ((seed>>>0)/4294967296)*2-1;};
 const make=(seconds,fn)=>{const a=new Float32Array(Math.max(1,Math.floor(sampleRate*seconds)));let phase=0,previous=0;for(let i=0;i<a.length;i++){const t=i/sampleRate,n=noise(),hp=n-previous;previous=n;const result=fn(t,n,hp,phase);phase=result[1];a[i]=Math.max(-1,Math.min(1,result[0]));}return a;};
 return {
 kick:make(.32,(t,n,h,p)=>{p+=2*Math.PI*(48+95*Math.exp(-t*45))/sampleRate;return[.88*Math.sin(p)*Math.exp(-t*15)+.09*h*Math.exp(-t*95),p];}),
 snare:make(.23,(t,n,h,p)=>{p+=2*Math.PI*180/sampleRate;return[(.28*Math.sin(p)*Math.exp(-t*31)+.42*n*Math.exp(-t*19)+.13*h*Math.exp(-t*65)),p];}),
 hat:make(.075,(t,n,h,p)=>[.29*h*Math.exp(-t*67),p]),
 open:make(.30,(t,n,h,p)=>[.20*h*Math.exp(-t*14),p]),
 tom:make(.37,(t,n,h,p)=>{p+=2*Math.PI*(87+65*Math.exp(-t*25))/sampleRate;return[.58*Math.sin(p)*Math.exp(-t*13)+.10*n*Math.exp(-t*80),p];}),
 crash:make(.75,(t,n,h,p)=>[.19*h*Math.exp(-t*5.4),p])
 };}
 effectiveBpm(loop){return this.sync&&loop.length?sampleRate*240*this.bars/loop.length:this.bpm;}
 state(loop){return{enabled:this.enabled,bpm:this.bpm,effectiveBpm:this.effectiveBpm(loop),style:this.style,section:this.section,queued:this.queued,intensity:this.intensity,volume:this.volume,sync:this.sync,bars:this.bars,fill:this.fill,learning:this.learning,learnCount:this.onsets.length,learnMessage:this.learnMessage,learned:this.learned[this.queued||this.section]||[],learnedSections:Object.keys(this.learned),playing:this.enabled&&(!this.sync||!loop.length||loop.playing)};}
 setTempo(v){const next=Math.max(40,Math.min(220,Math.round(v)));this.freePos=Math.floor(this.freePos*this.bpm/next);this.bpm=next;this.barFrames=Math.round(sampleRate*240/this.bpm);this.freePos%=this.barFrames;this.lastStep=-1;}
 command(m,loop){const v=m.value,locked=loop.recording>=0||loop.armed>=0;switch(m.type){
 case "drum:play":if(this.learning)this.finishLearning(loop);this.enabled=true;this.lastStep=-1;if(this.sync&&loop.length)loop.playing=true;break;
 case "drum:stop":this.enabled=false;this.voices=[];this.freePos=0;this.lastStep=-1;this.fill=false;if(this.queued){this.section=this.queued;this.queued=null;}if(loop.firstTarget)loop.cancel();break;
 case "drum:bpm":if(!locked&&Number.isFinite(v))this.setTempo(v);break;
 case "drum:style":if(["rock","metal","blues","funk","punk"].includes(v))this.style=v;break;
 case "drum:section":if(!this.learning&&["intro","verse","chorus","bridge","outro"].includes(v)){if(this.enabled){this.queued=v;}else{this.section=v;this.queued=null;}}break;
 case "drum:intensity":if(Number.isFinite(v))this.intensity=Math.max(0,Math.min(1,v));break;
 case "drum:volume":if(Number.isFinite(v))this.volume=Math.max(0,Math.min(1,v));break;
 case "drum:sync":if(!locked){this.sync=!!v;this.lastStep=-1;}break;
 case "drum:bars":if(!locked&&[1,2,4,8].includes(v)){this.bars=v;this.lastStep=-1;}break;
 case "drum:fill":if(this.enabled)this.fill=true;break;
 case "drum:learn":if(this.learning)this.finishLearning(loop);else this.startLearning(loop);break;
 case "drum:clearLearn":if(!this.learning){delete this.learned[this.queued||this.section];this.learnMessage="Learned rhythm cleared for this section.";}break;
 }}
 hit(id,velocity){if(this.voices.length>=16)this.voices.shift();this.voices.push({buffer:this.kit[id],at:0,velocity:Math.max(0,Math.min(1,velocity))});}
 trigger(step){if(step===0){this.bar++;if(this.bar>1){if(this.queued){this.section=this.queued;this.queued=null;}}if(this.section==="chorus"||this.section==="intro")this.hit("crash",.65);}
 const intensity=this.intensity,section=this.section,half=section==="bridge",sparse=section==="intro"||section==="outro",loud=section==="chorus",weight=.52+intensity*.39+(loud?.08:0);
 const kick={
 rock:[0,6,8,10],metal:[0,2,3,6,8,10,11,14],blues:[0,8,10],funk:[0,3,6,8,11,14],punk:[0,2,6,8,10,14]
 }[this.style];
 const learned=this.learned[section];
 if((learned|| (sparse?[0,8]:half?[0,6,10]:kick)).includes(step))this.hit("kick",weight*(step===0?1:.86));
 const backbeat=half?[8]:[4,12];if(backbeat.includes(step))this.hit("snare",weight*.83);
 if(!sparse&&intensity>.7&&this.style==="funk"&&[3,7,15].includes(step))this.hit("snare",.25);
 const dense=(this.style==="metal"||this.style==="funk")&&intensity>.55;
 if(step%(sparse?4:dense?1:2)===0)this.hit(loud&&step===14?"open":"hat",(.25+intensity*.33)*(step%4===0?1:.7));
 const filling=this.fill||!!this.queued||(intensity>.58&&this.bar%4===0);
 if(filling&&step>=12){if([12,14,15].includes(step))this.hit(step===15?"snare":"tom",.62+intensity*.28);if(step===15)this.fill=false;}
 }
 render(loop){const synced=this.sync&&loop.length>0,playing=this.enabled&&(!synced||loop.playing);
 if(!playing){this.voices=[];this.lastStep=-1;return 0;}
 const index=synced?Math.min(this.bars*16-1,Math.floor(loop.phase*this.bars*16/loop.length)):Math.min(15,Math.floor(this.freePos*16/this.barFrames));
 if(index!==this.lastStep){this.trigger(index%16);this.lastStep=index;}
 if(!synced){this.freePos++;if(this.freePos>=this.barFrames)this.freePos=0;}
 let sum=0;for(let i=this.voices.length-1;i>=0;i--){const v=this.voices[i];sum+=v.buffer[v.at++]*v.velocity;if(v.at>=v.buffer.length)this.voices.splice(i,1);}
 return sum*this.volume*.8;
 }
}

class RBSLooper extends AudioWorkletProcessor {
 constructor(){
  super();this.maxFrames=Math.floor(sampleRate*60);this.minFrames=Math.floor(sampleRate*.25);
  this.tracks=Array.from({length:6},()=>this.empty());this.length=0;this.phase=0;this.playing=false;this.recording=-1;this.armed=-1;this.count=0;this.tick=0;this.firstTarget=0;this.drums=new RBSDrummer();
  this.port.onmessage=e=>this.command(e.data);this.emit();
 }
 empty(){return{data:null,ready:false,muted:false,volume:.7,gain:.7};}
 valid(i){return Number.isInteger(i)&&i>=0&&i<6;}
 emit(){this.port.postMessage({type:"state",length:this.length,position:this.length?this.phase:this.count,playing:this.playing,recording:this.recording,armed:this.armed,rate:sampleRate,targetLength:this.firstTarget,drums:this.drums.state(this),tracks:this.tracks.map(t=>({ready:t.ready,muted:t.muted,volume:t.volume}))});}
 clearAll(){this.tracks=Array.from({length:6},()=>this.empty());this.length=0;this.phase=0;this.playing=false;this.recording=-1;this.armed=-1;this.count=0;this.firstTarget=0;}
 resetIfEmpty(){if(!this.tracks.some(t=>t.ready)&&this.recording<0&&this.armed<0){this.length=0;this.phase=0;this.playing=false;this.count=0;}}
 finishFirst(){if(this.recording<0||this.length)return;const t=this.tracks[this.recording];if(this.count<this.minFrames){this.cancel();return;}this.length=this.count;this.firstTarget=0;t.ready=true;this.recording=-1;this.armed=-1;this.count=0;this.phase=0;this.playing=true;}
 cancel(){const i=this.recording>=0?this.recording:this.armed;if(i>=0){this.tracks[i].data=null;this.tracks[i].ready=false;}this.recording=-1;this.armed=-1;this.count=0;this.firstTarget=0;this.resetIfEmpty();}
 command(m){if(!m||typeof m!=="object")return;if(typeof m.type==="string"&&m.type.startsWith("drum:")){this.drums.command(m,this);this.emit();return;}const i=m.track;
  switch(m.type){
   case "record":
    if(this.drums.learning||!this.valid(i)||this.tracks[i].ready||this.recording>=0||this.armed>=0)break;
    this.firstTarget=!this.length&&this.drums.enabled&&this.drums.sync?Math.min(this.maxFrames,this.drums.barFrames*this.drums.bars):0;
    this.tracks[i].data=new Float32Array(this.length||this.firstTarget||this.maxFrames);
    if(this.length||this.firstTarget){this.armed=i;this.playing=true;}else{this.recording=i;this.count=0;this.playing=true;}
    break;
   case "finish":if(!this.length&&this.recording>=0&&!this.firstTarget)this.finishFirst();break;
   case "cancel":this.cancel();break;
   case "play":if(this.length)this.playing=true;break;
   case "pause":if(this.recording<0&&this.armed<0)this.playing=false;break;
   case "restart":if(this.length&&this.recording<0&&this.armed<0){this.phase=0;this.playing=true;}break;
   case "mute":if(this.valid(i))this.tracks[i].muted=!!m.value;break;
   case "volume":if(this.valid(i)&&Number.isFinite(m.value))this.tracks[i].volume=Math.max(0,Math.min(1,m.value));break;
   case "clear":if(this.valid(i)){if(i===this.recording||i===this.armed)this.cancel();this.tracks[i]=this.empty();this.resetIfEmpty();}break;
   case "clearAll":this.clearAll();break;
  }this.emit();
 }
 process(inputs,outputs){
  const input=inputs[0]?.[0],dry=inputs[1]?.[0],out=outputs[0]?.[0];if(!out)return true;
  for(let n=0;n<out.length;n++){
   const x=input?.[n]??0;let mix=0;this.drums.observe(dry?.[n]??0,this);
   if(!this.length&&this.armed>=0&&this.firstTarget&&this.drums.freePos===0){this.recording=this.armed;this.armed=-1;this.count=0;}
   const drumSample=this.drums.render(this);
   if(!this.length&&this.recording>=0){this.tracks[this.recording].data[this.count++]=x;if(this.count>=(this.firstTarget||this.maxFrames)){this.finishFirst();}out[n]=drumSample;continue;}
   if(this.length&&this.playing){
    if(this.armed>=0&&this.phase===0){this.recording=this.armed;this.armed=-1;this.count=0;}
    const edge=Math.min(1,this.phase/32,(this.length-1-this.phase)/32);
    for(const t of this.tracks){const target=t.muted?0:t.volume;t.gain+=(target-t.gain)*.008;if(t.ready)mix+=t.data[this.phase]*t.gain*edge;}
    if(this.recording>=0){this.tracks[this.recording].data[this.phase]=x;this.count++;}
    this.phase++;
    if(this.phase>=this.length){this.phase=0;if(this.recording>=0){this.tracks[this.recording].ready=true;this.recording=-1;this.count=0;} }
   }
   out[n]=mix+drumSample;
  }
  this.tick+=out.length;if(this.tick>=4096){this.tick=0;this.emit();}
  return true;
 }
}
registerProcessor("rbs-six-track-looper",RBSLooper);
