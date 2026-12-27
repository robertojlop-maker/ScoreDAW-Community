/* Same millimetre-scale left hand for composition, tablature and animation.
   X runs from nut to bridge. Y runs from treble to bass. Z faces the camera.
   Absolute bone lengths never depend on the distance to the requested note. */
(function(D){
'use strict';
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const wire=f=>648*(1-2**(-f/12)),contact=f=>wire(f)-Math.min(6,(wire(f)-wire(f-1))*.33);
const yString=(s,n)=>(n-1-s)*(n===4?11:8.55);
const length=[null,[38,23,18],[41,26,18],[38,25,18],[31,19,15]];
const span=[0,79,85,81,65],sx=[0,-28,-9,10,27],sy=[0,0,5,2,-4];
const pad=[0,7.25,7.25,7,6.35],openLimit=[0,1.81,1.81,1.81,1.79];
const minReach=[0,32,35,34,27],splay=[0,.64,.48,.47,.65];
function root(p,i){
 const cs=Math.cos(p.yaw),sn=Math.sin(p.yaw);
 return [p.x+sx[i]*cs-sy[i]*sn,p.y+sx[i]*sn+sy[i]*cs,p.z]
}
// A single plane through the MCP and pad. Proximal abduction can rotate
// that plane, but PIP and DIP are parallel hinges. Reconstruct all joints
// from their angles even during travel. No interpolation of joint positions.
function digit(o,t,i,roll=0){
 const [a,b,c]=length[i],dx=t.x-o[0],dy=t.y-o[1],dz=t.z-o[2];
 const dist=Math.hypot(dx,dy,dz)||.001,xy=Math.hypot(dx,dy)||.001;
 const ux=dx/dist,uy=dy/dist,uz=dz/dist;
 const cs=Math.cos(roll),sn=Math.sin(roll);
 const vx=(-dx*uz*cs+dy*sn)/xy,vy=(-dy*uz*cs-dx*sn)/xy,vz=xy*cs/dist;
 // Barre: flatten the distal links together instead of pushing either
 // knuckle sideways. Suppress the flat pad as the hand leaves the strings.
 const flat=clamp(t.bar||0,0,1)*clamp((dist/span[i]-.77)/.15,0,1);
 const k=.66*(1-flat),q0=a*a+b*b+c*c;
 let low=0,high=openLimit[i];
 for(let j=0;j<16;j++){
  const m=(low+high)*.5;
  if(q0+2*(a*b*Math.cos(m)+b*c*Math.cos(k*m)+a*c*Math.cos((1+k)*m))>dist*dist)low=m;else high=m
 }
 const p=(low+high)*.5,h=p*k;
 const angle=Math.atan2(b*Math.sin(p)+c*Math.sin(p+h),a+b*Math.cos(p)+c*Math.cos(p+h));
 function link(r,len,v){
   const u=len*Math.cos(v),w=len*Math.sin(v);
   return [r[0]+u*ux+w*vx,r[1]+u*uy+w*vy,r[2]+u*uz+w*vz]
 }
 const j1=link(o,a,angle),j2=link(j1,b,angle-p),end=link(j2,c,angle-p-h);
 return {id:i,root:o,j1,j2,end,pip:p,dip:h,held:t.held,bar:flat,roll}
}
// Closest points of two finite bone segments, including cap-to-cap.
function distance(a,b,c,d){
 const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2],
   wx=a[0]-c[0],wy=a[1]-c[1],wz=a[2]-c[2];
 const aa=ux*ux+uy*uy+uz*uz,bb=ux*vx+uy*vy+uz*vz,cc=vx*vx+vy*vy+vz*vz,
       dd=ux*wx+uy*wy+uz*wz,ee=vx*wx+vy*wy+vz*wz,det=aa*cc-bb*bb;
 let s=det<1e-6?0:clamp((bb*ee-cc*dd)/det,0,1);
 let t=(bb*s+ee)/cc;
 if(t<0){t=0;s=clamp(-dd/aa,0,1)}
 else if(t>1){t=1;s=clamp((bb-dd)/aa,0,1)}
 const x=wx+s*ux-t*vx,y=wy+s*uy-t*vy,z=wz+s*uz-t*vz;
 return Math.sqrt(x*x+y*y+z*z)
}
const joint=['root','j1','j2','end'],rad=[8,7,6.05],size=[0,1,1,.95,.85];
function clearance(f,g){
 let gap=1000;
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const d=distance(f[joint[i]],f[joint[i+1]],g[joint[j]],g[joint[j+1]]);
  gap=Math.min(gap,d-rad[i]*size[f.id]-rad[j]*size[g.id])
 }
 return gap
}
function place(g,groups){
 if(Number.isFinite(g.x))return g.x;
 const row=groups.filter(q=>q.fret===g.fret).sort((a,b)=>a.finger-b.finger);
 if(row.length===1){
   const stacked=groups.filter(h=>h.fret===g.fret+1).length===3;
   return contact(g.fret)-(stacked&&g.lo===g.hi?Math.min(6,(wire(g.fret)-wire(g.fret-1))*.24):0)
 }
 const width=wire(g.fret)-wire(g.fret-1),k=row.indexOf(g);
 let step=row.some(h=>h.hi>h.lo)?12:10.8;
 if(row.length===2&&Math.max(row[0].lo-row[1].hi,row[1].lo-row[0].hi)>1)step=7;
 return wire(g.fret)-Math.min(4.5,width*.133)-Math.min(step,(width*(row.length===3&&row[1].lo>row[0].hi+1?.76:.8))/(row.length-1))*(row.length-1-k)
}
// A continuous barre can extend into silent strings on its bass side.
// It must stop before ANY sounding open string or a lower fret.
function targets(groups,notes,n){
 const a=[];
 for(const g of groups){
  const i=g.finger,bar=g.hi-g.lo;
  let first=g.lo;
  if(bar&&!groups.some(h=>h!==g&&h.hi>h.lo))while(first>0&&yString(first,n)<36&&!notes.some(q=>q.string===first-1&&q.fret<g.fret))first--;
  const x=place(g,groups),y=yString(first,n);
  a.push({i,x,y,z:pad[i],bar,held:true,fret:g.fret,string:g.lo,extent:bar?y-yString(g.hi,n):0})
 }
 return a
}
const rotations=[0,-.17,.17,-.32,.32,-.46,.46].map(yaw=>{
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const ox=sx.map((v,i)=>c*v-s*sy[i]),oy=sy.map((v,i)=>c*v+s*sx[i]);
 return {yaw,c,s,ox,oy}
});
// Select the wrist before solving the finger joints. The candidate x interval
// comes from lateral reach, the y interval from minimum and maximum curl.
function wrist(points,turn,shift,z,best,relax){
 const {yaw,c,s,ox,oy}=turn;
 let weight=0,mid=0;
 for(const t of points){
   const w=t.bar?3:1,dx=t.x-ox[t.i]+s*clamp(t.y+44-oy[t.i],28,77);
   mid+=w*dx;weight+=w
 }
 const x=mid/weight+shift;
 let ly=-74,hy=-18,prefer=-46,score=yaw*yaw*16+shift*shift*.006;
 for(const t of points){
   const i=t.i,dx=t.x-x-ox[i],d2=dx*dx+(t.z-z)**2,
    top=t.y-oy[i],max=(span[i]-(t.bar?.05:1.2))**2-d2;
   if(max<0)return null;
   const bottom=top-Math.sqrt(max);
   ly=Math.max(ly,bottom);
   hy=Math.min(hy,top-Math.sqrt(Math.max(400,minReach[i]**2-d2)));
   if(t.bar){hy=Math.min(hy,bottom+.86);prefer=bottom+.015}
   if(ly>hy)return null
 }
 if(!relax&&z>15&&ly>prefer)score+=1.5;
 const y=clamp(prefer,Math.min(hy,ly+relax),hy);
 score+=(y+43)**2*.012;
 for(const t of points){
  const i=t.i,dx=t.x-x-ox[i],dy=t.y-y-oy[i],dz=t.z-z;
  const side=dx*c+dy*s,along=dy*c-dx*s;
  if(along<18||Math.abs(side)>along*Math.tan(splay[i]))return null;
  const reach=Math.sqrt(dx*dx+dy*dy+dz*dz)/span[i];
  const slope=side/along;
  if(t.bar&&(Math.abs(dx/Math.max(1,dy))*t.extent>7||Math.abs(dx)>16))return null;
  score+=slope*slope*12+Math.max(0,Math.abs(slope)-.28)**2*36+(t.bar?dx*dx*.06:36*(reach-.77)**2+100*Math.max(0,reach-.95)**2);
  if(score>=best)return null
 }
 return {x,y,z,yaw,score}
}
function fit(groups,notes,count=6){
 if(!groups.length)return {score:0};
 const points=targets(groups,notes,count);
 let best=search(points);
 if(points.length===1)return best;
 const low=Math.min(...points.map(t=>t.fret)),high=Math.max(...points.map(t=>t.fret));
 const span=contact(high)-contact(low);
 // Wide positions: move the high-fret pad closer to the nut and the
 // low-fret pad closer to its wire, without changing the sounding pitch.
 if(span>64||!best){
   for(const u of [1,.55]){
    const next=points.map(t=>{
     const w=wire(t.fret),gap=w-wire(t.fret-1),weight=(t.fret-low)/Math.max(1,high-low);
     const row=points.filter(q=>q.fret===t.fret),width=Math.max(...row.map(q=>q.x))-Math.min(...row.map(q=>q.x));
     const back=clamp(gap*.64,7,15)-width*.37;
     const offset=clamp(w-(3.5+weight*(back-3.5))-row.reduce((a,b)=>a+b.x,0)/row.length,-8,5);
     return {...t,x:clamp(t.x+offset*u,w-gap+Math.min(3,gap*.13),w-Math.min(3.25,gap*.18))}
    });
    const p=search(next);if(!p)continue;
    p.score+=u*.6;
    if(!best||p.score<best.score)best=p;
    if(best.score<3)break
   }
 }
 return best
}
function search(points){
 for(let k=1;k<points.length;k++)for(let j=0;j<k;j++){
    const t=points[k],q=points[j],dy=Math.max(0,q.y-q.extent-t.y,t.y-t.extent-q.y);
    if((t.x-q.x)**2+dy*dy<(6.1*(size[t.i]+size[q.i]))**2)return null
 }
 const bar=points.some(t=>t.bar),z=bar?10.8:18;
 let answer=null,best=Infinity;
 for(const rot of rotations){
  if(points.length===1&&rot.yaw)break;
  for(const relax of (bar?[0]:[3.6,0]))for(const shift of (points.length===1?[0]:[0,-5,5,-10,10,-3,3,15,20])){
   const c=wrist(points,rot,shift,z,best,relax);
   if(!c||c.score>=best)continue;
   let invalid=false;const fingers=[];
   for(const t of points){
     const i=t.i,o=root(c,i),f=digit(o,t,i);
     if(Math.abs(f.end[1]-t.y)>.015||f.j2[2]<6||f.j1[2]<7){invalid=true;break}
     if(t.bar){
       const lift=(f.j1[2]-t.z)*t.extent/Math.max(1,t.y-f.j1[1]);
       if(lift>5.5){invalid=true;break}
     }
     for(const other of fingers){
       const gap=clearance(f,other);
       if(gap<-.52){invalid=true;break}
       if(gap<2)c.score+=(2-gap)*1.2
     }
     if(invalid||c.score>=best){invalid=true;break}
     fingers.push(f)
   }
   if(!invalid&&c.score<best){answer={...c,points};best=c.score}
  }
 }
 return answer
}
D.handKinematics={wire,contact,place,yString,span,length,minReach,openLimit,splay,pad,sx,sy,size,root,digit,clearance,fit}
})(window.SDAW);
