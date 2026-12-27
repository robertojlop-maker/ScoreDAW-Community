(function(D){
'use strict';
const {contact,wire}=D.handPlan,{yString,skeleton,goals}=D.fretHand3D;
const colors=['#58f8c4','#5de4ff','#ffd465','#ffa78a','#d0a2ff'];
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),mix=(a,b,t)=>a+(b-a)*t;
function gradient(g,a,b,c,d,stops){
 const v=g.createLinearGradient(a,b,c,d);
 stops.forEach((s,i)=>v.addColorStop(i/(stops.length-1),s));return v
}
function wood(){
 const cv=document.createElement('canvas');cv.width=1536;cv.height=370;
 const g=cv.getContext('2d');let seed=91573;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 g.fillStyle=gradient(g,0,0,0,cv.height,['#27140f','#523126','#3b2318','#40231a','#301914','#512f20','#2a1813']);g.fillRect(0,0,cv.width,cv.height);
 for(let i=0;i<5300;i++){
   let x=rand()*1930-380,y=rand()*cv.height,a=rand()*570;
   g.lineWidth=.22+rand()*1.6;
   g.strokeStyle=rand()<.52?'rgba(247,178,103,'+rand()*.155+')':'rgba(18,6,3,'+rand()*.42+')';
   g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+a*.33,y+1.5,x+a*.5,y-2.5,x+a,y+(rand()-.48)*3);g.stroke()
 }
 return cv
}
function board(g,c,n,texture,count){
 const {w,h,dir,z,cx,cy}=c,limit=yString(0,n),width=limit+11,nt=n===4?4:6;
 g.clearRect(0,0,w,h);
 g.fillStyle=gradient(g,0,0,0,h,['#0c1019','#222738','#161b29','#0b101d']);g.fillRect(0,0,w,h);
 g.save();g.translate(w/2,h/2);g.scale(z*dir,z*dir);g.translate(-cx,-cy);
 const right=wire(count),x=cx-w/z*.5;
 g.fillStyle='#06070b';g.fillRect(x,-5,w/z,width+1.6);
 g.fillStyle='#27140d';g.fillRect(x,-6,w/z,width);
 g.drawImage(texture,Math.max(0,x),-5.5,Math.min(w/z,right-Math.max(0,x)),width);
 for(const y of [-6,limit+5.2]){
   g.fillStyle=gradient(g,0,y,0,y+1.3,['#8f663d','#f7d396','#c9ae7f','#644531']);g.fillRect(0,y,right,1.35)
 }
 if(x<2){
   g.fillStyle=gradient(g,-2,0,1,0,['#765b40','#fff7d9','#ddd3ae','#55412c']);g.fillRect(-2,-5.8,2.85,width+.8)
 }
 const labels=[];
 for(let i=1;i<=count;i++){
   const f=wire(i),mid=(f+wire(i-1))/2;
   if(f<x-3||wire(i-1)>x+w/z+3)continue;
   if([0,3,5,7,9].includes(i%12))for(const y of (i%12?[limit*.5]:[limit*.26,limit*.74])){
     const pearl=g.createRadialGradient(mid-.45,y-.55,.4,mid,y,2.56);
     pearl.addColorStop(0,'#fff6d4');pearl.addColorStop(.4,'#d2d2bd');pearl.addColorStop(.7,'#b4bda9');pearl.addColorStop(1,'#746e5a');
     g.fillStyle=pearl;g.beginPath();g.arc(mid,y,2.25,0,7);g.fill()
   }
   g.fillStyle='#130b0899';g.fillRect(f-.65,-5,2.4,width-1);
   g.fillStyle=gradient(g,f-.66,0,f+.66,0,['#68574d','#e9dacc','#fffdf8','#938d88','#514841']);
   g.fillRect(f-.66,-5.55,1.32,width+.15);
   labels.push([i,mid])
 }
 for(let j=0;j<nt;j++){
   const y=yString(j,n),d=(n===4?1.5:1.09)*(.33+.13*(nt-1-j));
   g.fillStyle='#100705a0';g.fillRect(x,y+.45,w/z,d+.36);
   g.fillStyle=gradient(g,0,y-d*.53,0,y+d*.53,j<nt-3?['#775439','#fff4cc','#d8b687','#836042']:['#8d8682','#fffef6','#d5c9b9','#777370']);
   g.fillRect(x,y-d*.53,w/z,d*1.06);
   if(j<nt-3&&z>=3){g.fillStyle='#5035215c';for(let xx=x;xx<x+w/z;xx+=.48)g.fillRect(xx,y-d*.5,.145,d)}
 }
 g.restore();
 g.textAlign='center';g.textBaseline='middle';g.font='600 '+clamp(z*3.7,11,17)+'px Segoe UI';
 for(const [f,m] of labels){
    const xx=w/2+dir*z*(m-cx),yy=h/2+dir*z*(limit+10.8-cy);
    if(xx<17||xx>w-17)continue;
    g.fillStyle=[0,3,5,7,9].includes(f%12)?'#fff0ce':'#b5bed4';g.fillText(f,xx,yy)
 }
}
function screen(g,c){
 if(c.inv){
   const a=project(c,c.cx,c.cy),x=project(c,c.cx+1,c.cy),y=project(c,c.cx,c.cy+1);
   g.transform(x[0]-a[0],x[1]-a[1],y[0]-a[0],y[1]-a[1],...a);g.translate(-c.cx,-c.cy);return
 }
 g.translate(c.w/2,c.h/2);g.scale(c.z*c.dir,c.z*c.dir);g.translate(-c.cx,-c.cy)}
