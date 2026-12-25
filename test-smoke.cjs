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
  constructor(){this.gain={value:1,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},setTargetAtTime(v){this.value=v;}};this.outputs=[];this.fftSize=1024;}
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
}
const ids=['device','channel','start','stop','monitor','trim','volume','trimValue','volumeValue','message','appState','stateLabel','inputLevel','outputLevel','inputReading','outputReading','clip','rate','channels','baseLatency','outputLatency','capture'];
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
 els.monitor.events.click();assert.equal(read('monitoring'),true);assert.ok(read('master.gain.value')>0);
 modes[0].events.click();assert.equal(read('monitoring'),false);assert.equal(read('master.gain.value'),0);
 await els.stop.events.click();
 assert.equal(stopped,true);assert.equal(els.stateLabel.textContent,'Offline');
 denied=true;
 await els.start.events.click();
 assert.equal(els.stateLabel.textContent,'Check audio');
 assert.equal(read('context'),null);
 console.log('PASS: independent settings, persistence writes, channel routing, connect, monitoring, mode-switch mute, disconnect, permission error cleanup (mocked).');
})().catch(err=>{console.error(err);process.exitCode=1;});
