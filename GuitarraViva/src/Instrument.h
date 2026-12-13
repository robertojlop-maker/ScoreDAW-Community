#pragma once
#include <algorithm>
#include <atomic>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>
#include <cstring>
namespace Viva {
enum Param {Bright,Warm,Pick,Body,Damp,Release,Bass,Mid,Treble,Drive,Cabinet,Compression,Chorus,Delay,Room,Vibrato,Width,Output,Model,Bend,Pedal,Count};
constexpr const wchar_t* names[]={L"Brillo",L"Calidez",L"Ataque",L"Cuerpo",L"Apagado",L"Cola",L"Graves",L"Medios",L"Agudos",L"Drive",L"Pantalla",L"Compresor",L"Chorus",L"Delay",L"Reverb",L"Vibrato",L"Estéreo",L"Salida",L"Guitarra",L"Pitch bend",L"Pedal"};
constexpr const wchar_t* models[]={L"Nailon",L"Acústica",L"Strat",L"Les Paul",L"Hollow"};
constexpr int tuning[]={40,45,50,55,59,64};
constexpr int patterns[][6]={{40,47,52,56,59,64},{0,45,52,57,60,64},{0,48,52,55,60,64},{43,47,50,55,59,67},{0,0,50,57,62,66},{40,47,52,55,59,64}};
constexpr const wchar_t* chordNames[]={L"E",L"Am",L"C",L"G",L"D",L"Em"};
using State=std::array<float,Count>;
struct Patch {int model;const wchar_t*name;int b,w,p,body,damp,rel,lo,mid,hi,drive,cab,comp,chorus,delay,room,vib,width,out;};
constexpr Patch presets[]={
 {0,L"Granada",58,43,41,60,0,38,51,53,52,0,0,21,0,0,24,0,54,66},
 {0,L"Patio de Sevilla",72,30,83,46,16,23,48,54,59,0,0,28,0,4,15,0,42,63},
 {0,L"Bossa de noche",34,74,22,56,28,18,54,58,46,0,0,28,3,0,10,0,36,69},
 {0,L"Bolero azul",53,64,38,48,5,55,54,48,50,0,0,29,16,12,29,13,58,65},
 {0,L"Andante",48,55,17,57,0,67,54,55,49,0,0,12,0,0,50,5,72,65},
 {0,L"Cuerdas de cristal",76,27,44,42,0,51,47,44,62,0,0,18,32,26,44,4,84,61},
 {0,L"Tango de cámara",60,48,60,55,44,16,50,62,54,5,0,11,0,0,8,0,28,65},
 {0,L"Serenata",46,68,34,56,0,58,54,48,53,0,0,12,4,5,35,14,65,64},
 {1,L"Porch Light",59,38,43,47,0,39,51,48,55,0,0,24,0,0,16,0,50,69},
 {1,L"Nashville",72,28,75,33,14,21,49,40,61,2,0,46,0,8,14,0,56,64},
 {1,L"Fingerstyle",59,54,43,58,0,55,53,56,47,0,0,36,0,0,24,0,71,66},
 {1,L"Folk de montaña",49,62,27,72,8,31,57,53,51,0,0,19,0,0,9,0,34,65},
 {1,L"Pop acústico",68,39,54,43,3,35,49,44,56,0,0,49,19,13,30,0,78,65},
 {1,L"Balada de estudio",49,47,29,55,0,55,52,44,53,0,0,34,27,16,40,4,84,62},
 {1,L"Bluegrass",83,25,80,38,36,23,43,63,54,0,0,24,0,0,7,0,48,66},
 {1,L"Cielo abierto",60,46,30,63,0,80,56,47,58,0,0,37,41,41,59,4,96,58},
 {2,L"Pacific Clean",65,42,53,43,0,36,46,49,59,8,30,34,12,6,24,0,68,64},
 {2,L"Funk de bolsillo",85,23,94,46,65,9,47,58,67,8,18,76,0,0,5,0,37,61},
 {2,L"Texas Shuffle",62,48,68,54,11,28,49,59,52,43,64,35,0,4,12,13,46,56},
 {2,L"Surf y sal",75,30,74,41,0,43,41,50,62,20,49,32,13,26,66,14,81,58},
 {2,L"Indie Chorus",58,40,41,51,0,54,46,47,56,15,45,42,66,17,32,0,88,57},
 {2,L"Rock de estadio",56,46,54,52,0,51,56,50,57,66,68,47,16,22,24,24,73,54},
 {2,L"Chicken Pickin'",84,19,85,34,32,18,47,56,68,12,26,56,0,14,7,0,46,62},
 {2,L"Post Rock",49,54,19,53,0,79,49,42,60,25,49,45,47,62,66,10,94,52},
 {3,L"Amber Crunch",58,54,66,52,4,29,56,57,54,51,66,38,0,4,15,0,55,59},
 {3,L"Blues de medianoche",39,73,33,63,0,50,48,67,50,36,54,37,5,9,28,23,47,58},
 {3,L"British Lead",62,47,66,53,0,55,46,67,55,74,72,48,8,24,22,29,63,54},
 {3,L"Hard Rock",62,51,77,52,21,21,59,51,58,78,79,41,0,0,13,0,46,54},
 {3,L"Metal rítmico",69,34,82,49,48,12,61,28,65,94,85,56,0,0,5,0,48,52},
 {3,L"Solo melódico",54,58,33,62,0,71,49,69,51,65,60,50,18,31,37,34,76,52},
 {3,L"Power Ballad",55,53,45,59,0,49,56,48,54,40,46,39,36,23,42,11,85,57},
 {3,L"Garage",77,32,89,45,20,20,53,72,49,62,86,29,0,5,9,0,22,58},
 {4,L"Jazz Club",28,74,24,66,3,43,55,61,41,8,55,22,0,0,17,4,35,69},
 {4,L"Swing manouche",73,34,89,59,39,21,47,65,54,15,24,30,0,0,8,0,42,61},
 {4,L"Cool Jazz",31,74,14,57,0,57,46,68,45,3,51,26,13,11,31,12,59,65},
 {4,L"Rockabilly",75,30,77,48,17,31,49,51,61,28,40,38,0,29,11,0,56,57},
 {4,L"Soul Garden",51,55,42,59,7,39,49,57,48,22,39,53,29,6,18,7,68,59},
 {4,L"West Coast",56,44,40,56,0,55,51,48,54,14,29,35,37,20,33,12,79,59},
 {4,L"Bebop",42,66,53,63,23,13,50,67,47,8,43,29,0,0,10,3,36,66},
 {4,L"Velvet Room",35,62,24,66,0,65,53,51,52,15,33,21,27,40,58,12,89,55}
};
inline State values(int i){
 const auto& a=presets[i];
 return {a.b*.01f,a.w*.01f,a.p*.01f,a.body*.01f,a.damp*.01f,a.rel*.01f,a.lo*.01f,a.mid*.01f,a.hi*.01f,a.drive*.01f,a.cab*.01f,a.comp*.01f,a.chorus*.01f,a.delay*.01f,a.room*.01f,a.vib*.01f,a.width*.01f,a.out*.01f,a.model*.25f,.5f,0};
}
struct Sample{int model,key,velocity,cents100,at,length;};
#include "notes.h"
struct Voice {
 const Sample* wave=nullptr;
 double pos=0,rate=0;
 int pitch=0,id=-1,channel=0,str=0,age=0,gate=-1;
 float env=0,gain=0,lp=0,phase=0;
 bool release=false,held=false,preview=false;
};
struct Ring {
 std::vector<float> data;
 int index=0;
 void reset(int length){data.assign(length,0);index=0;}
 float read(int n) const{int at=index-n;if(at<0)at+=(int)data.size();return data[at];}
 float readFrac(float d)const{int n=int(d);return read(n)+(d-n)*(read(n+1)-read(n));}
 void write(float x){data[index]=x;if(++index==(int)data.size())index=0;}
};
class Instrument{
public:
 const int16_t* pcm=nullptr;
 std::atomic<float> param[Count]{},motion[6]{},level{0};
 std::atomic<int> finger[6]{},audition{-1},selected{0};
 State current{};
 Instrument(){auto a=values(0);for(int i=0;i<Count;++i)param[i]=a[i];}
 State snapshot()const{State a;for(int i=0;i<Count;i++)a[i]=param[i].load();return a;}
 void reset(double sr);
 void begin();
 void play(int note,float vel,int id,int channel,int string=-1,int gate=-1);
 void stop(int n,int id,int channel);
 void render(float& l,float& r);
 void silence();
private:
 double fs=44100;
 Voice vs[32]{};
 Ring echo[2],chorus[2],comb[6];
 int clock=0,next=0,step=0,action=-1,chord=0;
 float lo=0,hi=0,body=0,soft=0,envelope=0,lfo=0,peak=0;
 float energy[6]{},coef[6]{},releaseRate=0,muteRate=0,tone=0,bend=1,drive=0,output=0;
 void schedule();
};
}