function shade(g,bones,soft){
 for(const f of bones){
   if(f.id===5)continue;
   const rings=f.rings;
   for(let i=1;i<rings.length;i+=2){
    let [x,y,z,r]=rings[i];
    let m=r*(1.6+z*.012);
    const grad=g.createRadialGradient(x+2,y+1,0,x+2,y+1,m);
    grad.addColorStop(0,'rgba(3,1,1,'+clamp(.65-z*.016,.11,.55)*soft+')');grad.addColorStop(1,'rgba(5,1,1,0)');
    g.fillStyle=grad;g.fillRect(x+2-m,y+1-m,m*2,m*2)
   }
 }
}
// Software fallback for computers with WebGL disabled.
function simple(g,bones){
 for(const f of bones){
   if(f.id===5)continue;
   const rings=f.rings;
   for(let k=1;k<rings.length;k++){
    const a=rings[k-1],b=rings[k],r=b[3];
    g.beginPath();g.lineCap='round';g.lineWidth=r*2;
    g.strokeStyle=gradient(g,b[0]-r,b[1],b[0]+r,b[1],['#904d38','#e4a77e','#fac9a5','#eab28c','#b56750','#6e3021']);
    g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()
   }
   if(f.end){g.fillStyle='#f7c3b2';g.beginPath();g.ellipse(f.end[0],f.end[1]-4,4.6*f.r,5.9,0,0,7);g.fill()}
 }
}
function labels(g,cam,p,tuning,motion){
 const {w,h,dir,z,cx,cy}=cam,n=tuning.length;
 const X=x=>w/2+dir*z*(x-cx),Y=y=>h/2+dir*z*(y-cy);
 const size=clamp(z*2.75,7.25,14),side=dir>0?16:w-16;
 g.textBaseline='middle';g.textAlign='center';
 for(const gr of p.groups)if(gr.lo<gr.hi){
   const x=X(D.handPlan.place(gr,p.groups)),y1=Y(yString(gr.lo,n)),y2=Y(yString(gr.hi,n));
   g.beginPath();g.moveTo(x,y1);g.lineTo(x,y2);g.strokeStyle=colors[gr.finger];g.lineWidth=size*1.46;g.globalAlpha=.75;g.lineCap='round';g.stroke();g.globalAlpha=1
 }
 const dot=(x,y,col,text,stroke)=>{
   g.beginPath();g.arc(x,y,size,0,2*Math.PI);g.fillStyle=col;g.fill();g.lineWidth=1.25;g.strokeStyle=stroke;g.stroke();
   g.font='bold '+Math.round(size*1.27)+'px Segoe UI';g.fillStyle='#101529';g.fillText(text,x,y-.35)
 };
 for(let j=0;j<n;j++){
   const y=Y(yString(j,n)),note=p.notes.find(k=>k.string===j);
   g.fillStyle='#090c1ce8';g.beginPath();g.roundRect(side-size-1,y-size,size*2+2,size*2,4);g.fill();
   g.fillStyle=note?'#fff':'#9ca9c1';g.font='600 '+Math.round(size*1.12)+'px Segoe UI';g.fillText(D.NOTE_NAMES[tuning[j]%12],side,y);
   if(note){
    const group=p.groups.find(gr=>gr.finger===note.finger);
    const x=note.fret===0?side+dir*(size*2.4+4):X(group?D.handPlan.place(group,p.groups):contact(note.fret));
    dot(x,y+motion*z*dir,colors[note.finger]||'#ffc0a4',note.finger??'?', '#161421')
   }
 }
}
// Camera basis in millimetres, shared with the hand shader. Z points out of the board.
function lens(c,opts){
 const r=opts.roll*Math.PI/180,t=opts.tilt*Math.PI/180,a=.23;
 const ct=Math.cos(t),st=Math.sin(t),ca=Math.cos(a),sa=Math.sin(a);
 const co=Math.cos(r),si=Math.sin(r),x=[ca,0,-sa],y=[-sa*st,ct,-ca*st];
 c.right=x.map((v,i)=>-co*v-si*y[i]);c.down=x.map((v,i)=>si*v-co*y[i]);
 c.eye=[sa*ct,st,ca*ct];c.inv=1/412
}
function project(c,x,y,z=0){
 x-=c.cx;y-=c.cy;
 const dot=v=>v[0]*x+v[1]*y+v[2]*z,s=c.z/(1-c.inv*dot(c.eye));
 return [c.w/2+s*dot(c.right),c.h/2+s*dot(c.down)]
}
function studio(g,c,n,texture,count){
 const w=c.w,h=c.h,P=(x,y,z)=>project(c,x,y,z);
 const sky=g.createRadialGradient(w*.52,h*.38,0,w*.55,h*.52,w*.61);
 sky.addColorStop(0,'#272434');sky.addColorStop(.65,'#10121b');sky.addColorStop(1,'#06070d');
 g.fillStyle=sky;g.fillRect(0,0,w,h);
 const top=yString(0,n)+5.2,bt=-5.2,end=wire(count);
 const x0=Math.max(0,c.cx-w/c.z),x1=Math.min(end,c.cx+w/c.z);
 function path(points){g.beginPath();for(const v of points)g.lineTo(...v);g.closePath()}
 function quad(points,color){path(points);g.fillStyle=color;g.fill()}
 function line(a,b,col,d){g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle=col;g.lineWidth=d;g.stroke()}
 function rect(a,b,u,v,z,col){quad([P(a,u,z),P(b,u,z),P(b,v,z),P(a,v,z)],col)}
 // In perspective the two board axes are not perpendicular on screen.
 // Keep the highlight parallel to the projected metal, even at steep angles.
 function sheen(a,b,center,edge,stops){
   const dx=b[0]-a[0],dy=b[1]-a[1];
   const k=((edge[1]-center[1])*dx-(edge[0]-center[0])*dy)/(dx*dx+dy*dy);
   const x=-dy*k,y=dx*k;
   return gradient(g,center[0]-x,center[1]-y,center[0]+x,center[1]+y,stops)
 }
 // Bound ebony fingerboard, maple binding, neck shoulder and side position markers.
 const at=(y,z)=>P(c.cx,y,z);
 // Shading follows depth on the neck instead of a fixed screen gradient.
 const side=c.eye[1]>=0?top:bt;
 for(const [a,b,tint] of [[0,-.55,'#b09a74'],[-.55,-1.24,'#695038'],[-1.24,-3,'#452d22'],[-3,-4.5,'#553526'],[-4.5,-6,'#43271c'],[-6,-7.5,'#372017'],[-7.5,-9,'#2b1913'],[-9,-11,'#20130e'],[-11,-13,'#150e0c'],[-13,-15,'#0c0908']]){
    quad([P(x0,side,a),P(x1,side,a),P(x1,side,b-.23),P(x0,side,b-.23)],tint)
 }
 if(x0===0){
   quad([P(-1,bt,0),P(-84,bt-14,-12),P(-84,top+14,-12),P(-1,top,0)],'#211713');
   for(let k=0;k<n;k++){
    const q=P(-18-21*Math.min(k,n-1-k),k<n/2?top-2:bt+2,-3);
    line(P(0,yString(k,n),1),q,'#c4b8a4',c.z*.40);
    g.fillStyle='#ad9673';g.beginPath();g.arc(...q,3.1*c.z,0,7);g.fill();
    g.fillStyle='#ffefcf';g.beginPath();g.arc(...q,1.7*c.z,0,7);g.fill()
   }
 }
 rect(x0,x1,bt,top,0,'#291811');
 g.save();path([P(x0,bt),P(x1,bt),P(x1,top),P(x0,top)]);g.clip();
 // Local tangent patches for the grain only. Hardware uses exact projection.
 g.globalAlpha=.60;
 for(let x=x0;x<x1;x+=8){
   const a=P(x,bt),b=P(x+8,bt),d=P(x,top);
   g.save();g.transform((b[0]-a[0])/8,(b[1]-a[1])/8,(d[0]-a[0])/(top-bt),(d[1]-a[1])/(top-bt),...a);
   g.drawImage(texture,x*2,0,18,370,-1,bt-bt,10,top-bt+2);g.restore()
 }
 g.globalAlpha=1;
 g.fillStyle=gradient(g,...at(bt,0),...at(top,0),['#08070abd','#19132042','#00030b99','#14101d5c','#040207b8']);g.fillRect(0,0,w,h);
 g.restore();
 for(const v of [bt,top])line(P(x0,v),P(x1,v),'#b69b71',c.z*.48);
 if(x0===0)rect(-3,0,bt,top,1,sheen(P(-1.5,bt,1),P(-1.5,top,1),P(-1.5,0,1),P(0,0,1),['#8a754f','#fbf2d9','#dac59c','#56422d']));
 const tags=[];
 for(let i=1;i<=count;i++){
   const f=wire(i),l=wire(i-1),mid=(f+l)/2;
   if(f<x0||l>x1)continue;
   if([0,3,5,7,9].includes(i%12)){
     const blocks=i%12?[[bt+6,top-6]]:[[bt+6,top*.5-4],[top*.5+1,top-6]];
     for(const [u,v] of blocks){
       const a=mid-Math.min(5.1,(f-l)*.25),b=mid+(mid-a);
       const pearl=gradient(g,...P(a,u),...P(b,v),['#a7a097','#ebeadc','#afbbc7','#fffdeb','#c2bec3','#e0e4d7']);
       quad([P(a+.65,u),P(b-.65,u),P(b,u+.65),P(b,v-.65),P(b-.65,v),P(a+.65,v),P(a,v-.65),P(a,u+.65)],pearl);
       if(c.eye[1]>.17){const q=P(mid,top,-5.7);g.fillStyle='#d7be91';g.beginPath();g.arc(...q,c.z*.40,0,7);g.fill()}
     }
   }
   const steel=sheen(P(f,bt,.6),P(f,top,.6),P(f,(bt+top)/2,.6),P(f+.87,(bt+top)/2,.6),
     ['#554d47','#b7b1a9','#fffdf4','#c5c0bb','#847d77','#514944']);
   rect(f-1.2,f+1.3,bt,top,0,'#110805aa');rect(f-.87,f+.87,bt,top,.6,steel);
   tags.push([i,P(mid,top+10,-6)])
 }
 for(let j=0;j<n;j++){
   const y=yString(j,n),d=(n===4?1.55:1.09)*(.3+.14*(n-1-j));
   rect(x0,x1,y-.5*d-.82,y+.5*d-.65,0,'#040204c0');
   const metal=sheen(P(x0,y,1.36),P(x1,y,1.36),at(y,1.36),at(y+d*.55,1.36),j<n-3?['#584332','#b9ab98','#fff0cf','#907c63']:['#656267','#fff','#c6c7cf']);
   rect(x0,x1,y-d*.53,y+d*.53,1.36,metal);
   if(j<n-3)for(let x=Math.ceil(x0*1.8)/1.8;x<x1;x+=1/1.8)
    line(P(x,y-d*.49,1.36),P(x+.12,y+d*.49,1.36),'#3b24164d',.62)
 }
 g.textAlign='center';g.textBaseline='middle';g.font='600 '+clamp(c.z*4.8,11,16)+'px Segoe UI';
 for(const [i,[x,y]] of tags){
  if(x<12||y<10||x>w-12||y>h-10)continue;
  g.fillStyle=[0,3,5,7,9].includes(i%12)?'#f4dbaa':'#b6b7ca';g.fillText(i,x,y)
 }
}

