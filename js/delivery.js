// Performance of the existing take. Score, dry PCM and the singer cache stay intact.
(function(D){
 'use strict';
 const V=D.delivery={}, choices=V.choices=[
 ['natural','Natural · original take'],['airy','Airy · light and open'],['soft','Soft · close and warm'],
 ['strong','Powerful · firm attack'],['bright','Bright · high presence'],['veil','Choir · soft and floating'],['velvet','Dark · rich low mids'],['swell','Tender to powerful · swell']];
 // Low shelf, presence, air, level in dB. Extra movement follows syllable boundaries.
 const tone={veil:[-1.2,-3.8,1.5,0],natural:[0,0,0,0],airy:[-3,-1,4.2,-1.7],soft:[1,-2,-2,-3.2],strong:[.65,2.5,.5,1.6],bright:[-2,2.2,2.4,0],velvet:[2.6,-1,-2,0],swell:[.6,.8,.3,-1]};
 V.assign=(t,start,end,kind)=>{
   const vv=t.params.vv;
   if(!Object.hasOwn(tone,kind))return;
   const keep=[];
   for(const p of vv.deliveryParts||[]){
     if(p.end<=start||p.start>=end)keep.push(p);
     else{
       if(p.start<start)keep.push({...p,end:start});
       if(p.end>end)keep.push({...p,start:end});
     }
   }
   if(kind!==(vv.delivery||'natural'))keep.push({start,end,kind});
   vv.deliveryParts=keep.sort((a,b)=>a.start-b.start);
 };
 V.menu=t=>{
   if(!t||!D.d26.is(t))return D.toast('Select a singer track first.');
   if(t.frozen)return D.toast('Unfreeze the singer first.');
   const vv=t.params.vv,el=D.el;
   const back=el('div',{class:'modal-back',onmousedown:e=>{if(e.target===back)back.remove()}});
   const select=el('select',{'aria-label':'Vocal delivery','data-order':'keep'},choices.map(([v,n])=>el('option',{value:v,selected:v===(vv.delivery||'natural')},n)));
   const reset=el('input',{type:'checkbox',checked:true});
   const apply=()=>{
     D.store.mutate('Vocal delivery',()=>{vv.delivery=select.value;if(reset.checked)delete vv.deliveryParts});
     back.remove();D.toast('Vocal delivery saved. Play from the desired bar to hear it.');
   };
   back.append(el('div',{class:'modal',style:{width:'460px',maxWidth:'92vw'}},[
    el('h2',{},'Vocal delivery · '+t.name),
    el('p',{class:'st-note'},'Shape the tone and dynamics of the recorded voice. Notes, lyrics and pitch stay the same.'),
    select, vv.deliveryParts?.length?el('label',{style:{display:'block',marginTop:'12px'}},[reset,' Replace section settings on this track']):null,
    el('div',{class:'ag-foot',style:{marginTop:'18px'}},[el('button',{class:'btn',onclick:()=>back.remove()},'Cancel'),el('button',{class:'btn primary',onclick:apply},'Apply to track')])]));
   D.$('#modalRoot').append(back);select.focus();
 };
 V.connect=(ctx,t,plan,input,begin,offset)=>{
   const vv=t.params.vv,parts=vv.deliveryParts||[],base=vv.delivery||'natural';
   if(base==='natural'&&!parts.length)return input;
   const tick=15/D.store.song.tempo;
   const style=at=>parts.find(p=>at>=p.start*tick-.00001&&at<p.end*tick-.00001)?.kind||base;
   const values=at=>tone[style(at)]||tone.natural;
   let node=input;
   const params=[];
   for(const [type,hz] of [['lowshelf',430],['peaking',2600],['highshelf',6600]]){
     const eq=ctx.createBiquadFilter();eq.type=type;eq.frequency.value=hz;eq.Q.value=.78;
     node.connect(eq);node=eq;params.push(eq.gain);
   }
   const level=ctx.createGain();node.connect(level);
   const db=x=>10**(x/20);
   const points=[[0,0]];
   for(const p of plan?.phrases||[]){
     const a=p.startSec,b=p.endSec;
     for(const n of p.project.notes){
       const at=a+n.beat,len=n.length,k=style(at);
       const arc=x=>k==='swell'?-3+6*Math.sin(Math.PI*Math.min(1,(x-a)/Math.max(.01,b-a))*.82):0;
       if(k==='veil'){
           // Feather the phrase boundary, not every tied pitch within the vowel.
           const first=n===p.project.notes[0],last=n===p.project.notes.at(-1);
           if(first)points.push([at,-4.5],[at+Math.min(.115,len*.38),0]);
           if(last)points.push([at+len*.82,-1.1],[at+len*.97,-3.5]);
           continue;
         }
         points.push([at,arc(at)+(k==='airy'?-2:k==='strong'?1.3:k==='soft'?-1:0)],
         [at+len*.32,arc(at+len*.32)],[at+len*.94,arc(at+len*.94)+(k==='soft'||k==='airy'?-1.9:0)]);
     }
     points.push([b+.035,0]);
   }
   const boundaries=parts.flatMap(p=>[p.start*tick,p.end*tick]);
   for(const x of [offset,...boundaries.filter(x=>x>offset).sort((a,b)=>a-b)]){
     params.forEach((p,i)=>x===offset?p.setValueAtTime(values(x)[i],begin):p.setTargetAtTime(values(x)[i],begin+x-offset,.022));
   }
   for(const x of boundaries)points.push([x,0]);
   points.sort((a,b)=>a[0]-b[0]);
   level.gain.setValueAtTime(db(values(offset)[3]),begin);
   for(const [x,v] of points)if(x>offset)level.gain.setTargetAtTime(db(values(x)[3]+v),begin+x-offset,.024);
   return level;
 };
})(window.SDAW);
