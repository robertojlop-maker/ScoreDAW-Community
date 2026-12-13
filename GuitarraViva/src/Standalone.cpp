#include <string>
#include "Panel.h"
#include <mmsystem.h>
#include <thread>
#include <gdiplus.h>
#include <xmmintrin.h>
using namespace Viva;
namespace {
Instrument guitar;
std::atomic<bool> running{true};
void play(HWAVEOUT out){
 _mm_setcsr(_mm_getcsr()|0x8040);
 WAVEHDR buf[4]{};short data[4][512]{};
 for(int i=0;i<4;i++){buf[i].lpData=(LPSTR)data[i];buf[i].dwBufferLength=sizeof data[i];waveOutPrepareHeader(out,&buf[i],sizeof(WAVEHDR));}
 int index=0;
 while(running){
  auto& b=buf[index];if(b.dwFlags&WHDR_INQUEUE){Sleep(1);continue;}
  guitar.begin();short* dst=data[index];
  for(int i=0;i<256;i++){float l,r;guitar.render(l,r);*dst++=short(l*32767);*dst++=short(r*32767);}
  if(waveOutWrite(out,&b,sizeof b)!=MMSYSERR_NOERROR)break;
  index=(index+1)%4;
 }
 waveOutReset(out);for(auto& b:buf)waveOutUnprepareHeader(out,&b,sizeof b);
}
LRESULT CALLBACK top(HWND w,UINT m,WPARAM a,LPARAM b){
 if(m==WM_DESTROY){PostQuitMessage(0);return 0;}
 if(m==WM_KEYDOWN&&!(b&(1<<30))){
  if(a>='1'&&a<='6')guitar.audition=a-'1';
  if(a==VK_SPACE)guitar.audition=99;
 }
 return DefWindowProcW(w,m,a,b);
}
bool shot(HWND panel,const wchar_t* path){
 Gdiplus::Bitmap pic(screenW,screenH,PixelFormat32bppRGB);
 {Gdiplus::Graphics g(&pic);HDC dc=g.GetHDC();SendMessageW(panel,WM_PRINTCLIENT,(WPARAM)dc,PRF_CLIENT);g.ReleaseHDC(dc);}
 CLSID png{0x557cf406,0x1a04,0x11d3,{0x9a,0x73,0,0,0xf8,0x1e,0xf3,0x2e}};
 return pic.Save(path,&png)==Gdiplus::Ok;
}
}
int WINAPI wWinMain(HINSTANCE inst,HINSTANCE,PWSTR arg,int show){
 SetProcessDPIAware();guitar.pcm=recordings(inst);if(!guitar.pcm)return 1;
 guitar.reset(48000);WNDCLASSW wc{};wc.hInstance=inst;wc.lpszClassName=L"VivaPlayer";wc.lpfnWndProc=top;wc.hCursor=LoadCursor(nullptr,IDC_ARROW);RegisterClassW(&wc);
 DWORD style=WS_OVERLAPPED|WS_CAPTION|WS_SYSMENU|WS_MINIMIZEBOX|WS_CLIPCHILDREN;
 RECT r{0,0,screenW,screenH};AdjustWindowRect(&r,style,FALSE);
 auto w=CreateWindowExW(0,wc.lpszClassName,L"Guitarra Viva Studio",style,CW_USEDEFAULT,CW_USEDEFAULT,r.right-r.left,r.bottom-r.top,nullptr,nullptr,inst,nullptr);
 if(!w)return 2;
 HWND panel=makePanel(w,inst,{guitar,[](int){},[](int){},[](int i,float x){guitar.param[i]=x;}});
 if(!panel)return 3;
 if(!wcscmp(arg,L"--test")){
  auto click=[&](int x,int y){SendMessageW(panel,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(x,y));SendMessageW(panel,WM_LBUTTONUP,0,MAKELPARAM(x,y));};
  if(!shot(panel,L"nylon.png"))return 4;
  for(int m=0;m<5;++m){
   click(68+m*139,98);if(guitar.selected!=8*m)return 5;
   click(802,268);guitar.reset(48000);guitar.begin();float peak=0,l,r;
   for(int j=0;j<8800;j++){guitar.render(l,r);peak=std::max(peak,fabsf(l));}
   if(peak<.01f||guitar.motion[5]<.1f)return 6;
   if(!shot(panel,(std::to_wstring(m)+L"-test.png").c_str()))return 7;
   click(830,313);guitar.begin();if(guitar.level>0)return 8;
  }
  SendMessageW(panel,WM_LBUTTONDOWN,MK_LBUTTON,MAKELPARAM(73,467));SendMessageW(panel,WM_MOUSEMOVE,MK_LBUTTON,MAKELPARAM(73,420));SendMessageW(panel,WM_LBUTTONUP,0,MAKELPARAM(73,420));
  if(guitar.param[Bright]<.55f)return 9;
  DestroyWindow(w);return 0;
 }
 WAVEFORMATEX fmt{WAVE_FORMAT_PCM,2,48000,192000,4,16,0};HWAVEOUT device{};
 if(waveOutOpen(&device,WAVE_MAPPER,&fmt,0,0,CALLBACK_NULL)){MessageBoxW(w,L"No hay salida estéreo disponible a 48 kHz.",L"Guitarra Viva",MB_ICONWARNING);DestroyWindow(w);return 10;}
 std::thread worker(play,device);ShowWindow(w,show);MSG msg;
 while(GetMessageW(&msg,nullptr,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
 running=false;worker.join();waveOutClose(device);return 0;
}

