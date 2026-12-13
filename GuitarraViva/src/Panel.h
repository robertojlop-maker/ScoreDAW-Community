#pragma once
#include "Instrument.h"
#include <windows.h>
#include <functional>
namespace Viva {
constexpr int screenW=1010,screenH=660;
struct Control {
 Instrument& synth;
 std::function<void(int)> start,end;
 std::function<void(int,float)> change;
};
HWND makePanel(HWND parent,HINSTANCE dll,Control control,int w=screenW,int h=screenH);
inline const int16_t* recordings(HINSTANCE dll) {
 auto h=FindResourceW(dll,MAKEINTRESOURCEW(101),RT_RCDATA);
 if(!h||SizeofResource(dll,h)<(samples[std::size(samples)-1].at+samples[std::size(samples)-1].length)*2)return nullptr;
 return static_cast<const int16_t*>(LockResource(LoadResource(dll,h)));
}
}
