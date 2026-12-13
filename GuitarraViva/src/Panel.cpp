#include "Panel.h"
#include <gdiplus.h>
#include <windowsx.h>
#include <commctrl.h>
#include <shlwapi.h>
#include <commdlg.h>
#include <memory>
#include <string>
#include <fstream>
namespace Viva {
using namespace Gdiplus;
using std::wstring;
namespace {
constexpr DWORD bg=0xff101218,card=0xff191d25,line=0xff303640,ink=0xfff5f1ea,muted=0xffaab2c2,
 gold=0xffffc47a,mint=0xff62e8cc,blue=0xff9ebaff;
const wchar_t* tab[]={L"Nailon",L"Acústica · acero",L"Strat",L"Les Paul",L"Hollow"};
const wchar_t* open[]={L"E2",L"A2",L"D3",L"G3",L"B3",L"E4"};
const wchar_t* tips[]={L"Realza el detalle de la cuerda.",L"Suaviza los agudos y refuerza el cuerpo.",L"Intensidad inicial de la púa.",L"Resonancia de la caja.",L"Acorta las notas como al apoyar la palma.",L"Duración al soltar la tecla.",L"Graves · centro neutro",L"Medios · centro neutro",L"Agudos · centro neutro",L"Saturación del amplificador.",L"Suaviza el sonido como un gabinete de guitarra.",L"Equilibra el nivel entre notas suaves y fuertes.",L"Engrosa el sonido con una copia modulada.",L"Ecos alternados a izquierda y derecha.",L"Ambiente de la sala.",L"Vibrato progresivo al sostener una nota.",L"Apertura de la imagen estéreo.",L"Volumen final del instrumento."};
struct Plate {
 float scale,x,y,b,n,t,db,dn;
 Plate(int m){
  const int widths[]={1034,1046,1036,1010,1035},bridge[]={176,193,166,174,199},lens[]={650,645,648,628,628},tail[]={13,13,15,46,63};
  scale=680.f/widths[m];x=36;y=255;b=x+(12+bridge[m])*scale;n=b+lens[m]*scale;t=b-tail[m]*scale;
  db=scale*(m<2?11:10.4f);dn=scale*(m?7.1f:8.6f);
 }
 float spacing(float x)const{return db+(dn-db)*(x-b)/(n-b);}
};
void pill(Graphics&g,float x,float y,float w,float h,float r,DWORD fill,DWORD edge=0){
 GraphicsPath p;float d=r*2;p.AddArc(x,y,d,d,180,90);p.AddArc(x+w-d,y,d,d,270,90);p.AddArc(x+w-d,y+h-d,d,d,0,90);p.AddArc(x,y+h-d,d,d,90,90);p.CloseFigure();
 SolidBrush b{Color(fill)};g.FillPath(&b,&p);if(edge){Pen a{Color(edge)};g.DrawPath(&a,&p);}
}
void label(Graphics&g,const wstring&s,float x,float y,float w,float h,float size,DWORD color,bool bold=false,int align=1){
 Font f(L"Segoe UI",size,bold?FontStyleBold:FontStyleRegular,UnitPixel);SolidBrush b{Color(color)};
 StringFormat fmt;fmt.SetAlignment((StringAlignment)align);fmt.SetLineAlignment(StringAlignmentCenter);fmt.SetFormatFlags(StringFormatFlagsNoWrap);fmt.SetTrimming(StringTrimmingEllipsisCharacter);
 g.DrawString(s.c_str(),-1,&f,RectF(x,y,w,h),&fmt,&b);
}
void setup(Graphics&g){g.SetSmoothingMode(SmoothingModeAntiAlias);g.SetTextRenderingHint(TextRenderingHintAntiAliasGridFit);g.SetInterpolationMode(InterpolationModeHighQualityBicubic);}
struct Panel{
 HWND win;Control c;
 ULONG_PTR token=0;
 std::unique_ptr<Bitmap> base,frame,img[5];
 IStream* streams[5]{};
 State s{};int patch=-1,model=0,chord=0,drag=-1,hover=-1,origin=0;
 float initial=0,activity=0;bool dirty=true;
 struct Box{RectF r;int id;};std::vector<Box> boxes;
 Panel(HWND w,HINSTANCE dll,Control ct):win(w),c(ct){
  GdiplusStartupInput input;GdiplusStartup(&token,&input,nullptr);
  base.reset(new Bitmap(screenW,screenH,PixelFormat32bppPARGB));frame.reset(new Bitmap(screenW,screenH,PixelFormat32bppPARGB));
  for(int m=0;m<5;m++){
   auto h=FindResourceW(dll,MAKEINTRESOURCEW(110+m),RT_RCDATA);if(!h)continue;
   auto p=static_cast<BYTE*>(LockResource(LoadResource(dll,h)));
   streams[m]=SHCreateMemStream(p,SizeofResource(dll,h));if(streams[m])img[m].reset(Bitmap::FromStream(streams[m]));
  }
 }
 ~Panel(){base.reset();frame.reset();for(int i=0;i<5;i++){img[i].reset();if(streams[i])streams[i]->Release();}GdiplusShutdown(token);}
 void refresh(){dirty=true;InvalidateRect(win,nullptr,FALSE);}
 void drawBase(){
  Graphics g(base.get());setup(g);g.Clear(Color(bg));boxes.clear();
  s=c.synth.snapshot();model=int(s[Model]*4+.5f);patch=c.synth.selected;
  auto a=values(patch);bool edited=false;for(int i=0;i<=Model;i++)if(fabs(s[i]-a[i])>.0001f)edited=true;
  auto btn=[&](int id,float x,float y,float w,float h,const wstring&title,bool active=false,DWORD col=gold){
   boxes.push_back({RectF(x,y,w,h),id});bool hot=hover==id;
   pill(g,x,y,w,h,7,active?col:hot?0xff373e49:0xff232832,active?col:hot?col:0xff3a404c);
   label(g,title,x,y-1,w,h,13,active?bg:ink,true);
  };
  for(int i=0;i<6;i++){int h[]={10,21,31,24,18,9};pill(g,22+5*i,34-h[i]*.5f,3,h[i],1.4f,gold);}
  label(g,L"GUITARRA VIVA",62,8,207,31,21,ink,true,0);label(g,L"S T U D I O    /    0 1",63,36,205,19,10,gold,true,0);
  btn(30,284,14,37,38,L"❮");btn(31,327,14,345,38,wstring(presets[patch].name)+(edited?L"  *":L"")+L"     ▾");btn(32,678,14,37,38,L"❯");
  btn(33,749,14,110,38,L"Abrir preset");btn(34,868,14,124,38,L"Guardar como");
  pill(g,17,67,717,320,13,card,line);pill(g,748,67,244,320,13,card,line);
  LinearGradientBrush stage(Point(0,120),Point(0,386),Color(0xff232934),Color(0xff11141a));
  g.FillRectangle(&stage,19,123,714,252);
  Plate p(model);
  if(img[model])g.DrawImage(img[model].get(),RectF(p.x,p.y-p.scale*218,680,p.scale*436));
  for(int m=0;m<5;m++)btn(40+m,32+139*m,81,132,32,tab[m],m==model);
  label(g,L"TOCA EL DIAPASÓN",515,350,190,23,10,muted,true,0);
  label(g,L"PRUEBA DE SONIDO",764,77,216,27,14,ink,true,0);
  label(g,L"CUERDAS AL AIRE",764,113,220,19,10,muted,true,0);
  label(g,L"ACORDE",764,182,220,19,10,muted,true,0);
  for(int i=0;i<6;i++){btn(50+i,764+36*i,138,32,33,open[i]);btn(60+i,764+36*i,207,32,33,chordNames[i],chord==i,mint);}
  btn(70,764,255,102,38,L"Rasgueo",true,mint);btn(71,875,255,101,38,L"Arpegio",true,mint);
  btn(72,764,303,212,34,L"■   Silenciar");
  const wchar_t* titles[]={L"CARÁCTER",L"EQ  /  AMPLIFICADOR",L"EFECTOS  /  SALIDA"};
  DWORD colors[]={gold,blue,mint};
  for(int j=0;j<3;j++){
   float left=17+329*j;DWORD col=colors[j];
   pill(g,left,400,317,225,12,card,line);pill(g,left+16,416,5,12,2,col);
   label(g,titles[j],left+29,405,269,33,12,col,true,0);
   for(int k=0;k<6;k++){
    int id=j*6+k;float x=left+56+102*(k%3),y=467+89*(k/3),v=s[id];
    boxes.push_back({RectF(x-46,y-29,92,84),id});
    Pen back(Color(0xff424855),3.4f),arc(Color(col),3.4f);
    g.DrawArc(&back,x-24,y-24,48.f,48.f,132.f,276.f);
    if(v>.001f)g.DrawArc(&arc,x-24,y-24,48.f,48.f,132.f,276*v);
    LinearGradientBrush knob(PointF(x,y-19),PointF(x,y+18),Color(0xff444b59),Color(0xff21252e));
    g.FillEllipse(&knob,x-19,y-19,38.f,38.f);
    Pen rim(Color(hover==id||drag==id?col:0xff525968),1.f);g.DrawEllipse(&rim,x-19,y-19,38.f,38.f);
    float rad=(132+276*v)*.01745329252f,dx=cosf(rad),dy=sinf(rad);
    Pen mark(Color(ink),2.3f);g.DrawLine(&mark,x+dx*8,y+dy*8,x+dx*16,y+dy*16);
    label(g,names[id],x-50,y+23,100,19,13,ink,true);
    int n=int(v*100+.5);wstring value=std::to_wstring(n)+L"%";
    if(id>=Bass&&id<=Treble)value=(n>50?L"+":L"")+std::to_wstring(n-50);
    label(g,value,x-45,y+40,90,17,12,col);
   }
  }
  int tip=drag>=0?drag:hover;
  label(g,tip>=0&&tip<18?tips[tip]:L"Arrastra las perillas o usa la rueda. Doble clic para restaurar el ajuste del preset.",21,628,745,30,12,muted,false,0);
  label(g,L"PRESET   "+std::to_wstring(patch+1)+L"  /  40",768,628,218,30,11,gold,true,2);
  dirty=false;
 }
 void paint(HDC dc){
  if(dirty||patch!=c.synth.selected||s!=c.synth.snapshot())drawBase();
  {
   Graphics g(frame.get());setup(g);g.DrawImage(base.get(),0,0);
   Plate p(model);float seconds=float(GetTickCount64()%120000)*.001f;
   activity=c.synth.level;
   for(int i=0;i<6;i++){
    float e=c.synth.motion[i];activity=std::max(e,activity);
    int fret=std::clamp(c.synth.finger[i]-tuning[i],0,22);
    float end=p.b+(p.n-p.b)*exp2f(-fret/12.f);
    auto y=[&](float x){return p.y+(2.5f-i)*p.spacing(x);};
    Pen wire(Color(i<3?0xfff0ce91:0xffeeeae1),1.24f-.116f*i);
    g.DrawLine(&wire,p.t,y(p.t),p.n,y(p.n));
    if(e<.009f)continue;
    PointF pts[101];float phase=seconds*(32.f+4.f*i+fret*.4f);
    for(int k=0;k<=100;k++){
     float u=k*.01f,x=p.b+u*(end-p.b);
     pts[k]={x,y(x)+e*4.2f*(sinf(phase)*sinf(3.141593f*u)+.29f*sinf(phase*2)*sinf(6.283185f*u))};
    }
    Pen halo(Color(BYTE(115*e),76,255,216),5.f),vib(Color(BYTE(std::min(255.f,1000*e)),104,255,220),1.55f);
    g.DrawLines(&halo,pts,101);g.DrawLines(&vib,pts,101);
    SolidBrush dot(Color(BYTE(std::min(255.f,1350*e)),108,255,219));
    g.FillEllipse(&dot,end-3.5f,y(end)-3.5f,7.f,7.f);
    g.FillEllipse(&dot,777+36*i,164,6,4);
   }
   float level=c.synth.level;
   for(int j=0;j<30;j++)pill(g,765+j*7.1f,355,5,12,2,j<30*sqrtf(level)?(j>23?gold:mint):0xff363c46);
  }
  RECT rc;GetClientRect(win,&rc);Graphics dest(dc);dest.DrawImage(frame.get(),0,0,int(rc.right),int(rc.bottom));
 }

