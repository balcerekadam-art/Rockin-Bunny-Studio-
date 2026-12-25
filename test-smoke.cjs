/* Dependency-free logic smoke test: fake DOM and fake audio graph.
   Does not validate real browser audio, hardware routing, or latency. */
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

class Element {
  constructor(value='') { this.value=value;this.dataset={};this.style={};this.parentElement={clientWidth:300};this.options=[];this.events={};this.classList={toggle(){},remove(){}};this.disabled=false;this.textContent=''; }
  addEventListener(name,fn){this.events[name]=fn;}
  setAttribute(name,value){this[name]=value;}
  replaceChildren(...opts){this.options=opts;this.value=opts[0]?.value??'';}
  add(opt){this.options.push(opt);}
}
class Node {
  constructor(){this.gain={value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}};this.frequency={...this.gain};this.Q={...this.gain};this.threshold={...this.gain};this.ratio={...this.gain};this.knee={...this.gain};this.attack={...this.gain};this.release={...this.gain};this.delayTime={...this.gain};this.outputs=[];this.fftSize=1024;}
  connect(target,index){this.outputs.push({target,index});return target;}
  disconnect(){this.outputs=[];}
  getFloatTimeDomainData(buffer){buffer.fill(0);}
}
class TestContext {
  constructor(){this.state='suspended';this.currentTime=0;this.sampleRate=48000;this.baseLatency=.005;this.destination=new Node();}
  async resume(){this.state='running';}
  async close(){this.state='closed';}
  addEventListener(){}
  createGain(){return new Node();}
  createAnalyser(){return new Node();}
  createMediaStreamSource(){return new Node();}
  createChannelSplitter(){return new Node();}
  createWaveShaper(){return new Node();}
  createBiquadFilter(){return new Node();}
  createDynamicsCompressor(){return new Node();}
  createDelay(){return new Node();}
  createOscillator(){const n=new Node();n.start=()=>{};n.stop=()=>{};return n;}
}
const ids=['device','channel','start','stop','monitor','trim','volume','trimValue','volumeValue','message','appState','stateLabel','inputLevel','outputLevel','inputReading','outputReading','clip','rate','channels','baseLatency','outputLatency','capture','ampModel','cabModel','ampSwitch','ampStyle','rackLabel','ampDrive','ampLow','ampMid','ampHigh','ampDriveValue','ampLowValue','ampMidValue','ampHighValue','qualityMode','qualityNote','pedalModeLabel','octStatus','pedal-compressor-toggle','pedal-compressor-led','pedal-compressor-threshold','pedal-compressor-threshold-value','pedal-compressor-ratio','pedal-compressor-ratio-value','pedal-octaver-toggle','pedal-octaver-led','pedal-octaver-mix','pedal-octaver-mix-value','pedal-octaver-sub','pedal-octaver-sub-value','pedal-overdrive-toggle','pedal-overdrive-led','pedal-overdrive-drive','pedal-overdrive-drive-value','pedal-overdrive-tone','pedal-overdrive-tone-value','pedal-distortion-toggle','pedal-distortion-led','pedal-distortion-drive','pedal-distortion-drive-value','pedal-distortion-tone','pedal-distortion-tone-value','pedal-chorus-toggle','pedal-chorus-led','pedal-chorus-rate','pedal-chorus-rate-value','pedal-chorus-depth','pedal-chorus-depth-value','pedal-chorus-mix','pedal-chorus-mix-value','pedal-delay-toggle','pedal-delay-led','pedal-delay-time','pedal-delay-time-value','pedal-delay-feedback','pedal-delay-feedback-value','pedal-delay-mix','pedal-delay-mix-value','pedal-reverb-toggle','pedal-reverb-led','pedal-reverb-decay','pedal-reverb-decay-value','pedal-reverb-mix','pedal-reverb-mix-value'];
const els=Object.fromEntries(ids.map(id=>[id,new Element()]));
const modes=['guitar','bass'].map(m=>{const el=new Element();el.dataset.mode=m;return el;});
let storage={};let stopped=false;let denied=false;
const track={label:'Mock interface',getSettings(){return{channelCount:2,echoCancellation:false,noiseSuppression:false,autoGainControl:false};},addEventListener(){},stop(){stopped=true;}};
const sandbox={
  console,Float32Array,Math,Number,Array,JSON,String,
  document:{getElementById:id=>els[id],querySelectorAll:()=>modes,addEventListener(){}},
  localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},
  window:{AudioContext:TestContext,isSecureContext:true,addEventListener(){}},
  navigator:{mediaDevices:{enumerateDevices:async()=>[],getUserMedia:async()=>{if(denied)throw Error('Permission denied');return {getAudioTracks:()=>[track],getTracks:()=>[track]};},addEventListener(){}}},
  Option:class{constructor(label,value){this.label=label;this.value=value;}},
  requestAnimationFrame:()=>1,cancelAnimationFrame(){}
};
const js=fs.readFileSync(__dirname+'/index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1];
const runtime=vm.createContext(sandbox);vm.runInContext(js,runtime);
const read=code=>vm.runInContext(code,runtime);
(async()=>{
 assert.equal(read('mode'),'guitar');
 assert.equal(read('quality'),'performance');assert.equal(els.qualityMode.value,'performance');
 modes[1].events.click();
 els.trim.value='4';els.trim.events.input();
 els.volume.value='-32';els.volume.events.input();
 els.channel.value='2';els.channel.events.change();
 modes[0].events.click();
 assert.equal(els.trim.value,0);assert.equal(els.volume.value,-24);
 modes[1].events.click();assert.equal(els.trim.value,4);assert.equal(els.volume.value,-32);assert.equal(els.channel.value,'2');
 assert.equal(JSON.parse(Object.values(storage)[0]).bass.trim,4);
 await els.start.events.click();
 assert.equal(els.stateLabel.textContent,'Connected');
 assert.equal(read('master.gain.value'),0);
 assert.equal(read('splitter.outputs[0].index'),1);
 assert.equal(read('ampGraph.bypass.gain.value'),1);assert.equal(read('ampGraph.ampOut.gain.value'),0);
 assert.equal(read('ampGraph.shape.oversample'),'none');
 assert.equal(read('pedalGraph.octState'),'unavailable');
 for(const id of ['compressor','octaver','overdrive','distortion','chorus','delay','reverb']){assert.equal(read('pedalGraph.'+id+'.dry.gain.value'),1);assert.equal(read('pedalGraph.'+id+'.wet.gain.value'),0);}
 assert.equal(read('pedalGraph.preOut.outputs[0].target'),read('ampGraph.bypass'));
 els['pedal-overdrive-toggle'].events.click();assert.equal(read('pedalGraph.overdrive.dry.gain.value'),0);assert.equal(read('pedalGraph.overdrive.wet.gain.value'),1);
 els['pedal-overdrive-drive'].value='7';els['pedal-overdrive-drive'].events.input();assert.equal(read('pedalPrefs.bass.overdrive.drive'),7);
 els['pedal-delay-toggle'].events.click();assert.equal(read('pedalGraph.delay.dry.gain.value'),1);assert.equal(read('pedalGraph.delay.wet.gain.value'),.25);
 els['pedal-delay-feedback'].value='65';els['pedal-delay-feedback'].events.input();assert.equal(read('pedalGraph.echoFeedback.gain.value'),.65);
 els['pedal-reverb-toggle'].events.click();assert.ok(read('pedalGraph.comb.every(c=>c.feedback.gain.value<1)'));
 assert.equal(JSON.parse(storage['rbs.v0.3.pedalboard']).bass.overdrive.drive,7);
 els.ampSwitch.events.click();assert.equal(read('ampGraph.bypass.gain.value'),0);assert.equal(read('ampGraph.ampOut.gain.value'),1);
 assert.ok(read('ampGraph.clean.gain.value')>0);
 els.ampDrive.value='8';els.ampDrive.events.input();assert.equal(read('ampPrefs.bass.drive'),8);
 els.ampLow.value='5';els.ampLow.events.input();assert.equal(read('ampGraph.low.gain.value'),5);
 els.cabModel.value='off';els.cabModel.events.change();assert.equal(read('ampGraph.cabDry.gain.value'),1);assert.equal(read('ampGraph.cabWet.gain.value'),0);
 for(const val of read('Array.from(shapeCache.values())')){assert.equal(val[2048],0);assert.ok(Array.from(val).every(x=>Number.isFinite(x)&&Math.abs(x)<=1.00001));}

 els.monitor.events.click();assert.equal(read('monitoring'),true);assert.ok(read('master.gain.value')>0);
 els.qualityMode.value='studio';els.qualityMode.events.change();assert.equal(read('ampGraph.shape.oversample'),'2x');assert.equal(read('pedalGraph.overdrive.shape.oversample'),'2x');assert.equal(read('master.gain.value'),0);assert.equal(read('monitoring'),false);assert.equal(storage['rbs.v0.2.quality'],'studio');
 assert.equal(read('ampPrefs.bass.drive'),8);assert.equal(read('ampPrefs.bass.low'),5);
 els.qualityMode.value='performance';els.qualityMode.events.change();assert.equal(read('ampGraph.shape.oversample'),'none');
 els.monitor.events.click();assert.equal(read('monitoring'),true);
 els.ampModel.value='valve-growl';els.ampModel.events.change();assert.equal(read('monitoring'),false);assert.equal(read('master.gain.value'),0);assert.equal(read('ampGraph.shapeModel'),'valve-growl');
 modes[0].events.click();assert.equal(read('monitoring'),false);assert.equal(read('master.gain.value'),0);assert.equal(read('ampGraph.bypass.gain.value'),1);assert.equal(read('ampPrefs.guitar.model'),'field-clean');assert.equal(read('pedalGraph.overdrive.wet.gain.value'),0);
 modes[1].events.click();assert.equal(read('ampPrefs.bass.model'),'valve-growl');assert.equal(read('pedalGraph.overdrive.wet.gain.value'),1);assert.equal(read('ampGraph.ampOut.gain.value'),1);
 await els.stop.events.click();
 assert.equal(stopped,true);assert.equal(els.stateLabel.textContent,'Offline');
 denied=true;
 await els.start.events.click();
 assert.equal(els.stateLabel.textContent,'Check audio');
 assert.equal(read('context'),null);
 denied=false;TestContext.prototype.audioWorklet={addModule:async()=>{}};sandbox.window.AudioWorkletNode=class extends Node{constructor(){super();this.parameters=new Map([['subTwo',{...this.gain}]]);}};
 await els.start.events.click();await Promise.resolve();
 assert.equal(read('pedalGraph.octState'),'ready');
 els['pedal-octaver-toggle'].events.click();assert.equal(read('pedalGraph.octaver.wet.gain.value'),.35);assert.equal(read('pedalGraph.octaver.dry.gain.value'),.65);
 els['pedal-octaver-sub'].value='50';els['pedal-octaver-sub'].events.input();assert.equal(read('pedalGraph.octNode.parameters.get("subTwo").value'),.5);
 await els.stop.events.click();
 console.log('PASS: independent settings, persistence writes, channel routing, connect, monitoring, mode-switch mute, disconnect, permission error cleanup, amp model isolation, bypass, drive, tone, cabinet routing, curve sanity and model-switch mute, quality selection, preservation of tone settings, safety mute and quality persistence, seven dry bypasses, pedal settings and independent modes, feedback caps, octaver unavailable fallback (mocked).');
})().catch(err=>{console.error(err);process.exitCode=1;});

/* Check the divider against a fixed synthetic test signal, not a musical passage. */
const path=require('node:path');
let Divider;const workletScope={AudioWorkletProcessor:class{},sampleRate:44100,registerProcessor:(name,C)=>{Divider=C;},Math};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'octaver-worklet.js'),'utf8'),workletScope);
function dividerCheck(sub,expected){const divider=new Divider();let previous=0,transitions=0,firstSignal=-1,maxAfterSilence=0;const block=128,rate=44100;
 for(let b=0;b<Math.ceil(rate*2/block);b++){const input=new Float32Array(block),output=new Float32Array(block);for(let i=0;i<block;i++){const f=b*block+i;input[i]=f>=rate*.3&&f<rate*1.3?.2*Math.sin(2*Math.PI*100*f/rate):0;}
 divider.process([[input]],[[output]],{subTwo:[sub]});
 for(let i=0;i<block;i++){const f=b*block+i,y=output[i];assert.ok(Number.isFinite(y));if(Math.abs(y)>.001&&firstSignal<0)firstSignal=f;if(f>rate*.5&&f<rate*1.2&&y>0&&previous<0)transitions++;if(f>rate*1.6)maxAfterSilence=Math.max(maxAfterSilence,Math.abs(y));previous=y;}
 }assert.ok(firstSignal>=rate*.3&&firstSignal<rate*.35);assert.ok(Math.abs(transitions-expected*.7)<=2);assert.equal(maxAfterSilence,0);}
dividerCheck(0,50);dividerCheck(1,25);
console.log('PASS: octave-divider signal after silence, −1 and −2 octave rates, finite output, silence recovery.');
