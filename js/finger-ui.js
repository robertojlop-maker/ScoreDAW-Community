/* Fingerstyle Guitar · native welcome and Full Song controls. */
(function(D){
'use strict';
const F=D.fingerstyle, SG=D.songgen,{el}=D;
const names={
 root:'Bajo abierto',line:'Bajo cantabile',pulse:'Pulso articulado',walk:'Walking bass',
 skip:'Alternancia de bajo y acorde',travis:'Pulgar Travis',stride:'Bajo stride',stomp:'Bordón insistente',
 shuffle:'Shuffle',boogie:'Boogie',slow:'Pulso compuesto',pedal:'Nota pedal',drone:'Bordones',
 waltz:'Bajo de vals',jig:'Dos pulsos compuestos',bossa:'Bajo de bossa',samba:'Bajo de samba',
 bolero:'Bajo de bolero',bachata:'Bajo de bachata',milonga:'Milonga',cadence:'Ciclo de 12 tiempos',
 rumba:'Rumba',tumbao:'Tumbao',cha:'Cha cha chá',pompe:'La pompe',polka:'Bajo de polca'
};
const art={
 cascade:'arpegios en cascada',cantabile:'melodía cantabile',tremolo:'trémolo',sigh:'ligados expresivos',
 sequence:'secuencias',dance:'acentos de danza',chime:'resonancias',court:'fraseo de danza',counter:'contrapunto',
 shell:'acordes con notas guía',blue:'inflexiones de blues',pompe:'contratiempos cortos',bebop:'aproximaciones cromáticas',
 fourth:'intervalos de cuarta',riff:'riffs',bossa:'síncopas',samba:'anticipaciones',slide:'deslizamientos',roll:'patrones de dedos',
 swing:'swing',cut:'ligados breves',rag:'síncopas de ragtime',stop:'cortes',boogie:'impulso de corcheas',gospel:'respuestas armónicas',
 drone:'cuerdas resonantes',montuno:'montuno',thirds:'dobles cuerdas',son:'anticipaciones de son',octave:'octavas',
 hemiola:'hemiolas',pick:'punteos',brush:'rasgueos',compas:'rasgueos de compás',picado:'picado'
};
F.titles={style:'Fingerstyle Guitar',form:'Forma y emoción',chords:'Armonía',band:'Guitarra',lead:'Interpretación'};
F.hints={style:'Una guitarra solista con melodía, voces interiores y bajo independiente.',form:'La curva muestra la tensión prevista. La marca dorada indica el clímax.',
 chords:'El bajo y las voces interiores siguen los cambios de acorde.',band:'Puedes editar el sonido después en Guitar Rig.',
 lead:'Ajusta la dificultad y la densidad de las voces.'};
const auto=['auto','Variar con la idea'];
const modes={major:'Mayor',minor:'Menor',fri:'Frigio',dor:'Dórico',mix:'Mixolidio'};
const title=(p,o)=>p.tunes&&o.source==='new'?p.group+' · Original':p.name;
const pair=x=>Array.isArray(x)?x:[x,x];
const option=(v,label,current)=>el('option',{value:v,selected:String(v)===String(current)},label);
F.profileOptions=(genre,current,any=false)=>{
 const data=D.STYLES[genre]?.types;
 return data?[...(any?[option('auto','Cualquier subgénero',current)]:[]),
  ...Object.keys(data).map(id=>option(id,data[id].n,current))]:[];
};
F.summary=function(k,o){
 const p=F.byId[o.songType];
 return {style:title(p,o),form:o.meter+' · '+o.tempo+' BPM · '+o.structure,
  chords:D.FLAT_NAMES[o.key]+' '+modes[o.scale||o.mode],band:D.artistTones?.list.find(x=>x.id===o.preset)?.name||SG.RIG_ITEMS[o.model],
  lead:Math.round(100*o.complexity)+'% · '+names[p.thumb]}[k];
};
F.controls=function(S,o,row,slider,reset,restore){
 const p=F.byId[o.songType],plan=F.plan(o);
 const fields=(key,list,change,cur=o[key])=>el('select',{'aria-label':'Fingerstyle '+key,'data-order':'keep',class:'fp-select',
  onchange:e=>{const v=e.target.value;if(change)change(v);else o[key]=v;reset(o)}},
  list.map(x=>option(...pair(x),cur)));
 const add=(dest,label,key,list,change,cur)=>S[dest].appendChild(row(label,fields(key,list,change,cur)));
 const sub=(dest,text)=>S[dest].appendChild(el('div',{class:'ag-sub'},text));
 const note=(dest,text)=>S[dest].appendChild(el('div',{class:'sg-desc fp-text'},text));
 const seedInput=el('input',{type:'number',min:1,max:4294967295,value:o.seed,'aria-label':'Fingerstyle idea',style:{width:'104px'},
  onchange:e=>reset({...o,seed:(+e.target.value>>>0)||1})});
 S.idea.appendChild(row('Idea',el('div',{class:'sg-inline'},[seedInput,
  el('button',{class:'btn small',onclick:()=>reset(F.fresh(o.genre,o.songType,o))},'Otra idea'),
  ...restore.map(([label,opts])=>el('button',{class:'btn small',onclick:()=>reset(D.deepCopy(opts))},label))
 ])));
 sub('style','Subgénero');
 S.style.appendChild(el('select',{class:'sg-ref','data-order':'keep','aria-label':'Fingerstyle subgenre',
   onchange:e=>reset(F.fresh(o.genre,e.target.value))},F.profileOptions(o.genre,p.id)));
 if(p.tunes){
   add('style','Melodía','source',[['sheet','Tema incluido con variaciones propias'],['new','Nueva composición original']]);
   if(o.source==='sheet'){
    if(p.tunes.length>1)add('style','Tema','tune',[auto,...p.tunes.map(id=>[id,D.fingerLibrary.sheets[id].title])],null,o.tune||'auto');
    const sheet=D.fingerLibrary.sheets[plan.sheetId];
    note('style',sheet.title+(sheet.credit?' · '+sheet.credit:'')+' · '+sheet.bars.length+' compases de tema.');
   }
 }
 note('style',names[p.thumb]+' · '+art[p.art]+' · '+o.meter+' · '+o.tempo+' BPM');
 const form=()=>{
  const seconds=Math.round(plan.bars*plan.B*15/o.tempo);
  const info=el('div',{class:'fp-info'},[
   el('strong',{},plan.bars+' compases · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')),
   el('span',{},'Clímax · compás '+(plan.climax+1))]);
  const chart=el('div',{class:'fp-map'},plan.sections.map(sec=>el('div',{style:{flex:String(sec.length),'--section':D.autogen.CONFIG.sectionColors[sec.type]||'#888'},
   title:sec.name+' · '+(sec.start+1)+'–'+(sec.start+sec.length)},[el('b',{},sec.kind),el('small',{},sec.length)])));
  const wave=el('div',{class:'fp-arc','aria-label':'Intensidad prevista'},plan.rows.map(r=>
   el('i',{class:r.b===plan.climax?'fp-high':'',style:{height:Math.round(100*F.energy(plan,r).energy)+'%'},title:'Compás '+(r.b+1)})));
  return el('div',{class:'fp-plot'},[info,wave,chart,el('div',{class:'fp-caption'},plan.sections.map(s=>s.name).join(' → '))]);
 };
 S.style.appendChild(form());
 add('form','Duración','structure',[['Miniature','Miniatura'],['Concert','Concierto'],['Suite','Suite extendida']]);
 add('form','Expresión','emotion',[auto,['lyric','Íntima'],['yearning','Nostálgica'],['bright','Luminosa'],['fire','Apasionada']]);
 add('form','Introducción','intro',[auto,['echo','Anticipo del tema'],['bass','Entrada del bajo'],['cascade','Arpegios'],['rubato','Frase libre'],['none','Entrada directa']]);
 add('form','Desarrollo','movement',[auto,['answer','Pregunta y respuesta'],['invert','Inversión del motivo'],['sequence','Secuencia ascendente'],['mirror','Movimiento retrógrado']]);
 add('form','Compás','meter',p.meters);
 S.form.appendChild(row('Tempo',el('input',{type:'number',min:40,max:240,value:o.tempo,'aria-label':'Fingerstyle tempo',
   onchange:e=>{o.tempo=Math.max(40,Math.min(240,Math.round(+e.target.value)||o.tempo));reset(o)}})));
 S.form.appendChild(form());
 add('chords','Tónica','key',D.FLAT_NAMES.map((x,i)=>[i,x]),v=>o.key=+v);
 const fixed=p.tunes&&o.source==='sheet';
 if(!fixed)add('chords','Modo','scale',Object.entries(modes),v=>{o.scale=['major','minor'].includes(v)?'':v;o.mode=['minor','dor','fri'].includes(v)?'minor':'major'},o.scale||o.mode);
 add('chords','Color','route',[auto,['plain','Directo'],['color','Extensiones y dominantes secundarios']]);
 add('chords','Puente','contrast',[auto,['stay','Mantener la tonalidad'],['change','Pasar al relativo']].filter(x=>!o.scale||x[0]==='stay'),null,o.scale?'stay':o.contrast);
 add('chords','Cierre','ending',[auto,['home','Resolución a la tónica'],['amen','Plagal'],['suspend','Suspensión y reposo']]);
 sub('chords','Armonía prevista');
 for(const sec of plan.sections)note('chords',sec.name+'  ·  '+plan.rows.slice(sec.start,sec.start+sec.length).map(x=>x.grid.join('  ')).join('  |  '));
 add('band','Guitar Rig','model',Object.entries(SG.RIG_ITEMS).map(([v,n])=>[v,n]),v=>{o.model=v;o.preset=''});
 const presets=(D.artistTones?.list||[]).filter(x=>x.model===o.model);
 if(presets.length)add('band','Preset','preset',[['',o.model==='hollow'?'Jazz · Fingerstyle':'Sonido del instrumento'],...presets.map(x=>[x.id,x.name])],null,o.preset||'');
 note('band','Una pista editable · Afinación estándar E A D G B E. '+(p.group.startsWith('Slack')?'El arreglo adapta los bordones de slack key a esta afinación.':'El pulgar y la melodía comparten el mismo instrumento.'));
 sub('lead',art[p.art]);
 S.lead.append(row('Virtuosismo',slider('complexity',v=>Math.round(v*100)+'%')),row('Densidad',slider('density',v=>Math.round(v*100)+'%')));
 add('lead','Posición','cap',[[9,'Priorizar trastes bajos'],[12,'Hasta el cuerpo'],[14,'Registro amplio'],[17,'Registro solista']],v=>o.cap=+v);
 add('lead','Extensión','reach',[[2,'Compacta'],[3,'Normal'],[4,'Amplia']],v=>o.reach=+v);
 note('lead','La posición y extensión son preferencias. El planificador de la mano puede cambiar la digitación para conservar la melodía y el bajo.');
};
})(SDAW);
