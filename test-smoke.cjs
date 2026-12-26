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
  constructor(){this.gain={value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;}};this.frequency={...this.gain};this.Q={...this.gain};this.threshold={...this.gain};this.ratio={...this.gain};this.knee={...this.gain};this.attack={...this.gain};this.release={...this.gain};this.delayTime={...this.gain};this.outputs=[];this.fftSize=1024;}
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
  createConvolver(){return new Node();}
  createBuffer(channels,length,rate){const data=new Float32Array(length);return{length,sampleRate:rate,getChannelData:()=>data};}
  createOscillator(){const n=new Node();n.start=()=>{};n.stop=()=>{};return n;}
}
class TestOfflineContext extends TestContext{constructor(channels,length,rate){super();this.sampleRate=rate;this.length=length;}createBufferSource(){const node=new Node();node.start=()=>{this.renderInput=node.buffer;};return node;}async startRendering(){return this.renderInput;}}
const ids=['device','channel','start','stop','monitor','trim','volume','trimValue','volumeValue','message','appState','stateLabel','inputLevel','outputLevel','inputReading','outputReading','clip','rate','channels','baseLatency','outputLatency','capture','ampModel','cabModel','ampSwitch','ampStyle','rackLabel','ampDrive','ampLow','ampMid','ampHigh','ampDriveValue','ampLowValue','ampMidValue','ampHighValue','qualityMode','qualityNote','pedalModeLabel','octStatus','pedal-compressor-toggle','pedal-compressor-led','pedal-compressor-threshold','pedal-compressor-threshold-value','pedal-compressor-ratio','pedal-compressor-ratio-value','pedal-octaver-toggle','pedal-octaver-led','pedal-octaver-mix','pedal-octaver-mix-value','pedal-octaver-sub','pedal-octaver-sub-value','pedal-overdrive-toggle','pedal-overdrive-led','pedal-overdrive-drive','pedal-overdrive-drive-value','pedal-overdrive-tone','pedal-overdrive-tone-value','pedal-distortion-toggle','pedal-distortion-led','pedal-distortion-drive','pedal-distortion-drive-value','pedal-distortion-tone','pedal-distortion-tone-value','pedal-chorus-toggle','pedal-chorus-led','pedal-chorus-rate','pedal-chorus-rate-value','pedal-chorus-depth','pedal-chorus-depth-value','pedal-chorus-mix','pedal-chorus-mix-value','pedal-delay-toggle','pedal-delay-led','pedal-delay-time','pedal-delay-time-value','pedal-delay-feedback','pedal-delay-feedback-value','pedal-delay-mix','pedal-delay-mix-value','pedal-reverb-toggle','pedal-reverb-led','pedal-reverb-decay','pedal-reverb-decay-value','pedal-reverb-mix','pedal-reverb-mix-value','loopStatus','loopDuration','loopPlay','loopRestart','loopClearAll','loopProgress','loopPlayhead','loop-track-0','loop-state-0','loop-record-0','loop-mute-0','loop-clear-0','loop-volume-0','loop-level-0','loop-track-1','loop-state-1','loop-record-1','loop-mute-1','loop-clear-1','loop-volume-1','loop-level-1','loop-track-2','loop-state-2','loop-record-2','loop-mute-2','loop-clear-2','loop-volume-2','loop-level-2','loop-track-3','loop-state-3','loop-record-3','loop-mute-3','loop-clear-3','loop-volume-3','loop-level-3','loop-track-4','loop-state-4','loop-record-4','loop-mute-4','loop-clear-4','loop-volume-4','loop-level-4','loop-track-5','loop-state-5','loop-record-5','loop-mute-5','loop-clear-5','loop-volume-5','loop-level-5','drumPlay','drumFill','drumStatus','drumBpmRead','drumBpm','drumBpmValue','drumStyle','drumSection','drumBars','drumSync','drumSyncNote','drumIntensity','drumIntensityValue','drumVolume','drumVolumeValue','drumTap','learnStart','learnClear','learnStatus','learn-step-0','learn-step-1','learn-step-2','learn-step-3','learn-step-4','learn-step-5','learn-step-6','learn-step-7','learn-step-8','learn-step-9','learn-step-10','learn-step-11','learn-step-12','learn-step-13','learn-step-14','learn-step-15'];
ids.push("loopMode","loopBpm","loopBars","loopCountIn","loopClick","loopTimingNote","footTrack","footAction","footRecord","footLearn","footReset","footKeys","wavSource","wavPrepare","wavSave","wavStatus","perfRecord","perfSave","perfStatus");
ids.push("loopPlayClick","beatClock","barRead","beatMode","beatLamp0","beatLamp1","beatLamp2","beatLamp3");
ids.push("loopClickVolume","loopClickLevel","practiceBpm","practiceVolume","practiceLevel","practiceClock","practiceBeat","practiceStatus","practiceStart","practiceCopy","practiceLamp0","practiceLamp1","practiceLamp2","practiceLamp3");
ids.push("workflow","workflowNote","inputNote","sketchPanel","sketchTrack","sketchGuide","sketchApply","sketchRestore","sketchStatus","dryExportLabel","dryExport","performanceActions");
ids.push("mobileAudioCheck","mobileListen","mobileSpeaker","mobileBoost","mobileAudioStatus","mobileAudioLevels");
ids.push("mobileMic","mobileMaster","mobileMasterValue");
ids.push("mobileClickNote");
const els=Object.fromEntries(ids.map(id=>[id,new Element()]));
const modes=['guitar','bass'].map(m=>{const el=new Element();el.dataset.mode=m;return el;});
let storage={};let stopped=false;let denied=false;
const track={label:'Mock interface',getSettings(){return{channelCount:2,echoCancellation:false,noiseSuppression:false,autoGainControl:false};},addEventListener(){},stop(){stopped=true;}};
const sandbox={
  console,Float32Array,Math,Number,Array,JSON,String,setTimeout,clearTimeout,
  document:{getElementById:id=>els[id],querySelectorAll:()=>modes,addEventListener(){}},
  localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},
  window:{AudioContext:TestContext,OfflineAudioContext:TestOfflineContext,isSecureContext:true,addEventListener(){}},
  navigator:{audioSession:{type:"auto"},mediaDevices:{enumerateDevices:async()=>[],getUserMedia:async()=>{if(denied)throw Error('Permission denied');return {getAudioTracks:()=>[track],getTracks:()=>[track]};},addEventListener(){}}},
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
 assert.equal(JSON.parse(storage[read('key')]).bass.trim,4);
 await els.start.events.click();
 assert.equal(els.stateLabel.textContent,'Connected');
 assert.equal(read('master.gain.value'),0);
 assert.equal(read('splitter.outputs[0].index'),1);
 assert.equal(read('ampGraph.bypass.gain.value'),1);assert.equal(read('ampGraph.ampOut.gain.value'),0);
 assert.equal(read('ampGraph.shape.oversample'),'none');
 assert.equal(read('pedalGraph.octState'),'unavailable');assert.equal(read('loopEngineStatus'),'unavailable');
 for(const id of ['compressor','octaver','overdrive','distortion','chorus','delay','reverb']){assert.equal(read('pedalGraph.'+id+'.dry.gain.value'),1);assert.equal(read('pedalGraph.'+id+'.wet.gain.value'),0);}
 assert.equal(read('pedalGraph.preOut.outputs[0].target'),read('ampGraph.bypass'));
 els['pedal-overdrive-toggle'].events.click();assert.equal(read('pedalGraph.overdrive.dry.gain.value'),0);assert.equal(read('pedalGraph.overdrive.wet.gain.value'),1);
 els['pedal-overdrive-drive'].value='7';els['pedal-overdrive-drive'].events.input();assert.equal(read('pedalPrefs.bass.overdrive.drive'),7);
 els['pedal-delay-toggle'].events.click();assert.equal(read('pedalGraph.delay.dry.gain.value'),1);assert.equal(read('pedalGraph.delay.wet.gain.value'),.25);
 els['pedal-delay-feedback'].value='65';els['pedal-delay-feedback'].events.input();assert.equal(read('pedalGraph.echoFeedback.gain.value'),.65);
 els['pedal-reverb-toggle'].events.click();assert.equal(read('pedalGraph.reverb.wet.gain.value'),.18);assert.ok(read('pedalGraph.roomConvolver.buffer.length')>0);assert.ok(read('Array.from(pedalGraph.roomConvolver.buffer.getChannelData(0)).every(Number.isFinite)'));assert.ok(read('pedalGraph.roomGuard.curve.every(x=>Math.abs(x)<=.550001)'));assert.equal(read('pedalGraph.roomConvolver.normalize'),false);assert.equal(read('pedalGraph.roomGuard.outputs[0].target'),read('pedalGraph.reverb.wet'));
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
 denied=false;TestContext.prototype.audioWorklet={addModule:async()=>{}};sandbox.window.AudioWorkletNode=class extends Node{constructor(){super();this.parameters=new Map([['subTwo',{...this.gain}]]);this.port={onmessage:null,posted:[],postMessage(m){this.posted.push(m);}};}};
 await els.start.events.click();await Promise.resolve();
 assert.equal(read('pedalGraph.octState'),'ready');assert.equal(read('loopEngineStatus'),'ready');
 assert.equal(read('BAND_ASSISTANT_ENABLED'),false);
 els.drumPlay.events.click();assert.equal(read('loopGraph.node.port.posted.length'),0);
 assert.ok(!read('route.outputs.some(o=>o.target===loopGraph.node)'));
 assert.ok(read('guard.outputs.some(o=>o.target===loopGraph.mix)'));assert.ok(read('guard.outputs.some(o=>o.target===loopGraph.node)'));
 assert.equal(read('loopGraph.node.outputs[0].target'),read('loopGraph.mix'));
 assert.ok(read('loopGraph.peak.outputs.some(o=>o.target===loopGraph.recorder)'));
 els['loop-record-0'].events.click();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'record');assert.equal(read('loopGraph.node.port.posted.at(-1).track'),0);
 // Mock a completed loop, then clear it twice without calling a native dialog or disconnect.
 read('loopState.tracks[0].ready=true;loopState.length=48000;loopState.rate=48000;loopState.beatFrames=24000;loopState.playing=true;loopState.position=24000;refreshLooper()');
 assert.match(els.barRead.textContent,/Beat 2/);els.monitor.events.click();assert.equal(read('monitoring'),true);
 const beforeClear=read('context');const gainBefore=read('master.gain.value');
 const sentBefore=read('loopGraph.node.port.posted.length');els['loop-clear-0'].events.click();assert.equal(read('loopGraph.node.port.posted.length'),sentBefore);assert.match(els['loop-clear-0'].textContent,/again/);
 els['loop-clear-0'].events.click();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'clear');assert.equal(read('context'),beforeClear);assert.equal(read('master.gain.value'),gainBefore);assert.equal(read('monitoring'),true);
 els.loopClearAll.events.click();els.loopClearAll.events.click();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'clearAll');
 els.loopClick.checked=true;els.loopPlayClick.checked=false;els.loopClick.events.change();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'click');assert.equal(read('loopGraph.node.port.posted.at(-1).value'),true);
 read('loopState=blankLoop();refreshLooper()');
 els.practiceBpm.value='96';els.practiceStart.events.click();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'practice');assert.equal(read('loopGraph.node.port.posted.at(-1).bpm'),96);assert.equal(read('loopGraph.node.port.posted.at(-1).playing'),true);
 read('loopState.practicePlaying=true;loopState.practicePosition=30000;loopState.practiceBeatFrames=30000;refreshLooper()');assert.match(els.practiceBeat.textContent,/Beat 2/);assert.equal(els.practiceStart.textContent,'Stop click');
 els.practiceStart.events.click();assert.equal(read('loopGraph.node.port.posted.at(-1).playing'),false);
 els.practiceVolume.value='80';els.practiceVolume.events.input();assert.equal(els.loopClickVolume.value,'80');assert.equal(read('loopGraph.node.port.posted.at(-1).value'),.8);
 els.loopClickVolume.value='65';els.loopClickVolume.events.change();assert.equal(els.practiceVolume.value,'65');assert.equal(storage[read('clickVolumeKey')],'65');els.practiceCopy.events.click();assert.equal(els.loopBpm.value,'96');
 els['pedal-octaver-toggle'].events.click();assert.equal(read('pedalGraph.octaver.wet.gain.value'),.35);assert.equal(read('pedalGraph.octaver.dry.gain.value'),.65);
 els['pedal-octaver-sub'].value='50';els['pedal-octaver-sub'].events.input();assert.equal(read('pedalGraph.octNode.parameters.get("subTwo").value'),.5);
 await els.stop.events.click();
 els.workflow.value='mobile';els.workflow.events.change();assert.equal(read('workflow'),'mobile');assert.equal(els.sketchPanel.hidden,false);
 await els.start.events.click();await Promise.resolve();assert.equal(read('loopEngineStatus'),'ready');assert.equal(read('pedalGraph'),null);assert.equal(read('ampGraph'),null);assert.ok(read('trim.outputs.some(o=>o.target===guard)'));assert.ok(!read('guard.outputs.some(o=>o.target===loopGraph.mix)'));assert.ok(read('guard.outputs.some(o=>o.target===loopGraph.node)'));assert.equal(read('loopGraph.recorder'),undefined);assert.equal(els.workflow.disabled,true);assert.equal(read('navigator.audioSession.type'),'play-and-record');assert.equal(read('monitoring'),true);assert.ok(Math.abs(read('master.gain.value')-Math.pow(10,-6/20))<1e-8);assert.equal(read('prefs.bass.volume'),-32);
 els.sketchGuide.checked=true;els.sketchGuide.events.change();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'mobileGuide');
 read('loopState.tracks[0].ready=true;loopState.tracks[0].peak=.05;loopState.length=48000;loopState.playing=true;refreshLooper()');assert.match(els.mobileAudioLevels.textContent,/Take -26 dBFS/);read('mute(true);refreshLooper()');const savedGraph=read('loopGraph'),savedContext=read('context');await els.mobileListen.events.click();assert.equal(read('monitoring'),true);assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'restart');assert.equal(read('stream'),null);assert.equal(read('source'),null);assert.equal(read('context'),savedContext);assert.equal(read('loopGraph'),savedGraph);assert.equal(read('loopState.tracks[0].ready'),true);assert.equal(read('navigator.audioSession.type'),'playback');assert.equal(els.workflow.disabled,true);assert.equal(els.stop.disabled,false);assert.equal(els.mobileMic.textContent,'Enable microphone');assert.equal(els['loop-record-1'].disabled,true);els.mobileMaster.value='-2';els.mobileMaster.events.input();assert.equal(els.volume.value,'-2');assert.ok(Math.abs(read('master.gain.value')-Math.pow(10,-2/20))<1e-8);await els.mobileMic.events.click();assert.ok(read('stream'));assert.equal(read('loopGraph'),savedGraph);assert.equal(read('loopState.tracks[0].ready'),true);assert.equal(read('navigator.audioSession.type'),'play-and-record');assert.equal(els['loop-record-1'].disabled,false);await els.mobileMic.events.click();assert.equal(read('stream'),null);assert.equal(read('navigator.audioSession.type'),'playback');els.mobileBoost.checked=false;els.mobileBoost.events.change();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'mobileBoost');await els.mobileSpeaker.events.click();assert.match(els.message.textContent,/Speaker test played/);els.sketchApply.events.click();assert.equal(read('loopGraph.node.port.posted.at(-1).type'),'fx:source');assert.equal(read('sketchJob.track'),0);assert.equal(els.loopPlay.disabled,true);read('sketchJob=null;loopState=blankLoop();refreshLooper()');
 const rendered=await read('(async()=>{const settings=sketchSettings();settings.amp.enabled=true;for(const p of Object.values(settings.pedals))p.enabled=true;const original=Float32Array.from({length:4410},(_,i)=>.15*Math.sin(2*Math.PI*110*i/44100));const copy=original.slice();const output=await renderSketchTrack(original,44100,settings);return {length:output.length,finite:output.every(Number.isFinite),different:output.some((x,i)=>Math.abs(x-copy[i])>.001),originalUnchanged:original.every((x,i)=>x===copy[i])};})()');assert.equal(rendered.length,4410);assert.equal(rendered.finite,true);assert.equal(rendered.different,true);assert.equal(rendered.originalUnchanged,true);
 await els.stop.events.click();
 console.log('PASS: independent settings, persistence writes, channel routing, connect, monitoring, mode-switch mute, disconnect, permission error cleanup, amp model isolation, bypass, drive, tone, cabinet routing, curve sanity and model-switch mute, quality selection, preservation of tone settings, safety mute and quality persistence, seven dry bypasses, pedal settings and independent modes, feedback caps, octaver unavailable fallback, looper routing and controls (mocked).');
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

