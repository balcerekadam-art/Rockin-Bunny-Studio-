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
 constructor(options){
  super();this.bandEnabled=!!options?.processorOptions?.bandEnabled;this.timing={mode:"free",bpm:120,bars:2,countIn:1,click:false,playClick:false};this.countIn=0;this.countInTotal=0;this.timedLoop=false;this.timedFirst=false;this.beatFrames=Math.round(sampleRate*.5);this.clickLevel=Number.isFinite(options?.processorOptions?.clickLevel)?Math.max(0,Math.min(1,options.processorOptions.clickLevel)):.5;this.practicePlaying=false;this.practiceBpm=120;this.practiceBeatFrames=Math.round(sampleRate*.5);this.practicePosition=0;this.mobile=!!options?.processorOptions?.mobile;this.mobileGuide=this.mobile&&!!options?.processorOptions?.mobileGuide;this.mobileBoost=options?.processorOptions?.mobileBoost!==false;this.inputPeak=0;this.outputPeak=0;this.nextTakeId=1;this.maxFrames=Math.floor(sampleRate*(this.mobile?30:60));this.minFrames=Math.floor(sampleRate*.25);
  this.tracks=Array.from({length:6},()=>this.empty());this.length=0;this.phase=0;this.playing=false;this.recording=-1;this.armed=-1;this.count=0;this.tick=0;this.firstTarget=0;this.drums=new RBSDrummer();
  this.port.onmessage=e=>this.command(e.data);this.emit();
 }
 empty(){return{data:null,original:null,takeId:0,processed:false,peak:0,originalPeak:0,boost:1,ready:false,muted:false,volume:.7,gain:.7};}
 valid(i){return Number.isInteger(i)&&i>=0&&i<6;}
 levelTrack(t){t.boost=t.peak>=.001?Math.max(1,Math.min(8,.65/t.peak)):1;}
 measureTrack(t){t.peak=0;for(let i=0;i<this.length;i++)t.peak=Math.max(t.peak,Math.abs(t.data[i]));this.levelTrack(t);}
 playbackGain(t){return this.mobile&&this.mobileBoost?t.boost:1;}
 emit(){this.port.postMessage({type:"state",length:this.length,position:this.length?this.phase:this.count,playing:this.playing,recording:this.recording,armed:this.armed,rate:sampleRate,maxFrames:this.maxFrames,inputPeak:this.inputPeak,outputPeak:this.outputPeak,targetLength:this.firstTarget,countIn:this.countIn,countInTotal:this.countInTotal,beatFrames:this.beatFrames,bars:this.length?Math.ceil(this.length/(4*this.beatFrames)):this.timedFirst?this.timing.bars:0,practicePlaying:this.practicePlaying,practiceBpm:this.practiceBpm,practiceBeatFrames:this.practiceBeatFrames,practicePosition:this.practicePosition,drums:this.drums.state(this),tracks:this.tracks.map(t=>({ready:t.ready,muted:t.muted,volume:t.volume,takeId:t.takeId,processed:t.processed,peak:t.peak,originalPeak:t.original?t.originalPeak:t.peak,boost:this.playbackGain(t)}))});}
 clearAll(){this.tracks=Array.from({length:6},()=>this.empty());this.length=0;this.phase=0;this.playing=false;this.recording=-1;this.armed=-1;this.count=0;this.firstTarget=0;this.countIn=0;this.timedFirst=this.timedLoop=false;}
 resetIfEmpty(){if(!this.tracks.some(t=>t.ready)&&this.recording<0&&this.armed<0){this.length=0;this.phase=0;this.playing=false;this.count=0;this.timedLoop=false;}}
 finishFirst(){if(this.recording<0||this.length)return;const t=this.tracks[this.recording];if(this.count<this.minFrames){this.cancel();return;}this.length=this.count;this.timedLoop=this.timedFirst;this.timedFirst=false;this.firstTarget=0;t.ready=true;if(this.mobile){t.takeId=this.nextTakeId++;this.levelTrack(t);}this.recording=-1;this.armed=-1;this.count=0;this.phase=0;this.playing=true;}
 cancel(){const i=this.recording>=0?this.recording:this.armed;if(i>=0){this.tracks[i].data=null;this.tracks[i].ready=false;}this.recording=-1;this.armed=-1;this.count=0;this.firstTarget=0;this.countIn=0;this.timedFirst=false;this.resetIfEmpty();}
 command(m){if(!m||typeof m!=="object")return;if(typeof m.type==="string"&&m.type.startsWith("drum:")){if(this.bandEnabled)this.drums.command(m,this);this.emit();return;}const i=m.track;
  switch(m.type){
   case "click":this.timing.click=!!m.value;this.timing.playClick=!!m.play;break;
   case "mobileBoost":if(this.mobile)this.mobileBoost=!!m.value;break;
   case "mobileGuide":if(this.mobile)this.mobileGuide=!!m.value;break;
   case "fx:source":{const t=this.valid(i)&&this.tracks[i];if(!this.mobile||!t?.ready||this.recording>=0||this.armed>=0){this.port.postMessage({type:"fx:error",request:m.request});break;}this.playing=false;const data=(t.original||t.data).slice(0,this.length);this.port.postMessage({type:"fx:source",track:i,takeId:t.takeId,request:m.request,rate:sampleRate,data},[data.buffer]);break;}
   case "fx:apply":{const t=this.valid(i)&&this.tracks[i];if(!this.mobile||!t?.ready||t.takeId!==m.takeId||this.recording>=0||this.armed>=0||this.playing||!(m.data instanceof Float32Array)||m.data.length!==this.length){this.port.postMessage({type:"fx:error",request:m.request});break;}if(!t.original){t.original=t.data;t.originalPeak=t.peak;}t.data=m.data;t.processed=true;this.measureTrack(t);this.port.postMessage({type:"fx:done",track:i,request:m.request});break;}
   case "fx:restore":{const t=this.valid(i)&&this.tracks[i];if(this.mobile&&t?.ready&&t.original&&this.recording<0&&this.armed<0){this.playing=false;t.data=t.original;t.original=null;t.processed=false;t.peak=t.originalPeak;this.levelTrack(t);}break;}
   case "clickLevel":if(Number.isFinite(m.value))this.clickLevel=Math.max(0,Math.min(1,m.value));break;
   case "practiceTempo":{const bpm=Math.max(40,Math.min(220,Number(m.bpm)||120));if(bpm!==this.practiceBpm){this.practiceBpm=bpm;this.practiceBeatFrames=Math.round(sampleRate*60/bpm);this.practicePosition=0;}break;}
   case "practice":if(!m.playing){this.practicePlaying=false;this.practicePosition=0;}else if(!this.playing&&this.recording<0&&this.armed<0){this.practiceBpm=Math.max(40,Math.min(220,Number(m.bpm)||120));this.practiceBeatFrames=Math.round(sampleRate*60/this.practiceBpm);this.practicePosition=0;this.practicePlaying=true;}break;
   case "timing":
    if(!this.length&&this.recording<0&&this.armed<0){const t=m.value||{};this.timing={mode:t.mode==="timed"?"timed":"free",bpm:Math.max(40,Math.min(220,Number(t.bpm)||120)),bars:[1,2,4,8].includes(Number(t.bars))?Number(t.bars):2,countIn:[0,1,2].includes(Number(t.countIn))?Number(t.countIn):1,click:!!t.click,playClick:!!t.playClick};this.beatFrames=Math.round(sampleRate*60/this.timing.bpm);}break;
   case "export":
    if(this.recording>=0||this.armed>=0||!this.length){this.port.postMessage({type:"export-error"});break;}
    {const mix=i===-1;if(!mix&&(!this.valid(i)||!this.tracks[i].ready)){this.port.postMessage({type:"export-error"});break;}const data=new Float32Array(this.length);if(mix){for(const t of this.tracks)if(t.ready&&!t.muted)for(let j=0;j<this.length;j++)data[j]+=t.data[j]*t.volume*this.playbackGain(t)*Math.min(1,j/32,(this.length-1-j)/32);}else data.set((m.dry&&this.mobile&&this.tracks[i].original?this.tracks[i].original:this.tracks[i].data).subarray(0,this.length));this.port.postMessage({type:"export",track:i,dry:!!m.dry,rate:sampleRate,data},[data.buffer]);}break;
   case "record":
    if((this.bandEnabled&&this.drums.learning)||!this.valid(i)||this.tracks[i].ready||this.recording>=0||this.armed>=0)break;
    this.practicePlaying=false;this.practicePosition=0;this.timedFirst=!this.length&&this.timing.mode==="timed";this.firstTarget=0;if(!this.length)this.beatFrames=Math.round(sampleRate*60/this.timing.bpm);if(this.timedFirst){this.firstTarget=this.beatFrames*4*this.timing.bars;if(this.firstTarget>this.maxFrames){this.firstTarget=0;this.timedFirst=false;this.port.postMessage({type:"loop:error",message:"Timed loop exceeds the mobile 30-second limit."});break;}this.countIn=this.countInTotal=this.beatFrames*4*this.timing.countIn;}else if(!this.length&&this.bandEnabled&&this.drums.enabled&&this.drums.sync)this.firstTarget=Math.min(this.maxFrames,this.drums.barFrames*this.drums.bars);
    this.tracks[i].peak=0;this.tracks[i].boost=1;this.tracks[i].data=new Float32Array(this.length||this.firstTarget||this.maxFrames);
    if(this.length||this.firstTarget){this.armed=i;this.playing=true;}else{this.recording=i;this.count=0;this.playing=true;}
    break;
   case "finish":if(!this.length&&this.recording>=0&&!this.firstTarget)this.finishFirst();break;
   case "cancel":this.cancel();break;
   case "play":if(this.length){this.practicePlaying=false;this.practicePosition=0;this.playing=true;}break;
   case "pause":if(this.recording<0&&this.armed<0)this.playing=false;break;
   case "restart":if(this.length&&this.recording<0&&this.armed<0){this.practicePlaying=false;this.practicePosition=0;this.phase=0;this.playing=true;}break;
   case "mute":if(this.valid(i))this.tracks[i].muted=!!m.value;break;
   case "volume":if(this.valid(i)&&Number.isFinite(m.value))this.tracks[i].volume=Math.max(0,Math.min(1,m.value));break;
   case "clear":if(this.valid(i)){if(i===this.recording||i===this.armed)this.cancel();this.tracks[i]=this.empty();this.resetIfEmpty();}break;
   case "clearAll":this.clearAll();break;
  }this.emit();
 }
 clickAt(frame,beatFrames=this.beatFrames){const p=frame%beatFrames,duration=Math.max(1,Math.floor(sampleRate*.04));if(p>=duration||this.clickLevel<=0)return 0;const accent=Math.floor(frame/beatFrames)%4===0;return .70*this.clickLevel*(accent?1:.8)*Math.sin(2*Math.PI*(accent?950:650)*p/sampleRate)*Math.min(1,p/Math.max(1,sampleRate*.0015))*Math.exp(-4*p/duration); }
 process(inputs,outputs){
  const input=inputs[0]?.[0],dry=inputs[1]?.[0],out=outputs[0]?.[0];if(!out)return true;
  for(let n=0;n<out.length;n++){
   const x=input?.[n]??0;if(this.mobile)this.inputPeak=Math.max(this.inputPeak,Math.abs(x));let mix=0,click=0;if(this.bandEnabled)this.drums.observe(dry?.[n]??0,this);
   if(!this.length&&this.armed>=0&&this.timedFirst&&this.countIn>0){out[n]=this.timing.click?this.clickAt(this.countInTotal-this.countIn):0;if(this.mobile)this.outputPeak=Math.max(this.outputPeak,Math.abs(out[n]));this.countIn--;continue;}
   if(!this.length&&this.armed>=0&&this.firstTarget&&(this.timedFirst||this.bandEnabled&&this.drums.freePos===0)){this.recording=this.armed;this.armed=-1;this.count=0;}
   if(!this.length&&this.recording>=0&&this.timing.click)click=this.clickAt(this.count);else if(this.length&&this.playing){const capturing=this.recording>=0||(this.armed>=0&&(this.mobile||this.phase===0));if(capturing?this.timing.click:this.timing.playClick)click=this.clickAt(this.phase);}
   if(this.practicePlaying&&!this.playing&&this.recording<0&&this.armed<0){click=this.clickAt(this.practicePosition,this.practiceBeatFrames);this.practicePosition=(this.practicePosition+1)%(this.practiceBeatFrames*4);}
   const drumSample=this.bandEnabled?this.drums.render(this):0;
   // Mobile headphone guide gates backing tracks only; recording click is independent.
   const suppressBacking=this.mobile&&!this.mobileGuide&&(this.recording>=0||this.armed>=0);
   if(!this.length&&this.recording>=0){const tr=this.tracks[this.recording];tr.data[this.count++]=x;if(this.mobile)tr.peak=Math.max(tr.peak,Math.abs(x));if(this.count>=(this.firstTarget||this.maxFrames)){this.finishFirst();}out[n]=click+(suppressBacking?0:drumSample);if(this.mobile)this.outputPeak=Math.max(this.outputPeak,Math.abs(out[n]));continue;}
   if(this.length&&this.playing){
    if(this.armed>=0&&this.phase===0){this.recording=this.armed;this.armed=-1;this.count=0;}
    const edge=Math.min(1,this.phase/32,(this.length-1-this.phase)/32);
    for(const t of this.tracks){const target=t.muted?0:t.volume*(this.mobile&&this.mobileBoost?t.boost:1);t.gain+=(target-t.gain)*.008;if(t.ready)mix+=t.data[this.phase]*t.gain*edge;}
    if(this.recording>=0){const tr=this.tracks[this.recording];tr.data[this.phase]=x;if(this.mobile)tr.peak=Math.max(tr.peak,Math.abs(x));this.count++;}
    this.phase++;
    if(this.phase>=this.length){this.phase=0;if(this.recording>=0){this.tracks[this.recording].ready=true;if(this.mobile){const tr=this.tracks[this.recording];tr.takeId=this.nextTakeId++;this.levelTrack(tr);}this.recording=-1;this.count=0;} }
   }
   out[n]=click+(suppressBacking?0:mix+drumSample);if(this.mobile)this.outputPeak=Math.max(this.outputPeak,Math.abs(out[n]));
  }
  this.tick+=out.length;if(this.tick>=4096){this.tick=0;this.emit();this.inputPeak=0;this.outputPeak=0;}
  return true;
 }
}
registerProcessor("rbs-six-track-looper",RBSLooper);