function studioLabels(g,c,p,tune,motion){
 const n=tune.length,sz=clamp(c.z*2.9,7.1,14);
 g.textBaseline='middle';g.textAlign='center';g.font='bold '+Math.round(sz*1.28)+'px Segoe UI';
 for(const a of p.groups)if(a.hi>a.lo){
    const x=D.handPlan.place(a,p.groups);
    g.lineCap='round';g.strokeStyle=colors[a.finger];g.lineWidth=sz*1.3;g.globalAlpha=.68;
    g.beginPath();g.moveTo(...project(c,x,yString(a.lo,n),1));g.lineTo(...project(c,x,yString(a.hi,n),1));g.stroke();g.globalAlpha=1
 }
 for(const note of p.notes){
   const gr=p.groups.find(a=>a.finger===note.finger);
   const xx=note.fret?(gr?D.handPlan.place(gr,p.groups):contact(note.fret)):Math.max(4,c.cx-72);
   let [x,y]=project(c,xx,yString(note.string,n)+motion,1.4);
   if(!note.fret){
      x=c.w-18;y=c.h-16-(n-1-note.string)*(2*sz+3);
      g.fillStyle='#a5b4ce';g.fillText((n-note.string)+'ª '+D.NOTE_NAMES[tune[note.string]%12],x-sz-18,y)
   }
   g.beginPath();g.arc(x,y,sz,0,Math.PI*2);g.fillStyle=colors[note.finger]||'#ffd795';g.fill();
   g.strokeStyle='#100b1e';g.lineWidth=1.35;g.stroke();g.fillStyle='#131321';g.fillText(note.finger??'?',x,y-.2)
 }
}
function Scene(stage){
 const [back,shadow,mesh,front]=stage.querySelectorAll('canvas');
 const bg=back.getContext('2d'),shadeCtx=shadow.getContext('2d'),fg=front.getContext('2d');
 let model;
 function init(){try{model=D.fretHand3D.create(mesh)}catch(e){console.warn('Hand preview',e);model=null}}
 init();
 mesh.addEventListener('webglcontextlost',e=>{e.preventDefault();model=null;last='';redraw()});
 mesh.addEventListener('webglcontextrestored',()=>{init();last='';redraw()});
 let target,now,cam,p,tune,prefs,last='',start=0,frame=0,texture=wood(),draws=0;
 const copy=a=>a.map(x=>({...x}));
 let from,cx0,dest,duration=72,ready=null,leadTime=0,currentTick=null,phaseAt=-100;
 function phase(tick){
   currentTick=tick;
   if(!p||frame||!p.notes)return;
   const remain=ready&&tick!=null?(ready.tick-tick)*D.audio.tickDur()*1000:Infinity;
   if(remain>=0&&remain<leadTime&&performance.now()-phaseAt>=15){
     phaseAt=performance.now();paint(phaseAt);return
   }
   if(p.notes.length!==1)return;
   const tech=p.notes[0].tech,ts=performance.now();
   if((tech.bend||tech.vib||tech.wvib)&&ts-phaseAt>=28){
      paint(ts);phaseAt=ts
   }
 }
 function paint(ts){
   frame=0;
   if(!p||!stage.offsetWidth)return;
   const part=clamp((ts-start)/duration,0,1),u=part*part*(3-2*part);
   now=part<1&&from?D.fretHand3D.move(from,target,part):copy(target);
   // Prepare spare fingers above the following note using audio time.
   if(ready&&currentTick!=null&&part>=1){
     const left=(ready.tick-currentTick)*D.audio.tickDur()*1000;
     if(left>=0&&left<leadTime){
       const k=1-left/leadTime,angle=k*k*(3-2*k);
       for(let i=1;i<=4;i++){
         const a=now[i],b=ready.points[i];
         if(a.held||!b.held||Math.abs(b.x-a.x)>46)continue;
         a.x=mix(a.x,b.x,angle);a.y=mix(a.y,b.y,angle);a.z=mix(a.z,12,angle)
       }
       D.fretHand3D.separate(now)
     }
   }
   // Simulate the lateral pressure of a bent string and small wrist vibrato.
   const n=p.notes.length===1?p.notes[0]:null;
   let motion=0;
   if(n?.finger&&n.tech&&currentTick!==null){
     const v=n.tech,dur=n.dur||1,t=clamp((currentTick-n.start)/dur,0,1);
     const ramp=(a,b)=>clamp((t-a)/(b-a),0,1);
     const b=v.bendType;
     const lift=b==='pre'?1:b==='prerelease'?1-ramp(.15,.5):b==='release'?ramp(.10,.35)-ramp(.55,.85):ramp(.12,.42);
     const pulse=(v.vib||v.wvib)?Math.sin((currentTick-n.start)*D.audio.tickDur()*Math.PI*(v.wvib?8.8:11))*ramp(0,.32)*(v.wvib?1.08:.56):0;
     motion=(n.string>=tune.length/2?1:-1)*(pulse+(v.bend?lift*Math.min(3.5,1.7*(typeof v.bend==='number'?v.bend:2)):0));
     // Translate the wrist with a bend, without lengthening the finger.
     if(part>=1)for(const point of now)point.y+=motion;
     else motion=0;
   }
   cam.cx=mix(cx0,dest,u);
   const key=[cam.w,cam.h,cam.cx,cam.z,cam.dir,cam.right,cam.down,back.width,back.height,tune.join(),cam.limit].join('|');
   if(last!==key){(cam.inv?studio:board)(bg,cam,tune.length,texture,cam.limit);last=key}
   const g=shadeCtx;
   g.clearRect(0,0,cam.w,cam.h);
   if(n&&Math.abs(motion)>.08){
    g.save();screen(g,cam);
    const y=yString(n.string,tune.length),x=contact(n.fret);
    g.beginPath();g.moveTo(0,y);g.lineTo(x,y+motion);g.lineTo(648,y);g.strokeStyle='#ffe5a1';g.lineWidth=.55;g.stroke();g.restore()
   }
   const alpha=prefs.hand/100,available=model&&!model.lost();
   mesh.style.opacity=available?alpha:0;
   if(alpha>0&&!p.stretch&&!p.missed){
     const bones=skeleton(now);g.save();screen(g,cam);
     shade(g,bones,alpha);
     if(available)model.draw(bones,cam);else{g.globalAlpha=alpha;simple(g,bones)}
     g.restore()
   }else mesh.style.opacity=0;
   fg.clearRect(0,0,cam.w,cam.h);
   (cam.inv?studioLabels:labels)(fg,cam,p,tune,motion);
   draws++;
   if(part<1)frame=requestAnimationFrame(paint)
 }
 function redraw(){if(p)render(p,tune,prefs,false)}
 function render(shape,tuning,opts,slide=true,cue=null){
   const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
   const d=Math.min(1.7,window.devicePixelRatio||1,1500/w);
   for(const c of [back,shadow,mesh,front]){
     if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
   }
   for(const g of [bg,shadeCtx,fg])g.setTransform(d,0,0,d,0,0);
   p=shape;tune=tuning;prefs=opts;
   const n=tune.length,ff=p.notes.filter(x=>x.fret).map(x=>x.fret),neck=yString(0,n);
   const limit=Math.max(24,CONFIG.guitar.frets,...ff),high=ff.length?Math.max(...ff):Math.min(limit,p.base+2),low=ff.length?Math.min(...ff):p.base;
   let zoom=Math.min(h/(neck+58),w/Math.max(112,wire(high)-wire(Math.max(0,low-1))+56));
   const angled=opts.studio&&!!model,extent=wire(high)-wire(Math.max(0,low-1));
   if(angled)zoom=Math.min(h/(neck+94),w/(extent+85),h/(Math.sin(opts.roll*Math.PI/180)*extent+88));
   const span=w/zoom,m=(contact(low)+contact(high))/2,dir=opts.flip?-1:1;
   let x=cam?.cx;
   const margin=Math.max(24,55/zoom);
   if(!x||contact(low)<x-span/2+margin||contact(high)>x+span/2-margin||!slide)x=m;
   dest=clamp(x,span/2-10,Math.max(span/2-10,wire(limit)-span/2+6));
   if(angled){
     dest=clamp(m,Math.min(62,span*.28),wire(limit)-28);
     if(slide&&cam?.inv&&Math.abs(dest-cam.cx)<Math.max(9,Math.min(29,span*.12)))dest=cam.cx
   }
   cx0=slide&&cam&&Math.abs(dest-cam.cx)<span*.42?cam.cx:dest;
   cam={boardY:neck,cx:cx0,cy:neck+16-h/zoom/2,z:zoom,w,h,dir,limit};
   if(angled){cam.cy=3;cam.dir=-1;lens(cam,opts)}
   target=goals(shape,n);from=now;
   const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
   ready=cue&&!still?{tick:cue.tick,points:goals(cue.pose,n)}:null;
   const ms=cue&&currentTick!=null?Math.max(0,(cue.tick-currentTick)*D.audio.tickDur()*1000):165;
   leadTime=Math.min(ms*.64,105);
   duration=clamp(ms*.32,15,64);
   if(slide&&from){
     // Idle fingers move independently. Do not jerk the wrist back to
     // first position in the short gaps between notes of a single line.
     if(!shape.groups.length&&ready&&Math.abs(ready.points[0].x-from[0].x)<120){
       target=copy(from);for(let j=1;j<=4;j++){target[j].held=false;target[j].z=Math.max(16,target[j].z);target[j].bar=0;target[j].travel=false}
       D.fretHand3D.separate(target)
     }
     if(target.slice(1).every((q,i)=>!q.held||Math.hypot(q.x-from[i+1].x,q.y-from[i+1].y)<8))duration=Math.min(duration,23)
   }
   start=performance.now()-(!slide||!from||Math.abs(target[0].x-from[0].x)>span*.6||still?100:0);
   cancelAnimationFrame(frame);paint(performance.now())
 }
 return {render,phase,stop:()=>{cancelAnimationFrame(frame);frame=0;now=null;cam=null;p=null},info:()=>({mesh:!!model,draws,cam,points:now})}
}
D.handScene={Scene,colors}
})(window.SDAW);
