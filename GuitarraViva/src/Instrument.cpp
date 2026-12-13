#include "Instrument.h"
namespace Viva {
constexpr double tau=6.283185307179586;
void Instrument::reset(double sr){
 fs=sr;
 for(int i=0;i<2;i++){echo[i].reset(int(sr*.55));chorus[i].reset(int(sr*.06));}
 const double times[]={.0297,.0371,.0411,.0437,.0531,.0617};
 for(int i=0;i<6;i++)comb[i].reset((int)(sr*times[i])|1);
 for(int i=0;i<5;i++)coef[i]=float(1-exp(-tau*std::array<int,5>{225,2850,540,145,93}[i]/fs));
 coef[5]=float(exp(-1/(.09*fs)));
 current=snapshot();silence();
}
void Instrument::silence(){
 for(auto& v:vs)v={};
 for(int i=0;i<6;i++){motion[i]=0;energy[i]=0;finger[i]=-1;}
 for(auto p:{&echo[0],&echo[1],&chorus[0],&chorus[1],&comb[0],&comb[1],&comb[2],&comb[3],&comb[4],&comb[5]})std::fill(p->data.begin(),p->data.end(),0.f);
 level=0;peak=lo=hi=body=soft=envelope=lfo=0;action=-1;next=step=clock=0;
}
void Instrument::play(int n,float v,int id,int ch,int string,int gate){
 if(n<0||n>127||v<=0||!pcm)return;
 int model=int(param[Model].load()*4+.5f);const Sample* best=nullptr;
 float distance=1e9f;
 for(auto& s:samples)if(s.model==model){
  float d=std::abs(n-s.key)*4+std::abs(s.velocity-127*v)*.055f;
  if(d<distance){best=&s;distance=d;}
 }
 if(!best)return;
 Voice*slot=vs;float oldest=-1;
 bool busy[6]={};
 for(auto& a:vs){
  if(a.wave&&!a.release)busy[a.str]=true;
  float score=a.wave?float(a.age)+(a.release?1e7f:0.f):1e8f;
  if(score>oldest){slot=&a;oldest=score;}
 }
 if(string<0){
  string=0;int minCost=10000;
  for(int i=0;i<6;i++){
   int fret=n-tuning[i];int cost=std::abs(fret)+(fret<0?180:0)+(fret>22?60:0)+(busy[i]?24:0);
   if(cost<minCost){minCost=cost;string=i;}
  }
 }
 *slot={};auto&a=*slot;a.wave=best;a.str=string;a.id=id;a.channel=ch;a.pitch=n;
 a.rate=32000./fs*exp2((n-best->key+best->cents100*.0001)/12.);
 a.gain=(.05f+.95f*std::pow(std::min(v,1.f),1.35f))*.53f;
 a.gate=gate;a.preview=gate>0;a.env=1.f;
 energy[string]=v;finger[string]=n;motion[string]=v;
}
void Instrument::stop(int n,int id,int ch){
 for(auto& a:vs)if(a.wave&&!a.preview&&a.channel==ch&&(id>=0?a.id==id:a.pitch==n)){
  if(param[Pedal].load()>.5f)a.held=true;else a.release=true;
 }
}
void Instrument::begin(){
 int k=audition.exchange(-1);
 if(k>=0){
  for(auto&a:vs)if(a.preview)a.release=true;
  if(k==99){silence();return;}
  chord=k%10; action=k/10; step=next=0;
 }
}
void Instrument::schedule(){
 if(action<0||next-->0)return;
 if(action==0){play(tuning[chord],.81f,-1,0,chord,int(fs*2));action=-1;return;}
 if(action>=3){play(action-3,.84f,-1,0,chord,int(fs*1.8));action=-1;return;}
 if(action==1){
  while(step<6&&!patterns[chord][step])step++;
  if(step<6){play(patterns[chord][step],.87f-step*.043f,-1,0,step,int(fs*2.5));step++;}
  next=int(fs*.025);if(step>=6)action=-1;
 }else{
  constexpr int order[]={0,2,3,4,5,4,3,2,0,3,4,5,4,3,2,4};
  int st=order[step];while(!patterns[chord][st])++st;
  play(patterns[chord][st],step%4?.66f:.84f,-1,0,st,int(fs*.56));
  next=int(fs*.204);if(++step==16)action=-1;
 }
}
void Instrument::render(float& l,float& r){
 schedule();
 if(!(clock&31)){
  const float alpha=1-std::exp(-32.f/(.016f*float(fs)));
  for(int i=0;i<Count;i++)current[i]+=alpha*(param[i].load()-current[i]);
  releaseRate=float(exp(-1/(fs*(.012+.39*current[Release]*current[Release]))));
  muteRate=float(exp(-(0.09+27*std::pow(current[Damp],3))/fs));
  float hz=std::clamp(1350.f+current[Bright]*14800-current[Warm]*1800,670.f,17000.f);
  tone=float(1-exp(-tau*hz/fs));bend=exp2f((current[Bend]-.5f)/3.f);
  drive=current[Drive]*current[Drive]*26;output=1.4f*current[Output]*current[Output];
  if(current[Pedal]<.5f)for(auto& v:vs)if(v.held)v.release=true;
 }
 if(!(clock&127)){
  for(int i=0;i<6;i++){motion[i]=energy[i];energy[i]*=float(exp(-128/(fs*.39)));}
  level=peak;
 }
 clock=(clock+1)&32767;
 auto&p=current;
 float a=0,b=0;
 for(auto&v:vs)if(v.wave){
  int i=int(v.pos);
  if(i+1>=v.wave->length||v.env<.0001f){v.wave=nullptr;continue;}
  auto pair=pcm+v.wave->at+i;
  float x=(pair[0]+float(v.pos-i)*(pair[1]-pair[0]))/32768.f;
  float vib=0;
  if(p[Vibrato]>.005f&&v.age>fs*.24){
   v.phase+=float(tau*5.9/fs);vib=.014f*p[Vibrato]*sinf(v.phase)*std::min(1.f,float((v.age/fs-.24)*5));
  }
  v.pos+=v.rate*bend*(1+vib);
  if(v.gate>0&&!--v.gate)v.release=true;
  v.env*=v.release?releaseRate:muteRate;
  v.lp+=tone*(x-v.lp);
  float attack=std::max(0.f,1.f-float(v.age/(fs*.059)));
  x=(v.lp+(x-v.lp)*(.4f+p[Bright]-.7f*p[Warm]-.5f*p[Damp]))*v.env*v.gain*(1+(p[Pick]-.5f)*attack*1.45f);
  v.age++;float pan=(v.str-2.5f)*p[Width]*.134f;
  a+=x*(1-pan);b+=x*(1+pan);
  energy[v.str]=std::max(energy[v.str],std::min(1.f,std::abs(x)*3.6f));
 }
 float x=(a+b)*.5f,side=(a-b)*.5f;
 body+=coef[2]*(x-body);
 x+=body*((p[Body]-.5f)*1.35f+p[Warm]*.46f);
 lo+=coef[0]*(x-lo);hi+=coef[1]*(x-hi);
 x+=1.6f*((p[Bass]-.5f)*lo+(p[Mid]-.5f)*(hi-lo)+(p[Treble]-.5f)*(x-hi));
 envelope=std::max(std::abs(x),envelope*coef[5]);
 x*=(1+p[Compression]*1.55f)/(1+p[Compression]*envelope*6.5f);
 float wet=std::min(1.f,p[Drive]*3);
 if(wet>.0001f)x+=(tanhf(x*(1+drive))*(.46f-.16f*wet)-x)*wet;
 soft+=(coef[1]+.27f*(1-p[Cabinet]))*(x-soft);
 x+=(soft-x)*p[Cabinet];side*=1-.85f*p[Drive];
 lfo+=float(tau*.72/fs);if(lfo>tau)lfo-=float(tau);
 float depth=.0035f*sinf(lfo);
 float z[2]={x+side,x-side};
 for(int c=0;c<2;c++){
  chorus[c].write(z[c]);float mod=chorus[c].readFrac(float(fs)*(.018f+(c?depth:-depth)));
  z[c]+=(mod-z[c]*.5f)*p[Chorus]*.72f;
 }
 float taps[2]={echo[0].read(int(fs*.321)),echo[1].read(int(fs*.429))};
 for(int c=0;c<2;c++){
  echo[c].write(z[c]+taps[1-c]*.36f);z[c]+=taps[c]*p[Delay]*.68f;
  float room=0;
  for(int j=c;j<6;j+=2){
   auto& d=comb[j];float t=d.data[d.index];room+=t;
   d.write(z[c]+t*(.56f+p[Room]*.29f));
  }
  z[c]+=room*.19f*p[Room];
 }
 float mid=(z[0]+z[1])*.5f,w=(z[0]-z[1])*p[Width];
 l=tanhf((mid+w)*output);r=tanhf((mid-w)*output);
 peak=std::max({std::abs(l),std::abs(r),peak*coef[5]});
}
}
