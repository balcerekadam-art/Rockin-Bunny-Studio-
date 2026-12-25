/* Original six-track mono looper. Records input only; returns loop playback only.
   Shared sample clock, no lookahead, no microphone or network access. */
class RBSLooper extends AudioWorkletProcessor {
 constructor(){
  super();this.maxFrames=Math.floor(sampleRate*60);this.minFrames=Math.floor(sampleRate*.25);
  this.tracks=Array.from({length:6},()=>this.empty());this.length=0;this.phase=0;this.playing=false;this.recording=-1;this.armed=-1;this.count=0;this.tick=0;
  this.port.onmessage=e=>this.command(e.data);this.emit();
 }
 empty(){return{data:null,ready:false,muted:false,volume:.7,gain:.7};}
 valid(i){return Number.isInteger(i)&&i>=0&&i<6;}
 emit(){this.port.postMessage({type:"state",length:this.length,position:this.length?this.phase:this.count,playing:this.playing,recording:this.recording,armed:this.armed,rate:sampleRate,tracks:this.tracks.map(t=>({ready:t.ready,muted:t.muted,volume:t.volume}))});}
 clearAll(){this.tracks=Array.from({length:6},()=>this.empty());this.length=0;this.phase=0;this.playing=false;this.recording=-1;this.armed=-1;this.count=0;}
 resetIfEmpty(){if(!this.tracks.some(t=>t.ready)&&this.recording<0&&this.armed<0){this.length=0;this.phase=0;this.playing=false;this.count=0;}}
 finishFirst(){if(this.recording<0||this.length)return;const t=this.tracks[this.recording];if(this.count<this.minFrames){this.cancel();return;}this.length=this.count;t.ready=true;this.recording=-1;this.armed=-1;this.count=0;this.phase=0;this.playing=true;}
 cancel(){const i=this.recording>=0?this.recording:this.armed;if(i>=0){this.tracks[i].data=null;this.tracks[i].ready=false;}this.recording=-1;this.armed=-1;this.count=0;this.resetIfEmpty();}
 command(m){if(!m||typeof m!=="object")return;const i=m.track;
  switch(m.type){
   case "record":
    if(!this.valid(i)||this.tracks[i].ready||this.recording>=0||this.armed>=0)break;
    this.tracks[i].data=new Float32Array(this.length||this.maxFrames);
    if(this.length){this.armed=i;this.playing=true;}else{this.recording=i;this.count=0;this.playing=true;}
    break;
   case "finish":if(!this.length&&this.recording>=0)this.finishFirst();break;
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
  const input=inputs[0]?.[0],out=outputs[0]?.[0];if(!out)return true;
  for(let n=0;n<out.length;n++){
   const x=input?.[n]??0;let mix=0;
   if(!this.length&&this.recording>=0){this.tracks[this.recording].data[this.count++]=x;if(this.count>=this.maxFrames){this.finishFirst();}out[n]=0;continue;}
   if(this.length&&this.playing){
    if(this.armed>=0&&this.phase===0){this.recording=this.armed;this.armed=-1;this.count=0;}
    const edge=Math.min(1,this.phase/32,(this.length-1-this.phase)/32);
    for(const t of this.tracks){const target=t.muted?0:t.volume;t.gain+=(target-t.gain)*.008;if(t.ready)mix+=t.data[this.phase]*t.gain*edge;}
    if(this.recording>=0){this.tracks[this.recording].data[this.phase]=x;this.count++;}
    this.phase++;
    if(this.phase>=this.length){this.phase=0;if(this.recording>=0){this.tracks[this.recording].ready=true;this.recording=-1;this.count=0;} }
   }
   out[n]=mix;
  }
  this.tick+=out.length;if(this.tick>=4096){this.tick=0;this.emit();}
  return true;
 }
}
registerProcessor("rbs-six-track-looper",RBSLooper);