/* Exact sample-clock looper tests. No musical recordings or external input. */
let Looper,Recorder;const looperScope={AudioWorkletProcessor:class{constructor(){this.port={onmessage:null,posted:[],postMessage(m){this.posted.push(m);}};}},sampleRate:1000,Float32Array,Math,Number,Array,registerProcessor:(name,C)=>{if(name==="rbs-six-track-looper")Looper=C;else Recorder=C;}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'looper-worklet.js'),'utf8'),looperScope);
const l=new Looper(),run=(length,value)=>{const a=new Float32Array(length).fill(value),b=new Float32Array(length);l.process([[a]],[[b]]);return b;};
l.command({type:"record",track:0});let o=run(320,.2);assert.ok(o.every(x=>x===0));l.command({type:"finish"});assert.equal(l.length,320);assert.equal(l.tracks[0].ready,true);
run(50,0);assert.equal(l.phase,50);l.command({type:"record",track:1});assert.equal(l.armed,1);
run(270,.9);assert.equal(l.phase,0);assert.equal(l.armed,1);
o=run(320,.1);assert.equal(l.tracks[1].ready,true);assert.equal(l.phase,0);assert.ok(l.tracks[1].data.every(x=>Math.abs(x-.1)<1e-6));assert.ok(o[100]>.13&&o[100]<.15);
o=run(320,0);assert.ok(o[100]>.2&&o[100]<.22);
l.command({type:"mute",track:0,value:true});run(3200,0);o=run(320,0);assert.ok(o[100]>.06&&o[100]<.08);
l.command({type:"pause"});const p=l.phase;o=run(100,0);assert.equal(l.phase,p);assert.ok(o.every(x=>x===0));
l.command({type:"restart"});assert.equal(l.phase,0);assert.equal(l.playing,true);
l.command({type:"record",track:2});run(40,.4);l.command({type:"cancel"});assert.equal(l.tracks[2].ready,false);assert.equal(l.recording,-1);
l.command({type:"clearAll"});assert.equal(l.length,0);assert.equal(l.tracks.filter(t=>t.ready).length,0);
l.command({type:"record",track:0});run(100,.2);l.command({type:"finish"});assert.equal(l.length,0);assert.equal(l.recording,-1);
l.command({type:"record",track:5});run(60000,.1);assert.equal(l.length,60000);assert.equal(l.tracks[5].ready,true);
console.log("PASS: sample-accurate first loop, quantised layer, isolated recording, summing, mute, pause/restart, cancel, clear, minimum and maximum length.");

