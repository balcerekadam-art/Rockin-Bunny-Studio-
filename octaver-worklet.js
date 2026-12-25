/* Original monophonic sub-octave divider. Tracks positive crossings after
   externally applied fundamental filtering; no lookahead or recorded samples. */
class RBSOctaveDivider extends AudioWorkletProcessor {
 static get parameterDescriptors(){return [{name:"subTwo",defaultValue:0,minValue:0,maxValue:1,automationRate:"k-rate"}];}
 constructor(){super();this.env=0;this.armed=false;this.p1=1;this.p2=1;this.frames=0;this.active=false;this.release=Math.exp(-1/(sampleRate*.038));this.attack=Math.exp(-1/(sampleRate*.002));}
 process(inputs,outputs,parameters){
  const input=inputs[0]?.[0],out=outputs[0]?.[0];if(!out)return true;
  const sub=parameters.subTwo?.[0]??0, minPeriod=Math.max(2,Math.floor(sampleRate/1300)), maxPeriod=Math.floor(sampleRate*.095);
  for(let i=0;i<out.length;i++){
   const x=input?.[i]??0, a=Math.abs(x);
   this.env=a>this.env?this.attack*this.env+(1-this.attack)*a:this.release*this.env+(1-this.release)*a;
   this.frames=Math.min(maxPeriod+1,this.frames+1);
   const threshold=Math.max(.00018,this.env*.14);
   if(x < -threshold)this.armed=true;
   if(this.armed&&x>threshold&&this.frames>=minPeriod&&this.env>.0003){this.armed=false;this.frames=0;this.p1=-this.p1;if(this.p1===1)this.p2=-this.p2;this.active=true;}
   if(this.frames>maxPeriod)this.active=false;if(this.env<.00015){this.active=false;this.armed=false;}
   // Envelope-controlled square divider; downstream low-pass softens harmonics.
   out[i]=this.active?Math.min(.8,this.env*1.35)*(this.p1*(1-sub)+this.p2*sub):0;
  }
  return true;
 }
}
registerProcessor("rbs-octave-divider",RBSOctaveDivider);
