/* Real-time local hand mesh. Coordinates and taper are in millimetres.
   Four swept finger surfaces, a metacarpal surface, wrist and opposing thumb.
   The fretboard is in z=0. The camera looks at the dorsum. */
(function (D) {
'use strict';
const K=D.handKinematics,{contact,yString,size:taper}=K;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)),mix=(a,b,u)=>a+(b-a)*u;
function rest(c,i,side=0,out=0,lift=0){
 const o=K.root(c,i),dx=[0,-5,-1,1,5][i]+side,dy=.69*K.span[i]+out,cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);
 return {x:o[0]+cs*dx-sn*dy,y:o[1]+sn*dx+cs*dy,z:19+[0,1,3,2,0][i]+lift,bar:0,held:false}
}
function goals(p,n){
 const groups=p.groups||[],w=p.wrist?.points?p.wrist:K.fit(groups,p.notes,n);
 const c=w?.points?{x:w.x,y:w.y,z:w.z,yaw:w.yaw}:{x:contact(p.base||1)+33,y:-43,z:18,yaw:0};
 const a=[c];
 for(let i=1;i<=4;i++){
   const g=groups.find(g=>g.finger===i),tip=g&&w?.points?.find(t=>t.i===i);
   a.push(tip?{...tip,slide:p.notes.some(x=>x.finger===i&&x.tech?.slide)}:rest(c,i))
 }
 separate(a);return a
}
// Keep moving and idle fingertips inside a cone rooted at their knuckle.
// A planted pad has priority over a fingertip that is changing strings.
function bound(c,i,t){
 const o=K.root(c,i),cs=Math.cos(c.yaw),sn=Math.sin(c.yaw);
 const dx=t.x-o[0],dy=t.y-o[1],dz=t.z-o[2];
 const forward=Math.max(19,dy*cs-dx*sn),wide=forward*Math.tan(K.splay[i]);
 const side=clamp(dx*cs+dy*sn,-wide,wide);
 const reach=Math.hypot(side,forward),limit=Math.max(1,K.span[i]-.2);
 const r=clamp(reach,Math.sqrt(Math.max(1,K.minReach[i]**2-dz*dz)),Math.sqrt(Math.max(1,limit*limit-dz*dz)))/reach;
 t.x=o[0]+(cs*side-sn*forward)*r;t.y=o[1]+(sn*side+cs*forward)*r
}
function separate(a){
 const c=a[0],settled=[];
 const moving=i=>!a[i].held||a[i].travel;
 for(let i=1;i<=4;i++)if(!moving(i))settled.push(K.digit(K.root(c,i),a[i],i,a[i].roll||0));
 for(let i=1;i<=4;i++){
   if(!moving(i))continue;
   const t=a[i],o=K.root(c,i);
   let best,chosen,score=Infinity;
   function tryPad(u,penalty){
     bound(c,i,u);
     for(const angle of [0,-.14,.14,-.28,.28]){
       const cost=penalty+Math.abs(angle);
       if(cost>=score)break;
       const f=K.digit(o,u,i,angle);
       let d=100;
       for(const other of settled)d=Math.min(d,K.clearance(f,other));
       const v=cost+Math.max(0,.25-d)*4+Math.max(0,-.55-d)*24;
       if(v<score){score=v;best={...u,roll:angle};chosen=f}
     }
   }
   tryPad({...t},0);
   if(score>.7){
    for(const [dx,dy,dz] of [[-4,0,2],[4,0,2],[0,-6,6],[0,6,4],[-8,-4,5],[8,-4,5],[0,-4,13],[-12,3,8],[12,3,8],[0,-10,18]]){
      tryPad({...t,x:t.x+dx,y:t.y+dy,z:t.z+dz},Math.hypot(dx,dy,dz)*.055);
      if(score<.54)break
    }
   }
   if(score>2){
    for(const side of [0,9,-9,15,-15])for(const out of [2,-10,12])tryPad(rest(c,i,side,out,10),1.2)
   }
   if(score>2){
    for(const out of [-15,-6,7,15])for(const side of [-18,-7,5,16,23,-25]){
     for(const z of [13,26,39,47]){
      const v=rest(c,i,side,out);v.z=z;tryPad(v,1.35)
     }
     if(score<1.7)break
    }
   }
   Object.assign(t,best);settled.push(chosen)
 }
 // Rotate a flexion plane at its base when an idle finger is crowded.
 // Never offset the PIP or DIP in isolation or slide a planted pad.
 for(let i=0;i<settled.length;i++)for(let j=i+1;j<settled.length;j++){
   const first=settled[i],second=settled[j];
   if(K.clearance(first,second)>=-.52)continue;
   for(const k of [i,j]){
     const f=settled[k],t=a[f.id];if(t.bar)continue;
     const gap=v=>Math.min(...settled.map((h,q)=>k===q?100:K.clearance(v,h)));
     let d=gap(f);
     for(const roll of [-.065,.065,-.14,.14,-.22,.22]){
       const next=K.digit(f.root,t,f.id,roll),delta=gap(next);
       if(delta>d&&next.j2[2]>6){settled[k]=next;t.roll=roll;d=delta}
       if(d>=-.4)break
     }
     if(d>=-.4)break
   }
 }
 return a
}
function move(from,target,t){
 const smooth=x=>x*x*(3-2*x),u=smooth(t);
 if(t<=0||t>=1)return (t<=0?from:target).map(q=>({...q}));
 const next=target.map((p,i)=>{
  const v=from[i],q={...p};
  if(!i){
   for(const k of ['x','y','z','yaw'])q[k]=mix(v[k],p[k],u);
   return q
  }
  const planted=v.held&&p.held&&v.string===p.string&&v.fret===p.fret;
  const slide=v.held&&p.held&&v.string===p.string&&(planted||v.slide||p.slide);
  const dist=Math.hypot(v.x-p.x,v.y-p.y),travel=slide?u:smooth(clamp((t-.1)/.8,0,1));
  q.x=mix(v.x,p.x,travel);q.y=mix(v.y,p.y,travel);q.z=mix(v.z,p.z,u);
  q.bar=mix(v.bar,p.bar,u);q.roll=mix(v.roll||0,p.roll||0,u);
  if(!slide&&dist>1)q.z+=Math.sin(Math.PI*t)*Math.min(10,2+dist*.22);
  q.travel=!planted;
  return q
 });
 return separate(next)
}
function skeleton(a){
 const c=a[0],out=[{id:0,rings:[],palm:c}];
 const thumbX=c.x-18;
 const palm=(x,y,z,rx,rz,t)=>[x+c.x,y+c.y,z,rx,rz,t];
 out[0].rings=[palm(18,-112,-42,27,20,0),palm(12,-64,-29,26,17,.25),palm(8,-45,-15,30,16,.38),palm(4,-30,2,36,16,.55),palm(1,-18,14,39,14,.68),palm(0,-7,20,41,13,.78),palm(0,1,23,39.5,11,.88),palm(-1,8,24,35,7,.94),palm(-2,15,24,24,.5,1)];
 out.push({id:5,rings:[palm(-12,-38,-12,16,13,0),palm(-22,-24,-10,16,14,.2),palm(-22,1,-12,14,12,.35),[thumbX-5,c.y+20,-15,11,11,.53],[thumbX-5,13,-16,10,9,.67],[thumbX-3,31,-14,9.6,8.8,.83],[thumbX+2,36,-19,8,7,.94],[thumbX+4,41,-17,.6,.5,1]]});
 for(let i=1;i<=4;i++){
   const t=a[i];
   out.push({...K.digit(K.root(c,i),t,i,t.roll||0),r:taper[i]})
 }
 for(const f of out.slice(2)){
   const {id,r,root,j1,j2,end,bar}=f;
   const ring=(u,v,k,size,at,depth=1)=>[mix(u[0],v[0],k),mix(u[1],v[1],k),mix(u[2],v[2],k),size*r,size*r*depth,at];
   const d=Math.max(.01,Math.hypot(...end.map((x,i)=>x-j2[i])));
   const tip=end.map((x,i)=>x+5.8*(x-j2[i])/d);
   f.rings=[[root[0],root[1]-22,11,6,5,0],ring(root,j1,-.37,10.8,.038),ring(root,j1,.01,10.5,.09),ring(root,j1,.34,9.65,.18),ring(root,j1,.70,8.25,.32),ring(root,j1,.94,8.55,.41),ring(j1,j2,.09,8.33,.45),ring(j1,j2,.32,7.78,.52),ring(j1,j2,.72,7,.61),ring(j1,j2,.97,7.07,.69),ring(j2,end,.20,6.82,.747),ring(j2,end,.54,6.51,.82,.96),ring(j2,end,.97,6.32,.9,.95),ring(end,tip,.38,5.69,.943,.94),ring(end,tip,.77,4.22,.975,.89),ring(end,tip,1,.12,1,.8)]
 }
 return out
}
const vertex=`attribute vec3 point,normal; attribute vec4 skin;
uniform vec4 framing;
uniform vec3 rightAxis,downAxis,eye;
uniform float inverseD;
varying vec3 N,world;varying vec4 detail;
void main(){
 vec3 pos=point-vec3(framing.xy,0.);
 float d=dot(pos,eye);
 vec2 screen=vec2(dot(rightAxis,pos),-dot(downAxis,pos))*framing.zw;
 gl_Position=vec4(screen,-d*.004,1.-d*inverseD);
 N=normal;world=point;detail=skin;
}`;
const fragment=`precision highp float;
varying vec3 N,world;varying vec4 detail;
uniform float face;uniform vec2 knuckles;uniform float boardY;uniform vec3 cameraPos;
uniform vec3 eye;uniform vec3 downAxis;uniform vec3 rightAxis;
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float grain(vec2 p){
 vec2 f=fract(p),i=floor(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float bell(float d,float w){return exp(-d*d/(w*w));}
void main(){
 float id=detail.w;
 if(id>4.5){
  float y=world.y-world.z*(cameraPos.y-world.y)/(cameraPos.z-world.z);
  float back=world.y+(-15.-world.z)*(cameraPos.y-world.y)/(cameraPos.z-world.z);
  if(max(y,back)>-5.2 && min(y,back)<boardY+5.2)discard;
 }
 float t=detail.x,u=detail.y,dorsal=smoothstep(.0,.65,detail.z);
 vec2 uv=vec2(u*9.+id*11.,t*84.);
 uv=mix(world.xy,uv,smoothstep(.09,.25,t));float fine=grain(uv*2.85)-.5;
 float mottling=grain(uv*.47)*.6+grain(uv*.13)*.4-.5;
 float v=t+u*u*.011+.0025*sin(u*9.+id)+.0012*sin(31.*u);
 float nail=0.,fold=0.,blush=0.,cuticle=0.,edge=0.,vein=0.;
 if(id>.5 && id<4.5){
   float crease=bell(v-.414,.005)+.65*bell(v-.435,.0025)+.56*bell(v-.391,.002)+.55*bell(v-.682,.0026)+.5*bell(v-.7,.003);
   fold=crease*(.22+.78*dorsal)*(1.-u*u*.52);
   blush=.44*bell(t-.42,.07)+.32*bell(t-.69,.055)+.7*smoothstep(.77,.98,t);
   float a=(t-.859+.007*u*u+.004*sin(id*4.))/.088;
   float shape=pow(abs(u)/.65,2.42)+pow(abs(a),2.28);
   cuticle=bell(shape-1.06,.14)*dorsal;
   nail=(1.-smoothstep(.90,1.07,shape))*dorsal;
   edge=smoothstep(.69,.82,a)*nail;
   vein=.45*bell(u+.34+.16*sin(uv.y*.24+id),.103)*bell(t-.21,.16);
 }else{
   float d=abs(fract((uv.x+.22*sin(uv.y*.28)+.04*uv.y)*.24)-.5);
   vein=bell(d,.039)*bell(t-.55,.28);
   blush=.48*bell(t-.86,.07);fold=.3*bell(t-.24,.004);
 }
 vec3 n=normalize(N);
 // Smooth the transition of metacarpals to the proximal phalanges across their webs.
 vec2 q=world.xy-knuckles;
 float root=1.-smoothstep(2.,17.,q.y);
 vec3 plane=normalize(vec3(q.x*.014,-.48+.015*q.y,1.));
 if(id<4.5 && world.z>16.)n=normalize(mix(n,plane,root*.20*smoothstep(14.,24.,world.z)*smoothstep(-33.,-18.,q.y)));
 n=normalize(n+vec3(fine*.08,mottling*.07,0.)*(1.-nail));
 vec3 light=normalize(-.52*rightAxis-.78*downAxis+.9*eye);
 vec3 halfv=normalize(light+eye);
 float diffuse=clamp(.40+.60*dot(n,light),0.,1.);
 float spec=pow(max(0.,dot(n,halfv)),22.);
 float rim=pow(1.-min(abs(dot(n,eye)),1.),3.);
 vec3 col=mix(vec3(.202,.078,.067),vec3(.945,.725,.614),diffuse);
 col+=vec3(.055,-.043,-.037)*blush;
 col+=vec3(.056,.068,.055)*mottling+fine*.046;
 float shadow=.95+.05*smoothstep(.1,.46,t);
 if(id<.5)shadow=.95;
 col*=shadow*(.71+.29*smoothstep(-41.,22.,q.y));
 float track=q.x-.11*min(q.y,0.)+clamp(q.y,-40.,0.)*.006*q.x;
 float pad=sin(.164*track);
 float tendons=bell(abs(pad)-.98,.24)*bell(q.y+15.,17.);
 col+=vec3(.057,.041,.032)*tendons;
 col-=vec3(.04,.044,.046)*bell(pad,.46)*bell(q.y-3.,10.);
 col+=vec3(.032,-.012,-.015)*bell(q.y,8.)*pow(abs(pad),4.);
 col-=vec3(.056,.026,.022)*bell(track-7.-2.7*sin(q.y*.13),.82)*bell(q.y+21.,11.);
 col-=vec3(.043,.015,.013)*bell(track+11.-3.8*sin(q.y*.085),1.15)*bell(q.y+25.,15.);
 col*=1.-.035*cos(.32*q.x)*bell(q.y,18.);
 if(id>.5&&id<4.5)col*=.95+.05*smoothstep(.10,.60,t);
 col+=vec3(.014,.012,.01)*bell(abs(u)-.38,.16)*bell(t-.22,.17);
 col-=vec3(.056,.022,.012)*vein*smoothstep(.12,.25,t);
 col-=vec3(.083,.068,.059)*fold;
 col+=vec3(.128,.121,.101)*spec;
 col+=vec3(.068,.054,.045)*rim;
 col-=vec3(.078,.078,.063)*cuticle;
 vec3 plate=mix(vec3(.66,.354,.353),vec3(.99,.78,.742),diffuse);
 plate+=.09*bell(t-.781,.013)+.025*mottling+.008*sin(uv.x*13.);
 plate+=.20*pow(max(0.,dot(n,halfv)),54.)+.1*bell(u+.31*face,.11);
 col=mix(col,plate,.92*nail);col=mix(col,vec3(.99,.89,.787),edge*.88);
 col*=.88+.12*smoothstep(1.,17.,world.z);
 float ao=1.-.10*pow(abs(u),3.)*(1.-root);
 gl_FragColor=vec4(col*ao,1.);
}`;
function create(cv){
 const gl=cv.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true,premultipliedAlpha:true,depth:true});
 if(!gl)return null;
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const vbo=gl.createBuffer(),ibo=gl.createBuffer(),steps=36,rows=60;
 gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);
 // One mesh from the wrist to all four fingertips. Each root has a dorsal
 // and a volar half, joined to its neighbour by six shared edges (the web).
 const stride=steps+1,block=(rows+1)*stride,rootRow=8;
 const root=(i,k)=>((2+i)*block+rootRow*stride+(k+steps)%steps);
 const edge=[];
 for(let i=0;i<4;i++)for(let k=-6;k<6;k++)edge.push(root(i,k));
 for(let k=6;k<12;k++)edge.push(root(3,k));
 for(let i=3;i>=0;i--)for(let k=12;k<24;k++)edge.push(root(i,k));
 for(let k=24;k<30;k++)edge.push(root(0,k));
 const w=edge.length,levels=16,base=6*block;
 const verts=new Float32Array((base+w*levels)*10),indices=[];
 function joint(i,k){
   if(i>0&&k>=24&&k<=30)return root(i-1,36-k);
   return root(i,k)
 }
 function digit(f,j,i){return j===rootRow&&f>1?joint(f-2,i%steps):f*block+j*stride+i%steps}
 for(let f=1;f<6;f++)for(let j=f===1?0:rootRow;j<rows;j++)for(let i=0;i<steps;i++){
  const a=digit(f,j,i),b=digit(f,j+1,i),c=digit(f,j,i+1),d=digit(f,j+1,i+1);
  indices.push(a,c,b,b,c,d)
 }
 const weld=edge.map(k=>joint(Math.floor(k/block)-2,k%block-rootRow*stride));
 for(let j=0;j<levels;j++)for(let i=0;i<w;i++){
   const l=(i+1)%w,a=base+j*w+i,b=base+j*w+l;
   const c=j+1===levels?weld[i]:a+w,d=j+1===levels?weld[l]:b+w;
   indices.push(a,b,c,c,b,d)
 }
 const region=new Set(weld);
 for(let i=2;i<6;i++)for(let j=rootRow;j<=rootRow+6;j++)for(let k=0;k<steps;k++)region.add(digit(i,j,k));
 for(let i=base;i<base+w*levels;i++)region.add(i);
 const links=new Map([...region].map(i=>[i,new Set()]));
 const local=[];
 for(let i=0;i<indices.length;i+=3){
   const a=indices[i],b=indices[i+1],c=indices[i+2];
   if(!region.has(a)&&!region.has(b)&&!region.has(c))continue;
   links.get(a)?.add(b).add(c);links.get(b)?.add(a).add(c);links.get(c)?.add(a).add(b);
   local.push(a*10,b*10,c*10)
 }
 const zone=[...region].map(i=>[i*10,Array.from(links.get(i),v=>v*10),i<base?clamp((rootRow+6-Math.floor(i%block/stride))*.15,0,.6):clamp((i-base)/(levels*w)*1.2,0,.49)]);
 const work=new Float32Array(verts.length);
 function dorsum(bones){
   const v=verts,{x:cx,y:cy,z,yaw}=bones[0].palm,cs=Math.cos(yaw),sn=Math.sin(yaw);
   const xs=[-38.4,-18.6,.7,19.3,36.5],ys=[-3,2.2,4,.1,-7];
   for(let f=0;f<4;f++)for(let k=-6;k<30;k++){
     const a=clamp((k+6)/12,0,1)-clamp((k-12)/12,0,1);
     const b=1-2*clamp((k-6)/6,0,1)+2*clamp((k-24)/6,0,1);
     const i=10*root(f,k);
     const x=mix(xs[f],xs[f+1],a),ridge=Math.sin(Math.PI*a),h=1-(x/45)**2*.28;
     const y=mix(ys[f],ys[f+1],a)+4.5-2.5*ridge;
     v[i]=cx+x*cs-y*sn;v[i+1]=cy+x*sn+y*cs;
     v[i+2]=z-.5+(.2-Math.pow(x/36,2))*2.5+b*(9+2.4*ridge)*h;
     v[i+6]=.087;v[i+7]=2*a-1;v[i+8]=b;v[i+9]=f+1
   }
   for(let j=0;j<levels;j++)for(let i=0;i<w;i++){
     const t=j/levels,s=1-t,k=(base+j*w+i)*10,m=weld[i]*10;
     const x=((v[m]-cx)*cs+(v[m+1]-cy)*sn)/38,b=v[m+8];
     const taper=Math.sqrt(Math.max(.002,1-x*x*.992));
     const tendon=Math.sin(Math.PI*t)*Math.pow(Math.cos((x-.25)*Math.PI*2),6);
     v[k]=mix(cx+15+sn*33+x*26,v[m],t)-3*Math.sin(Math.PI*t);
     v[k+1]=mix(cy-92,v[m+1],t)-2*s*b;
     v[k+2]=mix(-40+b*17*taper,v[m+2],t)+12*Math.sin(Math.PI*t)+
        b*(12*taper-7)*Math.sin(Math.PI*t)+.75*tendon;
     v[k+6]=.087*t;v[k+7]=v[m+7];v[k+8]=b;v[k+9]=v[m+9]
   }
   // Relax only the joint surface. The nails, first knuckles and string
   // contacts are never pulled off their articulated targets.
   for(let pass=0;pass<8;pass++){
    for(const [p,list,weight] of zone){
     let x=0,y=0,z=0;for(const q of list){x+=v[q];y+=v[q+1];z+=v[q+2]}
     work[p]=mix(v[p],x/list.length,weight);work[p+1]=mix(v[p+1],y/list.length,weight);
     work[p+2]=mix(v[p+2],z/list.length,weight)
    }
    for(const [p] of zone){v[p]=work[p];v[p+1]=work[p+1];v[p+2]=work[p+2]}
   }
   for(const [p] of zone)work[p]=work[p+1]=work[p+2]=0;
   for(let i=0;i<local.length;i+=3){
    const a=local[i],b=local[i+1],c=local[i+2];
    const ax=v[b]-v[a],ay=v[b+1]-v[a+1],az=v[b+2]-v[a+2];
    const bx=v[c]-v[a],by=v[c+1]-v[a+1],bz=v[c+2]-v[a+2];
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
    for(let k=i;k<i+3;k++){const p=local[k];work[p]+=x;work[p+1]+=y;work[p+2]+=z}
   }
   for(const [p,,weight] of zone){
    const d=Math.hypot(work[p],work[p+1],work[p+2])||1;
    for(let k=0;k<3;k++)v[p+3+k]=mix(v[p+3+k],work[p+k]/d,p>=base?1:Math.min(1,3*weight))
   }
 }
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
 for(const [name,n,k] of [['point',3,0],['normal',3,3],['skin',4,6]]){
    const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,40,k*4)
 }
 const framing=gl.getUniformLocation(program,'framing'),face=gl.getUniformLocation(program,'face');
 const palm=gl.getUniformLocation(program,'knuckles'),boardY=gl.getUniformLocation(program,'boardY');
 const position=gl.getUniformLocation(program,'cameraPos');
 const axes=['rightAxis','downAxis','eye','inverseD'].map(name=>gl.getUniformLocation(program,name));
 gl.clearColor(0,0,0,0);gl.enable(gl.DEPTH_TEST);
 const cs=[],sn=[];for(let i=0;i<=steps;i++){cs.push(Math.cos(i*Math.PI*2/steps));sn.push(Math.sin(i*Math.PI*2/steps))}
 function draw(bones,cam){
   let p=0;
   gl.uniform3f(position,cam.cx,cam.cy+(cam.eye?.[1]||0)/(cam.inv||.000001),(cam.eye?.[2]||1)/(cam.inv||.000001));
   gl.uniform2f(palm,bones[0].palm.x,bones[0].palm.y);gl.uniform1f(boardY,cam.boardY);
   for(const obj of bones){
    const list=obj.rings;
    const sample=x=>{
     x=clamp(x,0,list.length-1);
     const i=Math.floor(x),t=x-i,a=list[Math.max(0,i-1)],b=list[i],c=list[Math.min(i+1,list.length-1)],d=list[Math.min(i+2,list.length-1)];
     return b.map((v,k)=>v+t*.5*((c[k]-a[k])+t*((2*a[k]-5*v+4*c[k]-d[k])+t*(3*(v-c[k])+d[k]-a[k]))))
    };
    for(let j=0;j<=rows;j++){
     const u=j/rows*(list.length-1),center=sample(u),a=sample(u-.37),b=sample(u+.37);
     const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;
     const x=dx/l,y=dy/l,z=dz/l,q=Math.hypot(y,z)||1;
     const slope=clamp((b[3]-a[3])/l,-6,6);
     for(let k=0;k<=steps;k++){
       const s=sn[k],c=cs[k],h=s*center[3],r=c*center[4];
       const a=clamp((center[5]-.40)*1.6,0,1)*Math.max(0,1-(obj.id-1)*.31)*.25;
       verts[p++]=center[0]+q*h;verts[p++]=center[1]-(x*y*h+z*r)/q;verts[p++]=center[2]+(y*r-x*z*h)/q;
       verts[p++]=q*s-x*slope;verts[p++]=(-x*y*s-z*c)/q-y*slope;verts[p++]=(y*c-x*z*s)/q-z*slope;
       verts[p++]=center[5];verts[p++]=s*Math.cos(a)-c*Math.sin(a);verts[p++]=c*Math.cos(a)+s*Math.sin(a);verts[p++]=obj.id
     }
    }
   }
   dorsum(bones);gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform4f(framing,cam.cx,cam.cy,2*cam.z/cam.w,2*cam.z/cam.h);gl.uniform1f(face,cam.dir);
   gl.uniform3fv(axes[0],cam.right||[cam.dir,0,0]);gl.uniform3fv(axes[1],cam.down||[0,cam.dir,0]);
   gl.uniform3fv(axes[2],cam.eye||[0,0,1]);gl.uniform1f(axes[3],cam.inv||0);
   gl.bufferData(gl.ARRAY_BUFFER,verts,gl.DYNAMIC_DRAW);
   gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
 }
 return {draw,lost:()=>gl.isContextLost()}
}
D.fretHand3D={create,skeleton,goals,yString,separate,move}
})(window.SDAW);