/* Original synth drummer + exact loop clock. */
const band=new Looper({processorOptions:{bandEnabled:true}}),go=(n,v=0)=>{const a=new Float32Array(n).fill(v),b=new Float32Array(n);band.process([[a]],[[b]]);return b;};
band.command({type:"drum:play"});
const drumOut=go(250);assert.ok(drumOut.some(x=>Math.abs(x)>.0001));assert.ok(drumOut.every(Number.isFinite));
band.command({type:"record",track:0});assert.equal(band.armed,0);assert.equal(band.firstTarget,4000);
go(1750);assert.equal(band.armed,0);go(4000,.17);assert.equal(band.length,4000);assert.ok(band.tracks[0].data.every(x=>Math.abs(x-.17)<.00001));assert.equal(band.phase,0);
assert.equal(band.drums.effectiveBpm(band),120);
band.command({type:"drum:section",value:"chorus"});go(2001);assert.equal(band.drums.section,"chorus");
band.command({type:"pause"});const silent=go(250);assert.ok(silent.every(x=>x===0));band.command({type:"drum:play"});assert.equal(band.playing,true);
band.command({type:"drum:stop"});assert.equal(band.drums.enabled,false);assert.equal(band.playing,true);
band.command({type:"clearAll"});band.command({type:"drum:bpm",value:100});band.command({type:"drum:bars",value:4});band.command({type:"drum:play"});band.command({type:"record",track:2});assert.equal(band.firstTarget,9600);band.command({type:"drum:stop"});assert.equal(band.armed,-1);assert.equal(band.firstTarget,0);
console.log("PASS: drum synthesis, exact bar recording, original input isolation, section transition, shared transport and stop/cancel.");

