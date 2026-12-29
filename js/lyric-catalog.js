/* Local, read-only catalog. Keep Spanish drafts out of the English vocal engine. */
(function(D){
 'use strict';
 const data=D.lyricTopics, all=[...D.LYRIC_LIBRARY,...D.spanishLyrics];
 const clean=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const get=(list,id)=>list.find(x=>x.id===id);
 const rows=all.map(song=>{
   const info=data.assignments[song.id],cat=get(data.categories,info.category);
   const tags=[cat,get(cat.subtopics,info.subtopic),get(data.emotions,info.emotion),get(data.recipients,info.recipient),...info.related.map(id=>get(data.categories,id))];
   const search=clean([song.title,song.id,song.theme,song.genre,...tags.flatMap(t=>[t.es,t.en]),...(song.montuno?.calls||[]),...Object.values(song.sections).flat()].join(' '));
   return {song,info,tags,search};
 }).sort((a,b)=>a.song.title.localeCompare(b.song.title,'es'));
 function filter({lang,topic,sub,emotion,recipient,q}={}){
   const key=clean(q);
   return rows.filter(({info,song,search})=>
    (!lang||lang===song.language)&&(!topic||topic===info.category||info.related.includes(topic))&&
    (!sub||(topic===info.category&&sub===info.subtopic))&&(!emotion||emotion===info.emotion)&&
    (!recipient||recipient===info.recipient)&&(!key||search.includes(key)));
 }
 const catalog=D.lyricCatalog={filter,open};
 catalog.button=pick=>D.el('button',{type:'button',class:'btn small',onclick:()=>open(pick)},'♫ Browse lyrics · EN / ES');
 function open(pick){
   document.querySelector('#lyricCatalog:not([open])')?.remove();
   const dlg=document.createElement('dialog');dlg.id='lyricCatalog';dlg.setAttribute('aria-label','Lyrics · Letras');
   dlg.innerHTML=`<style>
    #lyricCatalog{color:#f4f5ff;background:#15162e;border:1px solid #60569a;border-radius:17px;width:min(1020px,92vw);padding:20px;max-height:90vh;box-sizing:border-box;font:15px/1.5 system-ui;overflow:auto}
    #lyricCatalog::backdrop{background:#05061acc}
    #lyricCatalog header,#lyricCatalog footer,#lyricCatalog nav{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    #lyricCatalog strong{font-size:20px;margin-right:auto}
    #lyricCatalog :is(select,input,button){background:#242548;color:#fff;border:1px solid #50537d;border-radius:8px;padding:8px;min-width:0;max-width:100%;font:inherit}
    #lyricCatalog nav>*{flex:1 1 160px} #lyricCatalog button{cursor:pointer}
    #lyricCatalog button:hover,#lyricCatalog button[aria-selected=true]{background:#493989;border-color:#aa91ff}
    #lyricCatalog button:disabled{opacity:.5;cursor:default}
    #lyricCatalog section{display:grid;grid-template-columns:minmax(225px,38%) 1fr;gap:15px;margin:10px 0}
    #lyricCatalog article,#lyricCatalog aside{height:min(46vh,490px);overflow:auto;box-sizing:border-box}
    #lyricCatalog aside button{display:block;width:100%;text-align:left;margin:0 0 5px}
    #lyricCatalog article{background:#101125;border-radius:12px;padding:12px 20px}
    #lyricCatalog small{color:#7de9dc} #lyricCatalog pre{white-space:pre-wrap;font:inherit;line-height:1.65}
    #lyricCatalog [data-use]{background:#6845cd} #lyricCatalog output{color:#ffdd9d;flex:1 1 300px}
    @media(max-width:680px){#lyricCatalog section{display:block} #lyricCatalog aside{height:17vh} #lyricCatalog article{height:36vh}}
   </style><header><strong>♫ Lyrics · Letras</strong><select aria-label="Interface"><option value="en">English</option><option value="es">Español</option></select><button aria-label="Close">✕</button></header>
   <nav><input type="search"><select></select><select></select><select></select><select></select><select></select></nav>
   <small role="status"></small><section><aside></aside><article></article></section>
   <footer><button></button><button></button><button></button><button data-use></button><output></output></footer>`;
   const $=s=>dlg.querySelector(s),ui=$('header select'),list=$('aside'),view=$('article'),note=$('output');
   const [q,lang,topic,sub,emotion,recipient]=$('nav').children,[reset,random,copy,use]=$('footer').children;
   let current,found=[],locale='en',text='';
   const tr=(en,es)=>locale==='es'?es:en;
   function options(el,title,items){
    const old=el.value;el.replaceChildren(new Option(title,''));
    el.setAttribute('aria-label',title);el.dataset.order='keep';
    for(const item of items)el.add(new Option(item[locale],item.id));
    el.value=items.some(x=>x.id===old)?old:'';
   }
   function subs(){options(sub,tr('All subtopics','Subtemas'),get(data.categories,topic.value)?.subtopics||[]);sub.disabled=!topic.value}
   function translate(){
    locale=ui.value;dlg.lang=locale;
    q.placeholder=tr('Title, words or ID','Título, texto o ID');q.setAttribute('aria-label',q.placeholder);
    options(lang,tr('All languages','Todos los idiomas'),[{id:'en',en:'English',es:'Inglés'},{id:'es-419',en:'Latin American Spanish',es:'Español latino'}]);
    options(topic,tr('All themes','Todos los temas'),data.categories);subs();
    options(emotion,tr('Emotions','Emociones'),data.emotions);options(recipient,tr('Recipients','Destinatarios'),data.recipients);
    reset.textContent=tr('Clear filters','Limpiar filtros');random.textContent=tr('Shuffle','Al azar');copy.textContent=tr('Copy','Copiar');use.textContent=tr('Use lyrics','Usar letra');use.hidden=!pick;
    render();
   }
   function choose(i,scroll){
    const row=found[i];current=row?.song.id;view.replaceChildren();text='';note.textContent='';
    for(const b of list.children)b.setAttribute('aria-selected',String(b.dataset.id===current));
    random.disabled=copy.disabled=!row;use.disabled=!row;
    if(!row){view.textContent=tr('No matches. Try clearing a filter.','Sin resultados. Prueba quitar un filtro.');return}
    if(scroll)list.children[i].scrollIntoView({block:'nearest'});
    const {song,tags}=row;
    const add=(name,str)=>{const el=document.createElement(name);el.textContent=str;view.append(el)};
    add('strong',song.title);add('div',song.id+' · '+(song.genre||song.theme));
    add('small',tags.map(x=>x[locale]).join(' · '));
    const es=song.language!=='en',names=es?{verse:'Verso 1',verse2:'Verso 2',chorus:'Coro',bridge:'Puente'}:{verse:'Verse 1',verse2:'Verse 2',chorus:'Chorus',bridge:'Bridge'};
    text=Object.keys(song.sections).map(k=>'['+(names[k]||k)+']\n'+song.sections[k].join('\n')).join('\n\n');
    if(song.montuno){
      const m=song.montuno;
      const exchange=(lines,hook)=>lines.flatMap((line,i)=>[hook(i),line]).join('\n');
      text+='\n\n[Montuno]\n'+exchange(m.calls,()=>m.hook)+'\n\n[Relevos]\n'+exchange(m.answers,i=>m.short[i%2]);
    }
    add('pre',text);view.scrollTop=0;
    if(es)note.textContent=tr('Using these words selects Latin American Spanish.','Al usar esta letra se elige la pronunciación en español latino.');
   }
   function render(){
    found=filter({q:q.value,lang:lang.value,topic:topic.value,sub:sub.value,emotion:emotion.value,recipient:recipient.value});
    $('small').textContent=found.length+' / '+all.length+' '+tr('lyrics','letras');
    list.replaceChildren(...found.map(({song},i)=>{const b=document.createElement('button');b.dataset.id=song.id;b.textContent=(song.language==='en'?'EN':'ES')+' · '+song.title;b.onclick=()=>choose(i,false);return b}));
    choose(Math.max(0,found.findIndex(r=>r.song.id===current)),true);
   }
   q.oninput=render;for(const s of [lang,sub,emotion,recipient])s.onchange=render;
   topic.onchange=()=>{sub.value='';subs();render()};ui.onchange=translate;
   reset.onclick=()=>{for(const f of $('nav').children)f.value='';subs();render()};
   random.onclick=()=>{let i=Math.floor(Math.random()*found.length);if(found.length>1&&found[i].song.id===current)i=(i+1)%found.length;choose(i,true)};
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(text);copy.textContent=tr('Copied','Copiado');setTimeout(()=>copy.textContent=tr('Copy','Copiar'),1300)}catch{const range=document.createRange();range.selectNodeContents($('pre'));getSelection().removeAllRanges();getSelection().addRange(range);note.textContent=tr('Press Ctrl+C','Pulsa Ctrl+C')}};
   use.onclick=()=>{if(!use.disabled&&pick){dlg.close();dlg.remove();pick(current)}};
   $('header button').onclick=()=>dlg.close();dlg.onclose=()=>dlg.remove();
   dlg.addEventListener('keydown',e=>e.stopPropagation());
   document.body.append(dlg);dlg.showModal();translate();q.focus();
 }
})(window.SDAW);