/* Session-only performance recording, tapped before the monitor volume. */
class RBSRecorder extends AudioWorkletProcessor{
 constructor(){super();this.active=false;this.chunks=[];this.chunk=null;this.used=0;this.count=0;this.limit=Math.floor(sampleRate*300);this.port.onmessage=e=>{if(e.data?.type==="start"&&!this.active){this.chunks=[];this.chunk=new Float32Array(32768);this.used=0;this.count=0;this.active=true;}else if(e.data?.type==="stop"&&this.active)this.finish();};}
 finish(){this.active=false;if(this.used)this.chunks.push(this.chunk.subarray(0,this.used));const chunks=this.chunks;this.chunks=[];this.chunk=null;this.port.postMessage({type:"performance",rate:sampleRate,frames:this.count,chunks},chunks.map(c=>c.buffer));}
 process(inputs,outputs){const out=outputs[0]?.[0],input=inputs[0]?.[0];if(out)out.fill(0);if(!this.active||!input)return true;for(let i=0;i<input.length&&this.active;i++){this.chunk[this.used++]=input[i];this.count++;if(this.used===this.chunk.length){this.chunks.push(this.chunk);this.chunk=new Float32Array(32768);this.used=0;}if(this.count>=this.limit)this.finish();}return true;}
}
registerProcessor("rbs-performance-recorder",RBSRecorder);