/* Adaptive onset learning: original test pulses, not musical recordings. */
const teacher=new Looper({processorOptions:{bandEnabled:true}});
teacher.command({type:"drum:learn"});assert.equal(teacher.drums.learning,true);
const practice=new Float32Array(5000),processed=new Float32Array(5000).fill(.03),result=new Float32Array(5000);
for(let start=200;start<4800;start+=500){for(let j=0;j<90;j++)practice[start+j]=.25*Math.exp(-j/18)*(j%2?1:-1);}
teacher.process([[processed],[practice]],[[result]]);
assert.ok(teacher.drums.onsets.length>=8);assert.ok(result.every(v=>v===0));
teacher.command({type:"drum:learn"});assert.equal(teacher.drums.learning,false);assert.ok(teacher.drums.learned.verse.length>=2);assert.ok(Math.abs(teacher.drums.bpm-120)<=3);
teacher.command({type:"drum:section",value:"chorus"});assert.equal(teacher.drums.learned.chorus,undefined);
teacher.command({type:"drum:learn"});teacher.process([[new Float32Array(500)],[new Float32Array(500)]],[[new Float32Array(500)]]);teacher.command({type:"drum:learn"});assert.match(teacher.drums.learnMessage,/Not enough/);
teacher.command({type:"drum:section",value:"verse"});teacher.command({type:"drum:clearLearn"});assert.equal(teacher.drums.learned.verse,undefined);
console.log("PASS: dry-input attack recognition, tempo estimate, section-specific learned rhythm, silence rejection and clear.");

