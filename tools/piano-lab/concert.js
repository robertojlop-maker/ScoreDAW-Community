/* Grand piano, Yamaha C5. The unisons, their tuning and the two stages of
   decay are already in the stereo takes. Only one hammer strike per key.
   See CREDITS.md and scripts/build_grand.py for sources and preparation. */
(function (PL) {
  'use strict';
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const db=x=>10**(x/20);
  const stats={strikes:0,resumed:0,rests:0,restrikes:0,lifts:0,resonances:0,pedals:0,tails:0,hits:0,failed:0,late:0,cache:0,resident:0,voices:0,peakVoices:0,layers:Array(16).fill(0)};
  const pending=new WeakMap();
  const concert=PL.concert={
    stats:()=>({...stats,layers:[...stats.layers]}),
    // Offline contexts advance faster than disk. Finish scheduling the
    // sounds in this window before the host resumes its virtual clock.
    ready(ctx){const jobs=pending.get(ctx);return jobs?.size?Promise.all([...jobs]):null}
  };
  const size=buffer=>buffer.length*buffer.numberOfChannels*4;
  const path=name=>'samples/concert/'+name;
  const maxCache=96*1024*1024;
  async function load(onProgress){
    const map=await PL.loadAsset(path('concert.json'),'json');
    const sr=map.rate,decoder=new OfflineAudioContext(2,1,sr);
    const read=async name=>decoder.decodeAudioData(await PL.loadAsset(path(name+'.ogg'),'buffer'));
    const heads=[],list=Array.from({length:17},(_,i)=>i);
    let action,done=0,bytes=0;
    await Promise.all(Array.from({length:4},async()=>{
      while(list.length){
        const i=list.shift(),b=await read(i?'v'+i:'action');
        if(b.numberOfChannels!==2||b.sampleRate!==sr)throw Error('Unexpected grand piano recording');
        if(i)heads[i-1]=b;else action=b;
        bytes+=size(b);onProgress?.(++done/17);
      }
    }));
    stats.resident=bytes;
    // Only the attacks and mechanical sounds stay resident. Coalesce
    // requests from repeated keys and from multiple tracks.
    const cache=new Map(),requests=new Map(),queue=[];
    let active=0;
    function pump(){
      while(active<4&&queue.length){
        const {name,resolve}=queue.shift();active++;
        read(name).then(b=>{
          cache.set(name,b);stats.cache+=size(b);
          while(stats.cache>maxCache&&cache.size>1){
            const first=cache.keys().next().value;
            stats.cache-=size(cache.get(first));cache.delete(first);
          }
          resolve(b);
        }).catch(err=>{
          if(++stats.failed===1){
            console.warn('Grand piano sustain unavailable',name,err);
            window.SDAW?.toast?.('Some piano notes may end early. Check the concert piano files.');
          }
          resolve(null);
        }).finally(()=>{requests.delete(name);active--;pump()});
      }
    }
    function tail(name){
      const hit=cache.get(name);
      if(hit){stats.hits++;cache.delete(name);cache.set(name,hit);return Promise.resolve(hit)}
      if(!requests.has(name)){
        const job=new Promise(resolve=>queue.push({name,resolve}));
        requests.set(name,job);pump();
      }
      return requests.get(name);
    }
    return {meta:{id:'concert',name:'Yamaha C5 · 16 velocity layers',kind:'mic'},map,heads,action,tail};
  }
  concert.load=load;
  class Grand {
    constructor(sampler){
      this.host=sampler;this.ctx=sampler.ctx;this.out=sampler.out;this.lib=sampler.lib;
      this.live=new Set();this.byId=new Map();this.noises=new Set();
      this.ped=false;this.soft=false;this.toggle=0;this.lastNoise=-Infinity;
    }
    get P(){return this.host.P}
    action(kind,index,time,target,rate=1){
      const row=this.lib.map.action[kind][index];if(!row||target<.000002)return;
      const [start,frames,boost,rms]=row,sr=this.lib.map.rate;
      const src=this.ctx.createBufferSource(),gain=this.ctx.createGain();
      src.buffer=this.lib.action;src.playbackRate.value=rate;
      gain.gain.value=Math.min(.032,target/Math.max(boost*rms,.06));
      src.connect(gain).connect(this.out);
      this.noises.add(src);
      src.onended=()=>{this.noises.delete(src);src.disconnect();gain.disconnect()};
      src.start(time,start/sr,frames/sr);
    }
    clear(v){
      if(!this.live.delete(v))return;
      stats.voices--;v.tone.disconnect();v.g.disconnect();
      if(this.byId.get(v.id)===v)this.byId.delete(v.id);
    }
    end(v,t,sec){
      if(v.end<=t+sec)return;
      v.end=t+sec;v.held=false;v.sus=false;
      const a=v.g.gain;
      // A pending strike can still be cancelled by Stop.
      a.cancelScheduledValues(t);
      if(t<=v.start)a.setValueAtTime(0,t);
      else a.setTargetAtTime(0,t,sec/6);
      for(const s of v.playing)s.stop(v.end);
    }
    note(e){
      if(e.vel<=0)return;
      const c=this.ctx,P=this.P,{map,heads}=this.lib;
      const t=Math.max(c.currentTime,e.t);
      const key=clamp(Math.round((e.midi-21)/3),0,29);
      const touch=clamp(e.vel*(this.soft ? .76 :1),.008,1);
      const strike=clamp(Math.round(127*touch+(P.hammerVoice||0)*28),1,127);
      const layer=map.bounds.findIndex(top=>strike<=top);
      const r=map.keys[layer][key];
      const rate=2**((e.midi-r.key)/12)*(P.a4||440)/440;
      const sr=map.rate,elapsed=e.elapsed||0;
      const offset=Math.min(.03,(P.sampleStart||0)/1000)+elapsed*rate;
      if(offset>=r.frames/sr-.01)return;
      const tailOnly=offset>map.link/sr-.045;
      const begin=t+(map.link/sr-offset)/rate;
      const headEnd=t+(map.prefix/sr-offset)/rate;
      let oldest=null,voices=0;
      for(const old of this.live){
        if(old.end<=t)continue;
        if(old.midi===e.midi){
          // Residual vibration survives a repeated key, especially with pedal.
          stats.restrikes++;this.end(old,t,this.ped ? .31 :.14);
        }else{
          voices++;
          if(!oldest||(!old.held&&oldest.held)||old.held===oldest.held&&old.start<oldest.start)oldest=old;
        }
      }
      if(voices>=PL.CONFIG.maxSampleVoices&&oldest)this.end(oldest,t,.05);
      const g=c.createGain(),tone=c.createBiquadFilter();
      const prev=map.bounds[layer-1]||0,mid=(prev+1+map.bounds[layer])/2;
      tone.type='highshelf';tone.frequency.value=2550;
      tone.gain.value=(P.velTone??.5)*16*(strike-mid)/127-(this.soft?3:0);
      const level=.081*touch**((P.dynRange||38)/38)*db(map.trimDb[key]*.65);
      const amp=Math.min(.52/(r.pk*.78),level/(r.rms*.78));
      g.gain.value=amp;
      if(offset){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+.002)}
      tone.connect(g).connect(this.out);
      const head=c.createBufferSource(),tail=c.createBufferSource();
      const h=c.createGain(),d=c.createGain();
      const v={id:e.id,midi:e.midi,start:t,age:elapsed,level,vel:touch,g,tone,key,rate,held:true,sus:false,playing:new Set([head]),waiting:true,end:Infinity};
      this.live.add(v);this.byId.set(e.id,v);
      if(elapsed)stats.resumed++;else stats.strikes++;stats.layers[layer]++;stats.voices++;
      stats.peakVoices=Math.max(stats.peakVoices,this.live.size);
      for(const [source,bus] of [[head,h],[tail,d]]){
        source.playbackRate.value=rate;source.connect(bus).connect(tone);
        source.onended=()=>{
          v.playing.delete(source);source.disconnect();bus.disconnect();
          if(!v.waiting&&!v.playing.size)this.clear(v);
        };
      }
      head.buffer=heads[layer];h.gain.value=1;
      // A graceful stop remains in place if a file ever fails to arrive.
      if(!tailOnly){
        h.gain.setValueAtTime(1,headEnd-.045/rate);
        h.gain.linearRampToValueAtTime(0,headEnd-.008/rate);
        head.start(t,r.start/sr+offset,map.prefix/sr-offset);
      }else{v.playing.delete(head);head.disconnect();h.disconnect()}
      const job=this.lib.tail((layer+1)+'-'+r.key).then(b=>{
        const now=c.currentTime;
        if(!b||v.end<=Math.max(t,begin)||v.end<=now||!this.live.has(v))return;
        if(tailOnly){
          // Jump to the original position in the sustained take. A seek
          // must never strike the hammer again or loop into the next key.
          const at=Math.max(t,begin,now),skip=(at-begin)*rate;
          if(skip>=b.duration)return;
          tail.buffer=b;d.gain.setValueAtTime(0,at);d.gain.linearRampToValueAtTime(1,at+.02);
          tail.start(at,skip);
          if(isFinite(v.end))tail.stop(v.end);
          v.playing.add(tail);stats.tails++;
          return;
        }
        const at=Math.max(begin,now);
        if(now>begin)stats.late++;
        if(at>=headEnd-.04/rate)return;
        const f0=at+.025/rate,f1=Math.min(headEnd-.012/rate,f0+.098/rate);
        // Same take on both sides, so use complementary linear gains.
        h.gain.cancelScheduledValues(at);
        h.gain.setValueAtTime(1,f0);h.gain.linearRampToValueAtTime(0,f1);
        d.gain.setValueAtTime(0,at);d.gain.setValueAtTime(0,f0);d.gain.linearRampToValueAtTime(1,f1);
        tail.buffer=b;tail.start(at,(at-begin)*rate);
        if(isFinite(v.end))tail.stop(v.end);
        v.playing.add(tail);stats.tails++;
      }).finally(()=>{
        v.waiting=false;
        if(!v.playing.has(tail)){tail.disconnect();d.disconnect()}
        if(!v.playing.size)this.clear(v);
        pending.get(c)?.delete(job);
      });
      if(!pending.has(c))pending.set(c,new Set());
      pending.get(c).add(job);
    }
    release(v,t){
      if(!v.held&&!v.sus)return;
      v.held=false;v.sus=false;
      const P=this.P,age=v.age+Math.max(0,t-v.start);
      const damper=PL.damperTime(v.midi,false)*P.damperTime;
      stats.lifts++;
      const key=clamp(v.midi-21,0,87);
      this.action('key',key,t,P.releaseNoise*.0032*(.38+.62*v.vel)*Math.exp(-age*.24));
      if(damper<=0)return;  // undamped treble
      this.end(v,t,damper*1.84);
      if(v.key<=22&&P.stringReturn>0){
        const target=v.level*.095*P.stringReturn*Math.exp(-age*(.55+.008*(v.midi-21)));
        this.action(v.vel<.35?'soft':'strong',v.key,t,target,v.rate);
        stats.resonances++;
      }
    }
    send(list){
      for(const e of list){
        const t=Math.max(this.ctx.currentTime,e.t);
        if(e.type==='on')this.note(e);
        else if(e.type==='off'){
          const v=this.byId.get(e.id);
          if(!v||!v.held)continue;
          if(this.ped){v.sus=true;v.held=false;stats.rests++}
          else this.release(v,Math.max(t,v.start+.025));
        }else if(e.type==='soft')this.soft=e.v>=.5;
        else if(e.type==='pedal'){
          const down=e.v>=.5;if(down===this.ped)continue;
          this.ped=down;stats.pedals++;
          if(t-this.lastNoise>.13){
            if(down)this.toggle=1-this.toggle;
            this.action('pedal',(down?0:2)+this.toggle,t,this.P.pedalNoise*.0026);
            this.lastNoise=t;
          }
          if(!down)for(const v of this.live)if(v.sus)this.release(v,t);
        }
      }
    }
    stop(){
      const now=this.ctx.currentTime;
      for(const v of this.live){
        this.end(v,now,.035);
        if(!v.playing.size)this.clear(v);
      }
      for(const s of this.noises)s.stop(now+.012);
      this.ped=false;this.soft=false;this.byId.clear();this.lastNoise=-Infinity;
    }
  }
  concert.Player=Grand;
})(window.PL);
