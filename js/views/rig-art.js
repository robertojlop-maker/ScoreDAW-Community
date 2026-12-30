/* Original vector instrument plates. All parts of a plate share a single uniform scale.
   The controls call the same edit handlers as the rest of the rig. */
(function (D) {
  'use strict';
  const {svg}=D, api=D.rigArt={};
  let serial=0;
  function plate(cls, bounds, title) {
    const id='rig'+(++serial)+'-', defs=svg('defs'), drawing=svg('svg',{
      class:cls, viewBox:bounds, preserveAspectRatio:'xMidYMid meet', 'aria-label':title
    },[defs]);
    const url=name=>'url(#'+id+name+')';
    function gradient(name,colors,dir='v'){
      const coords=dir==='r'?{cx:'.49',cy:'.47',r:'.58'}:dir==='v'?{x1:0,y1:0,x2:0,y2:1}:{x1:0,y1:0,x2:1,y2:0};
      defs.append(svg(dir==='r'?'radialGradient':'linearGradient',{id:id+name,...coords},
        colors.map((c,i)=>svg('stop',{offset:i/(colors.length-1),'stop-color':c}))));
      return url(name);
    }
    const chrome=['#39333c','#dfdcd2','#fffef5','#8e8990','#555667','#f7f5ee','#858496'];
    const metal=gradient('steel',chrome,'h'),silver=gradient('silver',chrome);
    const brass=['#673413','#f4b94f','#fff6bc','#e7aa3b','#a96119','#67300f','#f5bf53'];
    const gold=gradient('gold',brass,'h'),rim=gradient('rim',brass);
    const pearl=gradient('inlay',['#fffbee','#cec6ae','#faf5db','#b1b8ad']);
    const black=gradient('black',['#57505a','#201f29','#090812','#15131b']);
    const path=(d,fill,stroke='none',w=1)=>svg('path',{d,fill,stroke,'stroke-width':w,'stroke-linejoin':'round','stroke-linecap':'round'});
    const line=(x,y,X,Y,c,w=1)=>path('M'+x+' '+y+'L'+X+' '+Y,'none',c,w);
    const rect=(x,y,width,height,fill,rx=0,stroke='none',w=1)=>svg('rect',{x,y,width,height,fill,rx,stroke,'stroke-width':w});
    const dot=(cx,cy,r,fill,stroke='none',w=1)=>svg('circle',{cx,cy,r,fill,stroke,'stroke-width':w});
    const oval=(cx,cy,rx,ry,fill,stroke='none',w=1)=>svg('ellipse',{cx,cy,rx,ry,fill,stroke,'stroke-width':w});
    const group=(transform,...kids)=>svg('g',{transform},kids);
    const label=(x,y,text,size=14,color='#efedf9',anchor='middle')=>svg('text',{x,y,fill:color,'font-family':'var(--font)','font-weight':600,'font-size':size,'text-anchor':anchor},text);
    function clipped(name,d,...children){
      defs.append(svg('clipPath',{id:id+name},[path(d,'white')]));
      return svg('g',{'clip-path':url(name)},children);
    }
    return {drawing,gradient,metal,silver,gold,rim,pearl,black,path,line,rect,dot,oval,group,label,clipped};
  }

  // Bridge to nut is the model's scale length in mm. Neck joins and frets use that same axis.
  // Front view with the nut at the right. Negative y is the bass side, positive y the treble side.
  const guitars={
    lespaul:{bridge:174,frets:22,half:21.5,colors:['#ffe494','#f9cb62','#e89a2e','#b55917','#70270e','#361309'],
      body:'M12 0 C12 103 77 165 165 165 C225 165 245 120 296 120 C337 120 385 156 411 127 C424 111 370 113 369 71 C368 43 391 27 431 27 L431 -27 C425 -101 383 -142 330 -130 C300 -124 269 -108 238 -132 C208 -155 187 -165 147 -165 C62 -165 12 -100 12 0Z'},
    strat:{bridge:166,frets:22,half:21,colors:['#ff6c4c','#ee4435','#da2c27','#c11620','#840e1b','#400c15'],
      body:'M14 0 C14 97 54 155 136 159 C197 163 237 107 297 108 C343 109 392 154 419 132 C435 116 403 115 381 103 C338 80 342 34 393 28 L410 27 L410 -27 C367 -45 384 -113 462 -112 C502 -112 491 -142 446 -150 C369 -162 333 -105 279 -108 C215 -111 215 -161 133 -161 C52 -161 14 -91 14 0Z'},
    hollow:{bridge:199,frets:20,half:22,colors:['#ffcf79','#efa34e','#c66524','#9c3616','#661813','#270d0b'],
      body:'M12 0 C12 125 96 201 186 201 C275 201 280 147 343 147 C395 147 437 188 476 137 C497 106 432 135 416 83 C403 41 439 27 479 27 L479 -27 C465 -117 423 -164 363 -152 C298 -138 297 -145 251 -179 C166 -239 12 -179 12 0Z'},
    nylon:{bridge:176,frets:19,half:26,hole:337,colors:['#ffdfa4','#efbc79','#e8b26e','#da9e5b','#d68c44','#a95928'],
      body:'M12 0 C12 -118 83 -182 163 -182 C245 -182 250 -116 302 -116 C349 -116 367 -143 408 -138 C467 -132 501 -73 501 0 C501 73 467 132 408 138 C367 143 349 116 302 116 C250 116 245 182 163 182 C83 182 12 118 12 0Z'},
    steel:{bridge:193,frets:20,half:22,hole:348,colors:['#ffe7a6','#f8ce82','#efbf74','#e5ae63','#d69445','#a35620'],
      body:'M12 0 C12 -147 82 -198 180 -198 C252 -198 280 -141 331 -141 C369 -141 392 -154 425 -149 C492 -139 481 -73 481 0 C481 73 492 139 425 149 C392 154 369 141 331 141 C280 141 252 198 180 198 C82 198 12 147 12 0Z'}
  };
  function target(g,name,lit,fn){
    g.setAttribute('role','button');g.setAttribute('tabindex',0);g.setAttribute('aria-label',name);
    g.setAttribute('aria-pressed',String(lit));g.style.cursor='pointer';
    g.addEventListener('click',fn);
    g.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();fn();}
    });
    return g;
  }
  api.guitar=function(m,T,s,GL,select,mini){
    const js=m==='jsHH',cfg=js?{...guitars.strat,colors:['#f4ffff','#8a9bb1','#e4f8ff','#657990','#263043','#121622']}:guitars[m], strat=js||m==='strat', nylon=m==='nylon', hollow=m==='hollow', elec=T.cat==='electric';
    const b=cfg.bridge, L=T.scale, nut=b+L, edge=strat?'#631018':'#fff1c9';
    const width=nut+(strat?198:184), controls=elec?(hollow?236:207):286;
    const {drawing:g,gradient,metal,silver,gold,rim,pearl,black,path,line,rect,dot,oval,group,label,clipped}=
      plate('rig-gtr','-12 -218 '+(width+24)+' '+(mini?436:controls+260),T.name);
    const body=cfg.body, lacquer=gradient('body',cfg.colors,'r'), board=gradient('rose',['#1c100f','#513028','#261517','#462721','#120b0d']);
    const shine=gradient('sheen',['#ffffff5c','#ffffff05','#ffffff00','#13010222','#fffde629']);
    const chrome=hollow?gold:metal, cap=hollow?rim:silver;
    const screw=(x,y,r=2)=>group('translate('+x+' '+y+')',dot(0,0,r,silver,'#373238',.8),line(-r*.6,-r*.3,r*.6,r*.3,'#56515e',.8));
    g.append(group('translate(0 6)',path(body,'#0a051ea1','#0b071876',5)),path(body,lacquer,'#210f12',6));
    const grain=[];
    for(let i=-205;i<206;i+=elec?7:3){
      const wave=Math.sin(i*.8)*3;
      grain.push(path('M0 '+i+' q145 '+wave+' 270 0 t250 0','none',i%2?'#fff7df16':'#5a200f12',1+Math.cos(i)*.55));
    }
    g.append(clipped('top',body,...grain,rect(0,-210,520,420,shine)),path(body,'none',edge,strat?1:4));
    if(!elec) {
      const h=cfg.hole;
      if(!nylon)g.append(path('M206 106 Q266 150 376 80 Q391 67 381 50 Q305 89 286 15 Q259 44 220 56 Q191 68 206 106Z',board,'#431d17',2));
      g.append(dot(h,0,nylon?61:58,'#382118'),dot(h,0,56,nylon?'#cb7833':pearl,'#ffdf94',2),
        svg('circle',{cx:h,cy:0,r:54,fill:'none',stroke:'#462318','stroke-width':5,'stroke-dasharray':nylon?'4 3':'1 1'}),
        dot(h,0,51,'#f3d598','#28150b',2),dot(h,0,nylon?43:48,black,'#371a0f',2),
        rect(b-23,-88,34,176,board,5,'#351911',2),rect(b-19,-36,27,72,'#211314',3),
        rect(b-2,-33,4,66,pearl,1));
      for(let i=0;i<6;i++)g.append(dot(b-13,i*11-27.5,nylon?2:4,nylon?'#ece4cd':pearl,'#140b0b'));
    } else {
      if(js){
        g.append(rect(b-28,-40,43,80,black,4),line(b-14,35,104,90,silver,5),line(104,90,76,91,black,7));
      }else if(strat) {
        g.append(path('M116 101 Q177 155 250 108 C299 82 373 127 381 116 Q321 91 357 33 L399 28 L399 -30 Q357 -50 384 -99 C411 -131 461 -112 459 -126 Q451 -147 378 -120 Q324 -96 275 -80 Q225 -57 151 -52 L151 49 Q140 68 116 80Z',pearl,'#ede7d7',3));
        [[138,95],[236,102],[334,106],[350,42],[377,-79],[427,-127],[313,-86],[223,-55],[162,-45]].forEach(p=>g.append(screw(...p)));
        g.append(group('translate(72 77) rotate(-50)',oval(0,0,39,15,silver,'#6a6164',2),oval(-1,0,23,9,'#5b5054'),dot(10,0,7,metal),dot(10,0,4,'#080811')));
        g.append(rect(b-29,-42,40,84,metal,3,'#484046'),line(b-18,37,90,95,silver,5),line(90,95,74,106,pearl,8));
        g.append(line(222,111,275,76,'#4d4341',4),dot(253,90,7,pearl,'#676368'));
      } else {
        if(hollow) {
          for(const sign of [-1,1])g.append(group('translate(221 '+sign*115+') scale(1 '+sign+')',
            path('M-64 -12 C-81 -14 -82 7 -65 7 Q-54 6 -35 2 L-38 7 L-7 -2 L-12 6 Q4 -2 34 -6 Q75 -12 73 -28 C72 -42 50 -39 53 -25 Q52 -15 33 -12 L4 -11 L9 -17 L-23 -9 L-16 -17 Q-36 -5 -55 -3 Q-58 -12 -64 -12Z','#180d0c','#f8d793',1.6)));
          g.append(path('M17 -19L136 -38V38L17 19Z','none',rim,6),rect(128,-40,15,80,gold,3));
        } else g.append(rect(b-55,-42,17,84,metal,6,'#514044'),screw(b-46,-36,5),screw(b-46,36,5));
        g.append(path(hollow?'M220 50L349 94Q394 104 396 52L367 34L244 34Z':'M228 40L297 86L370 58L370 24L355 24L355 41Z',hollow?board:pearl,'#efd6af',1.5));
        g.append(dot(366,-80,14,'#262028','#edce95',2),dot(366,-80,7,chrome),line(366,-80,376,-86,'#eee3c3',6));
        g.append(group('translate('+b+' 0) rotate(-3)',rect(-7,-43,14,86,chrome,3,'#433538'),screw(0,-37,5),screw(0,37,5)));
      }
      for(let i=0;i<6;i++)g.append(rect(b-6+(strat?0:(i-2.5)*.55),10.4*i-30.5,12,9,cap,1,'#504548',.8));
      const knobs=js?[[185,88],[237,73]]:strat?[[170,95],[214,81],[252,63]]:hollow?[[98,130],[146,163],[142,76],[184,146]]:[[87,101],[140,119],[115,60],[169,79]];
      knobs.forEach(([x,y])=>g.append(dot(x+2,y+3,14,'#210d1255'),dot(x,y,13,strat?pearl:rim,'#593921',1.2),dot(x,y,9,strat?'#f4eee1':'#843810','#fff1c9',1),line(x,y-6,x,y-11,strat?'#32231d':'#fff6cf',2)));
    }
    // The centre of fret 12 is half way from bridge to nut. The board tapers toward the head.
    const at=f=>b+L*2**(-f/12), end=at(cfg.frets)-6;
    const half=x=>cfg.half+(nut-x)/(nut-end)*(nylon?5:7);
    g.append(path('M'+end+' '+(-half(end))+'L'+nut+' '+(-cfg.half)+'V'+cfg.half+'L'+end+' '+half(end)+'Z',board,nylon?'#271315':edge,2));
    for(let f=1;f<=cfg.frets;f++){
      const x=at(f), center=(x+at(f-1))/2;
      g.append(line(x,-half(x),x,half(x),'#cab49e',1.7));
      if(nylon||![3,5,7,9,12,15,17,19,21].includes(f))continue;
      if(hollow||m==='lespaul'){
        const w=Math.min(12,(at(f-1)-x)*.6), h=half(center)*.56;
        g.append(group('translate('+center+' 0)',path('M'+(-w/2)+' '+(-h)+'L'+w/2+' '+(-h+3)+'V'+(h-3)+'L'+(-w/2)+' '+h+'Z',pearl)));
      } else (f===12?[-10,10]:[0]).forEach(y=>g.append(dot(center,y,3.4,pearl)));
    }
    const head=strat?'M0 -21Q13 -21 19 -33Q23 -41 34 -38L158 -2C192 7 191 49 163 50Q147 51 139 39Q127 23 109 29C74 41 56 48 38 43Q29 19 0 21Z':
      nylon?'M0 -26L142 -37L161 -28L156 -14L166 0L156 14L161 28L142 37L0 26Z':
      'M0 -22Q19 -22 31 -39Q94 -30 145 -42L160 -26Q148 -12 166 0Q148 12 160 26L145 42Q94 30 31 39Q19 22 0 22Z';
    const h=group('translate('+nut+' 0)',path(head,strat?gradient('maple',['#f4d392','#d8a058','#ffe7ae']):nylon?board:black,strat?'#92562e':edge,2));
    if(nylon)for(const side of [-1,1])h.append(rect(24,side*17-9,113,18,'#0e0817',9,'#bc8657',2));
    if(!nylon&&!strat)h.append(path('M116 0L131 -9L147 0L131 9Z',pearl));
    g.append(h,rect(nut-2,-cfg.half,5,cfg.half*2,pearl,1));
    // Draw from low E to high E. With six inline machines the bass string goes to the nearest post.
    const strings=svg('g',{'pointer-events':'none',class:'rg-strings'});
    for(let i=0;i<6;i++){
      const side=strat||i<3?-1:1,j=strat?i:Math.min(i,5-i);
      const x=strat?34+j*23.5:43+j*36,y=strat?-22+j*6.8:side*(nylon?20-j*3:24),outer=strat?y-16:side*36;
      h.append(rect(x-2,Math.min(outer,y)-7,4,Math.abs(y-outer)+14,metal,1),
        rect(x-8,outer+side*11-5,16,10,nylon?pearl:chrome,4,'#52453b'),
        dot(x,y,6,chrome,'#655449'),dot(x,y,3,'#68605d'));
      const ys=(i-2.5)*(elec?10.4:11),yn=(i-2.5)*(nylon?8.6:7.1);
      const tail=elec?strat?b-15:hollow?136:b-46:b-13;
      strings.append(path('M'+tail+' '+ys+'H'+b+'L'+nut+' '+yn+'L'+(nut+x)+' '+y,'none',i<3?'#ffdf9c':'#f5f4f0',.78+(5-i)*.23));
    }
    
    function chip(x,y,w,name,active){
      return group('translate('+x+' '+y+')',rect(-w/2,-19,w,38,active?'#10405b':'#181835',12,active?'#31ddfe':'#4d4771',1.5),
        label(0,6,name,17,active?'#6ff4ff':'#d5d2ec'));
    }
    if(elec){
      const hum=(GL.PICKUP_TYPES[s.pickupType]||GL.PICKUP_TYPES['Single coil']).width>0;
      const sel=GL.pickupSel(m,s.pickupSel);
      const list=[['Bridge',s.posBridge],...(strat&&!js?[['Middle',s.posMid]]:[]),['Neck',s.posNeck]];
      list.forEach(([name,pos],idx)=>{
        const x=b+pos*L, lit=sel.includes(name)||sel==='Both',w=hum?38:19, h=hum?72:69;
        const button=target(svg('g',{class:'rg-pu'+(lit?' lit':'')}),name,lit,()=>select('pickupSel',GL.pickupSel(m,name),'pickup selector'));
        const pu=group('translate('+x+' 0) rotate('+(strat&&!js&&idx===0?10:0)+')');
        if(hum)pu.append(rect(-w/2-4,-43,w+8,86,hollow?'#191419':pearl,4,'#422918'));
        pu.append(rect(-w/2,-h/2,w,h,hum?chrome:pearl,hum?4:9,'#60504b'),
          rect(-w/2-2,-h/2-2,w+4,h+4,'none',6));
        pu.lastChild.setAttribute('class','rg-pu-glow');
        for(let k=0;k<6;k++) {
          const py=(k-2.5)*(10.4-(x-b)/L*3.3);
          pu.append(screw(hum?(idx===0?-10:10):0,py,2.9));
        }
        pu.append(rect(-Math.max(16,w/2),-44,Math.max(32,w),88,'transparent'));
        button.append(pu,chip(264+(idx-(list.length-1)/2)*123,controls,111,name,lit));
        g.append(button);
      });
    }
    g.append(strings);
    if(!elec&&!mini) {
      const spots=[['Bridge',b],['Soundhole',cfg.hole],['12th fret',at(12)],['Stereo pair (room)',b+.2*L]];
      spots.forEach(([name,x],i)=>{
        const lit=s.micPos===name, pair=i===3, cx=[b,cfg.hole,at(12),at(12)+208][i];
        const button=target(svg('g',{class:'rg-mic'+(lit?' lit':'')}),name,lit,()=>select('micPos',name,'mic position'));
        const y=219+s.micDistance*24;
        if(lit)button.append(svg('line',{x1:cx,y1:y-15,x2:x,y2:26,class:'rg-mic-beam'}));
        (pair?[-12,12]:[0]).forEach(dx=>button.append(group('translate('+(cx+dx)+' '+y+') rotate('+(pair?dx:0)+')',
          rect(-4,0,8,16,metal,2),svg('rect',{x:-7,y:-15,width:14,height:20,rx:6,class:'rg-mic-head'}))));
        button.append(chip(cx,controls,pair?220:145,name,lit));g.append(button);
      });
    }
    return g;
  };

  api.keys=function(m,s){
    const grand=m==='grand',wur=m==='epiano'&&s.epModel.startsWith('Wur');
    const {drawing:g,gradient,metal,silver,pearl,black,path,line,rect,dot,group,label,clipped}=
      plate('rig-gtr',grand?'0 0 620 398':'0 0 620 330',grand?'Grand piano':m==='organ'?'Organ':m==='synth'?'Synthesizer':'Electric piano');
    const walnut=gradient('wood',['#cc945c','#773822','#9e542d','#512213','#894625']);
    const white=gradient('white',['#b6aaa0','#faf9ef','#f2ede3','#fffdf2','#dcd5ca']);
    // Place sharps between their actual adjacent naturals, including keyboards starting on A or E.
    function keys(transform,width,depth,first,count){
      const whiteKeys=[],deck=group(transform),dark=[1,3,6,8,10];
      for(let i=first;i<first+count;i++)if(!dark.includes(i%12))whiteKeys.push(i);
      const w=width/whiteKeys.length;
      deck.append(rect(-2,-2,width+4,depth+5,'#0a080a',2));
      whiteKeys.forEach((n,i)=>deck.append(rect(i*w,.2,w-.42,depth,white,.55,'#827970',.3)));
      whiteKeys.forEach((n,i)=>{
        if(whiteKeys[i+1]!==n+2)return;
        const x=(i+.7)*w;
        deck.append(rect(x,0,w*.6,depth*.63,'#08070b',.6),rect(x+.5,.4,w*.6-1,depth*.56,black,.5));
      });
      deck.append(line(0,0,width,0,'#8c2734',1.4));g.append(deck);
    }
    if(grand){
      const body='M65 18H455C525 18 563 56 563 118C563 167 522 190 456 198C366 209 337 253 304 307Q295 325 271 325H65Z';
      g.append(group('translate(0 5)',path(body,'#080811','#0008',7)),path(body,black,'#787379',2));
      const sound='M125 36H455C508 36 544 64 544 117C544 152 509 174 448 181C342 194 319 245 282 306H125Z';
      g.append(path(sound,'#b07735','#dfb661',5));
      const ribs=[];
      for(let x=122;x<580;x+=21)ribs.push(line(x,30,x-80,315,'#66381244',2));
      g.append(clipped('soundboard',sound,...ribs));
      const bridge='M494 54 C500 118 469 150 410 165 S310 212 263 289';
      g.append(path(bridge,'none','#56341d',10),path(bridge,'none','#ecbd75',3));
      const colors=['#ffa841','#49deed','#f3eee2'],strings=[];
      for(let i=87;i>=0;i--){
        const midi=21+i,bank=midi<=s.monoTop?0:midi<=s.biTop?1:2;
        const y=51+i*2.72,x=510-240*(i/87)**1.26,dy=i<24?33-i*.44:-8;
        strings.push(line(137,y,x,y+dy,colors[bank],[1.85,1.35,.95][bank]),dot(138,y,1.35,'#251915'));
      }
      g.append(clipped('strings',sound,...strings));
      for(const rib of ['M147 47L489 47','M154 49Q268 131 480 164','M152 138L375 190','M154 228L293 251','M149 44V298']){
        g.append(path(rib,'none','#6b3d1a',9),path(rib,'none','#edb55d',6),path(rib,'none','#fff0ad',1));
      }
      for(let y=54;y<298;y+=24)g.append(dot(149,y,2.6,metal));
      g.append(rect(109,33,15,278,black,2),rect(115,36,2,272,'#e2a449'));
      keys('translate(101 43) rotate(90)',258,31,21,88);
      ['1 string','2 strings','3 strings'].forEach((v,i)=>g.append(rect(112+i*145,358,20,5,colors[i],2),label(141+i*145,366,v,14,'#ede8fa','start')));
    } else if(m==='epiano'){
      const base=wur?'#cbbd98':black;
      if(wur)for(const side of [-1,1])g.append(group('translate('+(310+side*212)+' 189) rotate('+(-side*9)+')',rect(-4,0,8,125,metal,2),rect(-5,117,10,10,black,2)));
      else {
        g.append(rect(60,170,500,142,black,8,'#494a55',2),rect(75,182,470,119,'#282830',5));
        for(const x of [190,430])g.append(dot(x,241,52,'#17171e','#34343b',5),dot(x,241,38,'#202026'),dot(x,241,15,black));
        for(let x=80;x<545;x+=5)g.append(line(x,186,x,299,'#9897a224',1.5));
      }
      g.append(rect(32,39,556,151,base,17,'#837b72',2),rect(44,58,532,42,wur?'#473c2e':'#15151b',6),
        rect(50,102,520,5,silver),label(551,84,wur?'REED PIANO':'TINE PIANO 73',13,'#f0eee0','end'));
      ['VOLUME','BASS','TREBLE','VIBRATO'].forEach((v,i)=>{
        const x=91+i*76;
        g.append(dot(x,71,10,metal,'#080711'),dot(x,71,7,black),line(x,66,x,69,'#fff',1.6),label(x,94,v,10));
      });
      keys('translate(56 113)',508,65,wur?33:28,wur?64:73);
    } else if(m==='organ'){
      g.append(rect(68,145,484,157,walnut,5),rect(86,175,448,120,'#351c13',4),rect(102,212,416,72,'#211411',4));
      for(let i=0;i<15;i++){
        const x=125+i*25;
        g.append(rect(x,226,20,81,walnut,3,'#170b0c'));
        if(i<14&&[0,1,3,4,5].includes(i%7))g.append(rect(x+14,225,16,50,black,3));
      }
      g.append(rect(36,12,548,180,walnut,9,'#472719',2),rect(55,20,510,62,black,6));
      const col=['#bf793a','#bf793a',pearl,pearl,black,pearl,black,black,pearl];
      for(let i=0;i<9;i++){
        const x=216+i*22, y=34+4*s['db'+(i+1)];
        g.append(rect(x,25,11,49,'#05040a',2),rect(x+3,25,5,y-25,metal),rect(x-2,y-6,15,13,col[i],2,'#837263'));
      }
      for(let i=0;i<6;i++)for(const x of [75,432])g.append(rect(x+i*16,44,14,22,i===2?black:pearl,2,'#111'));
      keys('translate(79 87)',462,43,36,61);keys('translate(79 138)',462,43,36,61);
    } else {
      g.append(rect(20,45,580,237,black,10,'#656875',2),rect(20,45,19,237,walnut,6),rect(581,45,19,237,walnut,6));
      ['OSC 1','OSC 2','FILTER','ENV','LFO'].forEach((v,i)=>{
        const x=47+i*105;
        g.append(rect(x,56,101,80,'#171820',4,'#575665'),label(x+50,74,v,11,'#eee6dc'));
        for(let j=0;j<3;j++){
          const cx=x+19+31*j;
          g.append(dot(cx,100,12,metal),dot(cx,100,10,black),line(cx,100,cx-5+i*2,92,'#fff',2),dot(cx,123,2.6,j===i%3?'#36f1cd':'#5a5667'));
        }
      });
      g.append(rect(48,144,522,3,'#56e5ce',1));
      keys('translate(55 156)',510,111,36,49);
    }
    return g;
  };

  api.wind=function(m,s,accent){
    const sax=m==='tenorsax',muted=!sax&&['Harmon mute','Straight mute'].includes(s.mute);
    const {drawing:g,gradient,gold,rim,silver,metal,black,pearl,path,line,rect,dot,oval,group,label}=
      plate('wg-art','0 0 620 350',sax?'Tenor saxophone':'Trumpet');
    const bell=gradient('bell',['#311304','#441905','#9c4d11','#de8524','#ffec97'],'r');
    const lacquer=gradient('lacquer',['#b2792d','#ffdf86','#fff3ad','#e5992e','#7a390c','#ffce66']);
    g.append(label(20,29,sax?'TENOR SAXOPHONE · B♭':'TRUMPET · B♭',15,'#e9e5fe','start'),
      label(20,49,s.engine==='Real samples'?'REAL RECORDINGS · '+(s.mono.startsWith('Mono')?'MONO LEGATO':'POLY')+(s.players>1?' · '+s.players+' PLAYERS':''):'SYNTH MODEL',11,'#bab5d9','start'),
      oval(310,318,225,10,'#0004'));
    const tube=(d,w)=>{
      g.append(path(d,'none','#613006',w+2),path(d,'none','#d18a2a',w),path(d,'none','#fff2a4',w*.38));
    };
    if(sax){
      // Curved tenor neck, tapered body, return bow and flared bell.
      tube('M108 102C167 128 153 52 203 89L223 108',13);
      g.append(path('M124 104Q162 109 165 82Q174 63 197 77','none','#ffdd83',2),
        group('translate(115 105) rotate(11)',path('M0 -9L-43 -8L-66 0L-66 6L0 9Z',black,'#8a806d',1.5),rect(-29,-10,17,20,gold,2),rect(-61,6,49,2,'#ebc37a')));
      const body=group('translate(207 94) rotate(40)');
      body.append(path('M0 -10L264 -26L270 26L0 10Z',lacquer,'#754418',1.5),rect(1,-13,17,26,gold,2),rect(246,-29,9,58,gold,2));
      g.append(path('M385 210C413 232 434 257 447 237C459 216 432 164 391 136L512 88C492 151 539 221 502 275C465 326 401 303 355 250Z',gold,'#713507',2),
        path('M375 246Q458 318 485 257Q504 207 468 133','none','#fff9ad91',6),
        group('translate(451 111) rotate(-22)',oval(0,0,66,19,bell,'#ffe38c',5),oval(0,0,67,20,'none','#bd7c29',1.5)));
      for(let j=0;j<2;j++){
        const y=j?19:-20;
        body.append(line(25,y,240,y,'#e7b154',3),line(25,y-1,240,y-1,'#fff2c0',1));
        for(let x=28;x<245;x+=43)body.append(rect(x,y-4,4,8,gold,1));
      }
      [38,59,81,106,128,157,181,204,230].forEach((x,i)=>{
        const y=i%2?-5:4;
        body.append(line(x-5,19,x,y,'#82450c',5),line(x-5,19,x,y,'#ffe799',2),
          dot(x,y,8+i*.5,gold,'#6e4217',1),dot(x,y,6+i*.36,rim,'#fff1b5',1));
        if([0,1,2,5,6,7].includes(i))body.append(dot(x,y,4.7,pearl,'#744419'));
      });
      g.append(body);
      for(const [x,y] of [[468,220],[455,179]])g.append(dot(x,y,17,rim,'#723c0d',2),dot(x,y,11,gold,'#ffe6a4'),dot(x,y,3,metal));
      g.append(path('M435 183L455 152L485 174L497 242L467 253L444 233Z','none','#f4cd73',4),line(390,231,442,205,'#f6cb6e',7));
    }else{
      // Continuous leadpipe, main tuning slide and bell return behind the three pistons.
      tube('M94 177H418C479 177 475 261 425 261H304',12);
      tube('M244 221H174C104 221 111 134 171 134H380',14);
      tube('M240 195H203C170 195 170 161 203 161H240',9);
      tube('M302 213H386C408 213 408 238 386 238H305',10);
      g.append(rect(82,169,47,16,silver,3),path('M29 163L43 163Q49 174 83 172V182Q49 180 43 191H29Z',silver,'#807974',1.2),
        rect(27,161,8,32,metal,3),rect(394,168,16,18,gold,2),rect(383,253,23,16,gold,2),
        rect(367,182,5,28,gold,2),rect(183,140,5,20,gold,2),dot(342,198,12,'none','#ffda82',4),
        path('M343 127C451 126 493 115 536 71V197C493 153 451 142 343 141Z',lacquer,'#ad681d',1.5),
        oval(536,134,14,63,bell,'#ffdf76',3),rect(336,125,11,18,gold,2));
      for(const x of [237,271,305]){
        g.append(rect(x-11,118,22,156,gold,4,'#7a4210',1.8),rect(x-5,91,10,27,metal,2),rect(x-14,86,28,8,silver,3),
          rect(x-11,84,22,4,pearl,2),rect(x-13,111,26,12,gold,3),rect(x-12,269,24,9,metal,3),rect(x-12,152,24,7,silver,1));
      }
      if(muted){
        g.append(path(s.mute==='Harmon mute'?'M526 110Q575 78 581 115V153Q575 190 526 158Z':'M526 125L585 102V166L526 143Z',silver,'#a5a2ac',1.6));
        if(s.mute==='Harmon mute')g.append(rect(578,128,14,12,metal,2));
        g.append(label(551,223,s.mute==='Harmon mute'?'HARMON':'STRAIGHT',11));
      }
    }
    const n=Math.max(1,Math.min(5,2+Math.round((s.tilt+1)*1.5)));
    for(let i=0;i<n;i++){
      const x=(sax?531:muted?596:557)+i*(muted?4:10),y=sax?64:134,r=13+i*(muted?2:6);
      g.append(path('M'+x+' '+(y-r)+'q'+(muted?8:19)+' '+r+' 0 '+2*r,'none',accent,2));
      g.lastChild.setAttribute('opacity',.85-i*.13);
    }
    return g;
  };

})(window.SDAW);