/* Timed, export and local performance capture tests. */
const timed=new Looper();const step=(n,v)=>{const a=new Float32Array(n).fill(v),b=new Float32Array(n);timed.process([[a]],[[b]]);return b;};
timed.command({type:"drum:play"});assert.equal(timed.drums.enabled,false);
timed.command({type:"timing",value:{mode:"timed",bpm:120,bars:1,countIn:1,click:true}});timed.command({type:"record",track:0});assert.equal(timed.countIn,2000);assert.ok(step(2000,.9).some(x=>x!==0));assert.equal(timed.count,0);step(2000,.15);assert.equal(timed.length,2000);assert.ok(timed.tracks[0].data.every(x=>Math.abs(x-.15)<1e-6));timed.command({type:"export",track:0});let snap=timed.port.posted.findLast(m=>m.type==="export");assert.equal(snap.data.length,2000);assert.notEqual(snap.data.buffer,timed.tracks[0].data.buffer);timed.command({type:"export",track:-1});snap=timed.port.posted.findLast(m=>m.type==="export");assert.ok(Math.abs(snap.data[100]-.105)<1e-6);
const rec=new Recorder();rec.port.onmessage({data:{type:"start"}});let silence=new Float32Array(40000).fill(1);rec.process([[new Float32Array(40000).fill(.25)]],[[silence]]);assert.ok(silence.every(x=>x===0));rec.port.onmessage({data:{type:"stop"}});const take=rec.port.posted.at(-1);assert.equal(take.frames,40000);assert.equal(take.chunks.reduce((n,c)=>n+c.length,0),40000);assert.equal(take.chunks[1][12],.25);
console.log("PASS: parked band, timed count-in and automatic finish, isolated and mixed export, local performance recording.");