 int hit(int x,int y){
  for(auto& b:boxes)if(b.r.Contains(float(x),float(y)))return b.id;
  Plate p(model);if(x>=p.b&&x<=p.n&&fabs(y-p.y)<3.1*p.spacing(x)){
   int i=std::clamp(int(roundf(2.5f-(y-p.y)/p.spacing(x))),0,5);
   int fret=x<p.b+(p.n-p.b)*.29f?0:std::clamp(int(ceilf(12*log2f((p.n-p.b)/(x-p.b)))),0,22);
   return (tuning[i]+fret+3)*10+i;
  }return -1;
 }
 void change(int id,float v){c.start(id);c.change(id,v);c.end(id);refresh();}
 void apply(int n,State a){c.synth.selected=n;for(int i=0;i<=Model;i++)change(i,a[i]);}
 void file(bool save){
  wchar_t path[MAX_PATH]{};OPENFILENAMEW of{};of.lStructSize=sizeof of;of.hwndOwner=win;
  of.lpstrFilter=L"Guitarra Viva (*.gvs)\0*.gvs\0\0";of.lpstrFile=path;of.nMaxFile=MAX_PATH;of.lpstrDefExt=L"gvs";
  of.Flags=OFN_NOCHANGEDIR|OFN_PATHMUSTEXIST|(save?OFN_OVERWRITEPROMPT:OFN_FILEMUSTEXIST);
  if(!(save?GetSaveFileNameW(&of):GetOpenFileNameW(&of)))return;
  if(save){
   std::ofstream out(path,std::ios::binary);out<<"GVS1 "<<patch;out.precision(9);for(float x:c.synth.snapshot())out<<" "<<x;
   out.close();if(out)return;
  }else{
   std::ifstream in(path,std::ios::binary);std::string key;int n;State a{};in.width(10);
   if(in>>key>>n&&key=="GVS1"&&n>=0&&n<40){
    bool ok=true;for(float& x:a)if(!(in>>x)||!(x>=0&&x<=1)){ok=false;break;}
    if(ok){apply(n,a);return;}
   }
  }MessageBoxW(win,L"No se pudo leer o guardar este preset.",L"Guitarra Viva",MB_ICONWARNING);
 }
 void press(int id,int y,bool twice){
  if(id<0)return;
  if(id<18){
   if(twice){change(id,values(patch)[id]);return;}
   drag=id;origin=y;initial=s[id];SetCapture(win);c.start(id);return;
  }
  if(id==33||id==34){file(id==34);return;}
  int n=-1;
  if(id==30||id==32)n=(patch+(id==30?39:1))%40;
  if(id==31){
   auto menu=CreatePopupMenu();
   for(int i=0;i<5;i++){
    auto group=CreatePopupMenu();AppendMenuW(menu,MF_POPUP,(UINT_PTR)group,tab[i]);
    for(int j=i*8;j<i*8+8;j++)AppendMenuW(group,MF_STRING|(patch==j?MF_CHECKED:0),1+j,presets[j].name);
   }
   POINT p{327,54};ClientToScreen(win,&p);n=TrackPopupMenu(menu,TPM_RETURNCMD|TPM_NONOTIFY,p.x,p.y,0,win,nullptr)-1;DestroyMenu(menu);
  }
  if(id>=40&&id<45)n=(id-40)*8;
  if(n>=0)apply(n,values(n));
  if(id>=50&&id<56)c.synth.audition=id-50;
  if(id>=60&&id<66){chord=id-60;refresh();}
  if(id==70||id==71)c.synth.audition=(id==70?10:20)+chord;
  if(id==72)c.synth.audition=99;
  if(id>400)c.synth.audition=id;
 }
 void finish(){if(drag>=0){int i=drag;drag=-1;c.end(i);if(GetCapture()==win)ReleaseCapture();refresh();}}
};
LRESULT CALLBACK proc(HWND w,UINT m,WPARAM wp,LPARAM lp,UINT_PTR id,DWORD_PTR data){
 auto& p=*reinterpret_cast<Panel*>(data);
 switch(m){
 case WM_ERASEBKGND:return 1;
 case WM_PRINTCLIENT:p.paint((HDC)wp);return 0;
 case WM_PAINT:{PAINTSTRUCT ps;auto dc=BeginPaint(w,&ps);p.paint(dc);EndPaint(w,&ps);return 0;}
 case WM_TIMER:{
  bool busy=p.activity>.008||p.c.synth.level>.008;
  for(auto& e:p.c.synth.motion)busy|=e>.008;
  if(busy||p.s!=p.c.synth.snapshot()||p.patch!=p.c.synth.selected)InvalidateRect(w,nullptr,FALSE);
  return 0;
 }
 case WM_LBUTTONDOWN:case WM_LBUTTONDBLCLK:case WM_MOUSEMOVE:case WM_MOUSEWHEEL:{
  POINT pt{GET_X_LPARAM(lp),GET_Y_LPARAM(lp)};if(m==WM_MOUSEWHEEL)ScreenToClient(w,&pt);
  RECT r;GetClientRect(w,&r);int x=MulDiv(pt.x,screenW,r.right),y=MulDiv(pt.y,screenH,r.bottom);
  int i=p.hit(x,y);
  if(m==WM_MOUSEMOVE){
   if(p.drag>=0){p.c.change(p.drag,std::clamp(p.initial+(p.origin-y)*.00625f,0.f,1.f));p.refresh();}
   else if(i!=p.hover){p.hover=i;p.refresh();TRACKMOUSEEVENT t{sizeof t,TME_LEAVE,w,0};TrackMouseEvent(&t);}
   SetCursor(LoadCursor(nullptr,p.drag>=0?IDC_SIZENS:i>=0?IDC_HAND:IDC_ARROW));
  }else if(m==WM_MOUSEWHEEL){
   if(i>=0&&i<18)p.change(i,std::clamp(p.s[i]+GET_WHEEL_DELTA_WPARAM(wp)/6000.f,0.f,1.f));
  }else p.press(i,y,m==WM_LBUTTONDBLCLK);
  return 0;}
 case WM_MOUSELEAVE:p.hover=-1;p.refresh();return 0;
 case WM_LBUTTONUP:case WM_CAPTURECHANGED:p.finish();return 0;
 case WM_NCDESTROY:KillTimer(w,1);p.finish();RemoveWindowSubclass(w,proc,id);delete &p;break;
 }
 return DefSubclassProc(w,m,wp,lp);
}
}
HWND makePanel(HWND parent,HINSTANCE dll,Control control,int w,int h){
 auto child=CreateWindowExW(0,L"STATIC",L"",WS_CHILD|SS_NOTIFY|WS_CLIPSIBLINGS,0,0,w,h,parent,nullptr,dll,nullptr);
 if(!child)return nullptr;auto panel=new Panel(child,dll,control);
 if(!SetWindowSubclass(child,proc,1,(DWORD_PTR)panel)){delete panel;DestroyWindow(child);return nullptr;}
 SetTimer(child,1,30,nullptr);ShowWindow(child,SW_SHOWNOACTIVATE);return child;
}
}

