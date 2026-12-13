#include "public.sdk/source/vst/vstsinglecomponenteffect.h"
#include "public.sdk/source/common/pluginview.h"
#include "public.sdk/source/main/pluginfactory.h"
#include "pluginterfaces/base/ibstream.h"
#include "pluginterfaces/vst/ivstevents.h"
#include "pluginterfaces/vst/ivstparameterchanges.h"
#include "pluginterfaces/vst/ivstmidicontrollers.h"
#include "Panel.h"
#include <xmmintrin.h>
extern HINSTANCE ghInst;
bool InitModule(){return true;}
bool DeinitModule(){return true;}
using namespace Steinberg;
using namespace Steinberg::Vst;
using namespace Viva;
namespace {
const FUID uid(0x64D54AF2,0xA7124162,0xB134EA33,0x8705D7AA);
struct Data {uint32_t magic=0x47565331;int patch;State state;};
class Guitar final:public SingleComponentEffect, public IMidiMapping {
public:
 Instrument inst;
 static FUnknown* create(void*){return static_cast<IComponent*>(new Guitar);}
 tresult PLUGIN_API queryInterface(const TUID iid,void** obj) override{
  DEF_INTERFACE(IMidiMapping)
  return SingleComponentEffect::queryInterface(iid,obj);
 }
 REFCOUNT_METHODS(SingleComponentEffect)
 tresult PLUGIN_API getMidiControllerAssignment(int32 bus,int16 ch,CtrlNumber cc,ParamID& id)override{
  if(bus!=0)return kResultFalse;
  switch(cc){case kPitchBend:id=Bend;break;case kCtrlSustainOnOff:id=Pedal;break;case kCtrlModWheel:id=Vibrato;break;default:return kResultFalse;}
  return kResultOk;
 }
 tresult PLUGIN_API initialize(FUnknown* host)override{
  if(SingleComponentEffect::initialize(host)!=kResultOk)return kResultFalse;
  inst.pcm=recordings(ghInst);if(!inst.pcm)return kResultFalse;
  addAudioOutput(STR16("Stereo"),SpeakerArr::kStereo);addEventInput(STR16("MIDI"),16);
  for(int i=0;i<Count;i++){
   auto title=reinterpret_cast<const TChar*>(names[i]);
   if(i==Model){
    auto list=new StringListParameter(title,i);
    for(auto s:models)list->appendString(reinterpret_cast<const TChar*>(s));
    parameters.addParameter(list);
   }else parameters.addParameter(title,nullptr,i==Pedal?1:0,inst.param[i].load(),ParameterInfo::kCanAutomate,i);
  }
  return kResultOk;
 }
 tresult PLUGIN_API setBusArrangements(SpeakerArrangement* in,int32 ni,SpeakerArrangement* out,int32 no)override{
  return ni==0&&no==1&&out&&*out==SpeakerArr::kStereo?kResultTrue:kResultFalse;
 }
 tresult PLUGIN_API setActive(TBool active)override{
  if(active)inst.reset(processSetup.sampleRate);else inst.silence();return kResultOk;
 }
 tresult PLUGIN_API setProcessing(TBool state)override{if(!state)inst.silence();return kResultOk;}
 uint32 PLUGIN_API getTailSamples()override{return uint32(processSetup.sampleRate*5);}
 tresult PLUGIN_API getState(IBStream* b)override{
  Data d;d.patch=inst.selected.load();d.state=inst.snapshot();int32 n=0;
  return b&&b->write(&d,sizeof d,&n)==kResultOk&&n==sizeof d?kResultOk:kResultFalse;
 }
 tresult PLUGIN_API setState(IBStream* b)override{
  Data d;int32 n=0;
  if(!b||b->read(&d,sizeof d,&n)!=kResultOk||n!=sizeof d||d.magic!=0x47565331||d.patch<0||d.patch>=int(std::size(presets)))return kResultFalse;
  for(auto x:d.state)if(!(x>=0&&x<=1))return kResultFalse;
  inst.selected=d.patch;
  for(int i=0;i<Count;++i)setParamNormalized(i,d.state[i]);
  return kResultOk;
 }
 tresult PLUGIN_API setComponentState(IBStream*b)override{return setState(b);}
 tresult PLUGIN_API setParamNormalized(ParamID id,ParamValue val) override{
  if(id>=Count||!std::isfinite(val))return kInvalidArgument;
  inst.param[id]=float(std::clamp(val,0.,1.));
  return SingleComponentEffect::setParamNormalized(id,val);
 }
 ParamValue PLUGIN_API getParamNormalized(ParamID id)override{return id<Count?inst.param[id].load():0.;}
 IPlugView* PLUGIN_API createView(FIDString type)override;
 tresult PLUGIN_API process(ProcessData& data)override{
  unsigned int prev=_mm_getcsr();_mm_setcsr(prev|0x8040);
  if(auto changes=data.inputParameterChanges){
   for(int i=0;i<changes->getParameterCount();i++){
    auto q=changes->getParameterData(i);if(!q||!q->getPointCount())continue;
    auto id=q->getParameterId();int32 off;double x;
    if(id<Count&&q->getPoint(q->getPointCount()-1,off,x)==kResultOk&&std::isfinite(x))inst.param[id]=float(std::clamp(x,0.,1.));
   }
  }
  auto events=data.inputEvents;
  int at=0,count=events?events->getEventCount():0;
  Event e{};bool ok=count&&events->getEvent(0,e)==kResultOk;
  if(data.numSamples>0&&data.numOutputs&&data.outputs[0].numChannels>=2&&data.symbolicSampleSize==kSample32){
   auto& out=data.outputs[0];auto channels=out.channelBuffers32;
   out.silenceFlags=0;inst.begin();
   for(int i=0;i<data.numSamples;i++){
    while(ok&&e.sampleOffset<=i){
     if(e.type==Event::kNoteOnEvent){
      auto& n=e.noteOn;
      if(n.velocity>0)inst.play(n.pitch,n.velocity,n.noteId,n.channel);
      else inst.stop(n.pitch,n.noteId,n.channel);
     }else if(e.type==Event::kNoteOffEvent)inst.stop(e.noteOff.pitch,e.noteOff.noteId,e.noteOff.channel);
     ok=++at<count&&events->getEvent(at,e)==kResultOk;
    }
    inst.render(channels[0][i],channels[1][i]);
   }
  }
  _mm_setcsr(prev);return kResultOk;
 }
};
class View final:public CPluginView {
 Guitar* synth; HWND window=nullptr;
public:
 View(Guitar*g):synth(g){rect=ViewRect(0,0,screenW,screenH);synth->addRef();}
 ~View()override{if(window)removed();synth->release();}
 tresult PLUGIN_API isPlatformTypeSupported(FIDString t)override{return t&&!strcmp(t,kPlatformTypeHWND)?kResultTrue:kResultFalse;}
 tresult PLUGIN_API attached(void* parent,FIDString type)override{
  if(!parent||window||isPlatformTypeSupported(type)!=kResultTrue)return kResultFalse;
  window=makePanel((HWND)parent,ghInst,{synth->inst,[this](int i){synth->beginEdit(i);},[this](int i){synth->endEdit(i);},
   [this](int i,float v){synth->setParamNormalized(i,v);synth->performEdit(i,v);}},rect.getWidth(),rect.getHeight());
  if(!window)return kResultFalse;
  systemWindow=parent;return kResultTrue;
 }
 tresult PLUGIN_API removed()override{if(window&&IsWindow(window))DestroyWindow(window);window=nullptr;systemWindow=nullptr;return kResultTrue;}
 tresult PLUGIN_API onSize(ViewRect* r)override{
  if(!r)return kInvalidArgument;rect=*r;
  if(window)MoveWindow(window,0,0,rect.getWidth(),rect.getHeight(),TRUE);
  return kResultTrue;
 }
};
IPlugView* PLUGIN_API Guitar::createView(FIDString type){return type&&!strcmp(type,ViewType::kEditor)?new View(this):nullptr;}
}
BEGIN_FACTORY("ScoreDAW","https://www.master-the-guitar.com","",PFactoryInfo::kNoFlags)
DEF_CLASS2(INLINE_UID_FROM_FUID(uid),PClassInfo::kManyInstances,kVstAudioEffectClass,"Guitarra Viva",0,"Instrument|Synth","1.0.0",kVstVersionString,Guitar::create)
END_FACTORY