/* Free-mode clicks, playback independence, bar timing and click-free recording. */
const free=new Looper(),freeStep=(n,v)=>{const a=new Float32Array(n).fill(v),b=new Float32Array(n);free.process([[a]],[[b]]);return b;};
free.command({type:"timing",value:{mode:"free",bpm:120,bars:2,countIn:1,click:true,playClick:false}});free.command({type:"record",track:0});let met=freeStep(1000,.11);assert.ok(met.some(x=>x!==0));free.emit();let st=free.port.posted.at(-1);assert.equal(st.beatFrames,500);assert.equal(st.position,1000);free.command({type:"click",value:false,play:false});assert.ok(freeStep(1000,.11).every(x=>x===0));free.command({type:"finish"});assert.equal(free.length,2000);assert.ok(free.tracks[0].data.subarray(0,2000).every(x=>Math.abs(x-.11)<1e-6));free.command({type:"click",value:true,play:false});free.command({type:"mute",track:0,value:true});free.tracks[0].gain=0;assert.ok(freeStep(2000,0).every(x=>x===0));free.command({type:"record",track:1});assert.ok(freeStep(2000,.2).some(x=>x!==0));assert.ok(free.tracks[1].data.every(x=>Math.abs(x-.2)<1e-6));free.command({type:"clearAll"});assert.ok(freeStep(128,.3).every(x=>x===0));free.command({type:"timing",value:{mode:"timed",bpm:120,bars:1,countIn:1,click:false}});free.command({type:"record",track:0});assert.ok(freeStep(2000,.9).every(x=>x===0));assert.equal(free.count,0);assert.ok(freeStep(2000,.2).every(x=>x===0));assert.equal(free.length,2000);
console.log("PASS: free/timed metronome, independent playback click, click isolation, bar clock and silent count-in.");

