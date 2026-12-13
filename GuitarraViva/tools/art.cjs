// Rasterize our own ScoreDAW vector guitar plates without labels or dynamic strings.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const p=await browser.newPage({viewport:{width:2200,height:1100},deviceScaleFactor:1});
  await p.setContent('<style>*{margin:0} svg{display:block}.rg-pu-glow{stroke:none;fill:none}</style>');
  await p.evaluate(()=>{window.SDAW={svg:(tag,attrs,children)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(children)e.append(...[children].flat());return e;}}});
  await p.addScriptTag({path:path.join(__dirname,'rig-art.js')});
  for(const [i,m] of ['nylon','steel','strat','lespaul','hollow'].entries()){
   const info=await p.evaluate(([i,m])=>{
    const svg=SDAW.rigArt.guitar(m,{scale:[650,645,648,628,628][i],cat:i<2?'acoustic':'electric',name:m},
    {pickupType:'x',posBridge:[0,0,.068,.072,.08][i],posMid:.155,posNeck:[0,0,.247,.25,.235][i]},
    {PICKUP_TYPES:{x:{width:i>=3?1:0}},pickupSel:()=>''},()=>{},true);
    svg.querySelectorAll('.rg-pu').forEach(g=>g.lastChild.remove());
    svg.querySelectorAll('g[pointer-events="none"] path').forEach(path=>{
      const a=path.getAttribute('d').split('L');path.setAttribute('d','M'+a.slice(1).join('L'));
    });
    const b=svg.viewBox.baseVal;svg.setAttribute('width',b.width*2);svg.setAttribute('height',b.height*2);
    document.body.replaceChildren(svg);return [b.width,b.height];
   },[i,m]);
   console.log(m,info);
   await p.locator('svg').screenshot({path:path.join(__dirname,'../assets/'+i+'.png'),omitBackground:true});
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
