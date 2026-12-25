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
  constructor(){this.gain={value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}};this.frequency={...this.gain};this.Q={...this.gain};this.outputs=[];this.fftSize=1024;}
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
}
const ids=['device','channel','start','stop','monitor','trim','volume','trimValue','volumeValue','message','appState','stateLabel','inputLevel','outputLevel','inputReading','outputReading','clip','rate','channels','baseLatency','outputLatency','capture','ampModel','cabModel','ampSwitch','ampStyle','rackLabel','ampDrive','ampLow','ampMid','ampHigh','ampDriveValue','ampLowValue','ampMidValue','ampHighValue','qualityMode','qualityNote'];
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
 els.ampSwitch.events.click();assert.equal(read('ampGraph.bypass.gain.value'),0);assert.equal(read('ampGraph.ampOut.gain.value'),1);
 assert.ok(read('ampGraph.clean.gain.value')>0);
 els.ampDrive.value='8';els.ampDrive.events.input();assert.equal(read('ampPrefs.bass.drive'),8);
 els.ampLow.value='5';els.ampLow.events.input();assert.equal(read('ampGraph.low.gain.value'),5);
 els.cabModel.value='off';els.cabModel.events.change();assert.equal(read('ampGraph.cabDry.gain.value'),1);assert.equal(read('ampGraph.cabWet.gain.value'),0);
 for(const val of read('Array.from(shapeCache.values())')){assert.equal(val[2048],0);assert.ok(Array.from(val).every(x=>Number.isFinite(x)&&Math.abs(x)<=1.00001));}

 els.monitor.events.click();assert.equal(read('monitoring'),true);assert.ok(read('master.gain.value')>0);
 els.qualityMode.value='studio';els.qualityMode.events.change();assert.equal(read('ampGraph.shape.oversample'),'2x');assert.equal(read('master.gain.value'),0);assert.equal(read('monitoring'),false);assert.equal(storage['rbs.v0.2.quality'],'studio');
 assert.equal(read('ampPrefs.bass.drive'),8);assert.equal(read('ampPrefs.bass.low'),5);
 els.qualityMode.value='performance';els.qualityMode.events.change();assert.equal(read('ampGraph.shape.oversample'),'none');
 els.monitor.events.click();assert.equal(read('monitoring'),true);
 els.ampModel.value='valve-growl';els.ampModel.events.change();assert.equal(read('monitoring'),false);assert.equal(read('master.gain.value'),0);assert.equal(read('ampGraph.shapeModel'),'valve-growl');
 modes[0].events.click();assert.equal(read('monitoring'),false);assert.equal(read('master.gain.value'),0);assert.equal(read('ampGraph.bypass.gain.value'),1);assert.equal(read('ampPrefs.guitar.model'),'field-clean');
 modes[1].events.click();assert.equal(read('ampPrefs.bass.model'),'valve-growl');assert.equal(read('ampGraph.ampOut.gain.value'),1);
 await els.stop.events.click();
 assert.equal(stopped,true);assert.equal(els.stateLabel.textContent,'Offline');
 denied=true;
 await els.start.events.click();
 assert.equal(els.stateLabel.textContent,'Check audio');
 assert.equal(read('context'),null);
 console.log('PASS: independent settings, persistence writes, channel routing, connect, monitoring, mode-switch mute, disconnect, permission error cleanup, amp model isolation, bypass, drive, tone, cabinet routing, curve sanity and model-switch mute, quality selection, preservation of tone settings, safety mute and quality persistence (mocked).');
})().catch(err=>{console.error(err);process.exitCode=1;});