/* Sample-clock stand-alone metronome and common click volume. */
const prac=new Looper(),pracStep=(n,v=0)=>{const a=new Float32Array(n).fill(v),b=new Float32Array(n);prac.process([[a]],[[b]]);return b;};
const peakOf=a=>Math.max(...Array.from(a,Math.abs));prac.command({type:"practice",playing:true,bpm:100});assert.equal(prac.practiceBeatFrames,600);assert.equal(prac.recording,-1);assert.equal(prac.playing,false);let p1=pracStep(600);assert.ok(peakOf(p1)>.1);assert.equal(prac.practicePosition,600);prac.command({type:"clickLevel",value:1});prac.command({type:"practice",playing:true,bpm:100});let p2=pracStep(600);assert.ok(Math.abs(peakOf(p2)/peakOf(p1)-2)<.00001);assert.ok(peakOf(p2)<=.7);prac.command({type:"clickLevel",value:0});assert.ok(pracStep(600).every(x=>x===0));prac.command({type:"clickLevel",value:1});prac.command({type:"practiceTempo",bpm:150});assert.equal(prac.practiceBeatFrames,400);assert.equal(prac.practicePosition,0);prac.command({type:"timing",value:{mode:"free",bpm:120,click:true,playClick:false}});prac.command({type:"record",track:0});assert.equal(prac.practicePlaying,false);assert.ok(peakOf(pracStep(500,.1))>.2);prac.command({type:"finish"});assert.ok(prac.tracks[0].data.subarray(0,500).every(x=>Math.abs(x-.1)<1e-6));prac.command({type:"practice",playing:true,bpm:90});assert.equal(prac.practicePlaying,false);prac.command({type:"pause"});prac.command({type:"practice",playing:true,bpm:90});assert.equal(prac.practicePlaying,true);prac.command({type:"play"});assert.equal(prac.practicePlaying,false);console.log("PASS: independent practice click, BPM, shared loudness, loop handover and click isolation.");

/* On-the-run: dry capture, silent speaker path during recording, non-destructive FX replacement and export. */
const mobile=new Looper({processorOptions:{mobile:true}}),mobileStep=(n,v)=>{const a=new Float32Array(n).fill(v),b=new Float32Array(n);mobile.process([[a]],[[b]]);return b;};
assert.equal(mobile.maxFrames,30000);mobile.command({type:"timing",value:{mode:"free",bpm:120,click:false,playClick:true}});mobile.command({type:"record",track:0});assert.ok(mobileStep(1000,.2).every(x=>x===0));mobile.command({type:"finish"});assert.equal(mobile.length,1000);assert.ok(mobile.tracks[0].data.subarray(0,1000).every(x=>Math.abs(x-.2)<1e-6));mobile.command({type:"fx:source",track:0,request:1});const dry=mobile.port.posted.findLast(x=>x.type==="fx:source");assert.equal(dry.data.length,1000);assert.equal(mobile.playing,false);mobile.command({type:"fx:apply",track:0,takeId:dry.takeId,request:1,data:new Float32Array(1000).fill(.4)});assert.equal(mobile.tracks[0].processed,true);assert.ok(Math.abs(mobile.tracks[0].data[100]-.4)<1e-6);mobile.command({type:"fx:source",track:0,request:2});assert.ok(Math.abs(mobile.port.posted.findLast(x=>x.type==="fx:source").data[100]-.2)<1e-6);mobile.command({type:"export",track:0,dry:true});assert.ok(Math.abs(mobile.port.posted.findLast(x=>x.type==="export").data[100]-.2)<1e-6);mobile.command({type:"fx:restore",track:0});assert.equal(mobile.tracks[0].processed,false);assert.ok(Math.abs(mobile.tracks[0].data[100]-.2)<1e-6);mobile.command({type:"record",track:1});assert.ok(mobileStep(1000,.1).every(x=>x===0));assert.equal(mobile.tracks[1].ready,true);mobile.command({type:"clearAll"});mobile.command({type:"timing",value:{mode:"timed",bpm:40,bars:8,countIn:1,click:true}});mobile.command({type:"record",track:0});assert.equal(mobile.armed,-1);assert.ok(mobile.port.posted.some(x=>x.type==="loop:error"));console.log("PASS: mobile dry capture and guide isolation, source snapshots, non-destructive apply, dry export, restore and memory cap.");

/* Verify mobile-only audition boost retains original PCM and reports capture peak. */
const quiet=new Looper({processorOptions:{mobile:true}}),quietStep=(n,v)=>{const a=new Float32Array(n).fill(v),b=new Float32Array(n);quiet.process([[a]],[[b]]);return b;};quiet.command({type:"record",track:0});assert.ok(quietStep(1000,.025).every(x=>x===0));quiet.command({type:"finish"});assert.ok(Math.abs(quiet.tracks[0].peak-.025)<1e-6);assert.equal(quiet.tracks[0].boost,8);const boosted=quietStep(1000,0);assert.ok(boosted[500]>.12);quiet.command({type:"mobileBoost",value:false});const unboosted=quietStep(2000,0);assert.ok(unboosted[1500]<.02);quiet.command({type:"export",track:0,dry:true});assert.ok(Math.abs(quiet.port.posted.findLast(m=>m.type==="export").data[100]-.025)<1e-6);console.log("PASS: mobile peak diagnostics, bounded quiet-take playback gain, dry PCM retained.");

/* Record/count-in click must remain audible on mobile with backing guide off. */
const mobileClick=new Looper({processorOptions:{mobile:true,mobileGuide:false,clickLevel:1}}), mStep=(n,v=0)=>{const a=new Float32Array(n).fill(v),b=new Float32Array(n);mobileClick.process([[a]],[[b]]);return b;};
mobileClick.command({type:"timing",value:{mode:"timed",bpm:120,bars:1,countIn:1,click:true,playClick:false}});mobileClick.command({type:"record",track:0});let countOut=mStep(2000,.9);assert.ok(countOut.some(x=>Math.abs(x)>.1));assert.equal(mobileClick.count,0);let recorded=mStep(2000,.2);assert.ok(recorded.some(x=>Math.abs(x)>.1));assert.equal(mobileClick.length,2000);assert.ok(mobileClick.tracks[0].data.every(x=>Math.abs(x-.2)<1e-6));mobileClick.command({type:"record",track:1});const layer=mStep(2000,.1);assert.ok(layer.some(x=>Math.abs(x)>.1));assert.ok(layer.slice(100,400).every(x=>x===0));assert.ok(mobileClick.tracks[1].data.every(x=>Math.abs(x-.1)<1e-6));mobileClick.command({type:"click",value:false,play:false});mobileClick.command({type:"record",track:2});assert.ok(mStep(2000,.1).every(x=>x===0));mobileClick.command({type:"mobileGuide",value:true});mobileClick.command({type:"record",track:3});assert.ok(mStep(2000,.1).slice(100,400).some(x=>Math.abs(x)>.01));console.log("PASS: audible mobile count-in and recording click independent of backing guide; click-off and dry loop isolation.");
