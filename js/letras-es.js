/* ScoreDAW Windows. Estrofas y vueltas para canto en español.
 * Las nuevas líneas se incorporan solo a la biblioteca y a proyectos nuevos.
 * El texto escrito o guardado por el usuario no se completa desde aquí. */
(function(D){
 'use strict';
 const originales=new Map(D.spanishLyrics.map(s=>[s.id,s]));
 const anexos={
 "bol-es-003": [
  [
   "Tu risa hizo en la espuma",
   "un camino a contraluz"
  ],
  [
   "Ahora duermo de tu lado",
   "por si la piedra despierta"
  ],
  [
   "Ni bebiéndome la lluvia",
   "se me quita aquel abrazo"
  ],
  [
   "A veces oigo en el vaso",
   "un caracol de cristal"
  ],
  [
   "Si el beso sabe a sal todavía",
   "el mar no se ha ido de mí"
  ]
 ],
 "bol-es-006": [
  [
   "Le hice un hueco a mi costumbre",
   "y dormí de medio lado"
  ],
  [
   "La abracé por un instante",
   "qué delgada era la espera"
  ],
  [
   "Cómo se abriga una ausencia",
   "sin apagar lo vivido"
  ],
  [
   "Sopla la noche por dentro",
   "con las ventanas cerradas"
  ],
  [
   "El alba me encuentra despierto",
   "cuidando tu lado vacío"
  ]
 ],
 "bol-es-013": [
  [
   "Al apagarse la esquina",
   "tu mano me iba a buscar"
  ],
  [
   "Dejé de temerle al día",
   "desde que anochece en ti"
  ],
  [
   "Que el secreto de tu cara",
   "se me quede entre los dedos"
  ],
  [
   "En plena luz de diciembre",
   "me diste un poco de abril"
  ],
  [
   "Deja encendido el farol",
   "ya sé cerrar los ojos"
  ]
 ],
 "bol-es-024": [
  [
   "Lo primero que se fue",
   "fue tu firma y luego el beso"
  ],
  [
   "Hasta la coma torcida",
   "que le pusiste al final"
  ],
  [
   "Quién le da fuego a tu nombre",
   "cuando me quema la boca"
  ],
  [
   "Después de tanto silencio",
   "mi voz la volvió a escribir"
  ],
  [
   "No quedó nada en mis manos",
   "y aquí te quedaste tú"
  ]
 ],
 "es-027": [
  [
   "Y borrabas con la manga",
   "Lo que me sobraba de ayer"
  ],
  [
   "Te acomodé las dos mangas",
   "Como lo hiciste una vez"
  ],
  [
   "Hoy tus pasos son la raya",
   "Con que me vuelvo a medir"
  ]
 ],
 "es-028": [
  [
   "Tan pequeña era la calle",
   "Que en mi dedo la seguí"
  ],
  [
   "Un ratito ante la puerta",
   "Fui yo quien tuvo que abrir"
  ],
  [
   "No hace falta que me llames",
   "Dejo el porche para ti"
  ]
 ],
 "es-029": [
  [
   "Tardó tanto aquel semáforo",
   "Que volví a los veintitrés"
  ],
  [
   "Y en la forma de escucharlo",
   "Vi por qué te amaba yo"
  ],
  [
   "Hoy crucé la calle entera",
   "Sin mirar atrás después"
  ]
 ],
 "es-030": [
  [
   "Entre alicates y clavos",
   "Suena el golpe del canal"
  ],
  [
   "Me descubre la sonrisa",
   "Y lo vuelve a hacer por mí"
  ],
  [
   "Digo el nombre de mi pueblo",
   "Y me salpica la sal"
  ]
 ],
 "es-031": [
  [
   "Entre el hierro y la acera",
   "Cupo un bosque de verdad"
  ],
  [
   "La que entró por la rendija",
   "Hoy nos enseña a podar"
  ],
  [
   "Trae la silla de tu casa",
   "Que otra planta va a brotar"
  ]
 ],
 "es-032": [
  [
   "Cada cual cantó tu parte",
   "Para hacerte un sitio más"
  ],
  [
   "Se nos olvidó la copla",
   "Tú la supiste traer"
  ],
  [
   "Corre un poco más la mesa",
   "Que volvemos a brindar"
  ]
 ],
 "es-033": [
  [
   "Decía cuidar las puntas",
   "Y ponerla al terminar"
  ],
  [
   "Subí sin mirar al suelo",
   "Con su voz de pasamanos"
  ],
  [
   "Queda una punta doblada",
   "Donde posabas el dedo"
  ]
 ],
 "es-034": [
  [
   "Por primera vez en meses",
   "Algo dependía de mí"
  ],
  [
   "Fui a buscar la misma caja",
   "Que una vez dejaste aquí"
  ],
  [
   "Guardo un jueves en el pecho",
   "Por si te hace falta a ti"
  ]
 ],
 "es-037": [
  [
   "Me quedaron dos minutos",
   "Los guardé para después"
  ],
  [
   "No gasté los dos minutos",
   "Los dejé sobre tu piel"
  ],
  [
   "Deja que la hora se pase",
   "Que hoy no la voy a cobrar"
  ]
 ],
 "es-038": [
  [
   "A la flauta le quedaba",
   "Una nota de equipaje"
  ],
  [
   "El chofer abrió la puerta",
   "Y esperó la última voz"
  ],
  [
   "Si les faltan las monedas",
   "Les sobra para invitar"
  ]
 ],
 "es-039": [
  [
   "La leí de arriba abajo",
   "No encontré lo que buscaba"
  ],
  [
   "Y en la curva de la costa",
   "Soltó un dedo cada día"
  ],
  [
   "Aún manejo con sus manos",
   "Cuando el cielo va a llover"
  ]
 ],
 "rom-es-001": [
  [
   "cerré los ojos despacio",
   "por darte tiempo a volver"
  ],
  [
   "y descubrí que lloraba",
   "cuando quise darte un beso"
  ],
  [],
  [
   "De ti me queda en la piel",
   "lo que le falta a mis brazos"
  ],
  [
   "No cambies nunca de aroma",
   "si vuelves alguna vez"
  ]
 ],
 "rom-es-002": [
  [
   "y al verme temblar tan cerca",
   "te sonreíste por mí"
  ],
  [
   "cada vez que te sonrojas",
   "te vuelvo a descubrir"
  ],
  [],
  [
   "De todas tus maravillas",
   "me enamoró la más breve"
  ],
  [
   "Ese lunar que se esconde",
   "cuando vuelves a reír"
  ]
 ],
 "rom-es-003": [
  [
   "quizá sabía la pobre",
   "con quién la iba a comparar"
  ],
  [
   "que hasta la rosa lejana",
   "se tuvo que estremecer"
  ],
  [],
  [
   "Hoy hay un poco de abril",
   "donde me rozó tu boca"
  ],
  [
   "Hoy floreció aquella rosa",
   "donde te volví a besar"
  ]
 ],
 "rom-es-004": [
  [
   "con un suspiro tan hondo",
   "que llega dentro de mí"
  ],
  [
   "me siento el hombre más rico",
   "con tu mano entre mis manos"
  ],
  [],
  [
   "Si el tiempo inclina tu frente",
   "la besaré donde estés"
  ],
  [
   "Me queda toda la vida",
   "para volverte a elegir"
  ]
 ],
 "rom-es-005": [
  [
   "le di tu nombre a las olas",
   "y al viento mi corazón"
  ],
  [
   "qué cerca estamos entonces",
   "si alzamos juntos la vista"
  ],
  [],
  [
   "Quién fuera un hilo de luz",
   "para rozar tus mejillas"
  ],
  [
   "De costa a costa mi amor",
   "te beso por las orillas"
  ]
 ],
 "rom-es-006": [
  [
   "y al despuntar la mañana",
   "seguías diciendo adiós"
  ],
  [
   "y mira si soy tan triste",
   "que sólo me dice adiós"
  ],
  [],
  [
   "Hay besos que nunca acaban",
   "aunque se aparten los labios"
  ],
  [
   "El tuyo sigue en mi boca",
   "despidiéndose despacio"
  ]
 ],
 "rom-es-007": [
  [
   "si supieras que en silencio",
   "te digo cosas más lindas"
  ],
  [
   "que tuve que enamorarte",
   "hablándote al corazón"
  ],
  [],
  [
   "Tú me leíste en los labios",
   "lo que mi voz escondía"
  ],
  [
   "Y al terminar de leerme",
   "me diste la poesía"
  ]
 ],
 "rom-es-008": [
  [
   "sólo cambió la manera",
   "de pronunciarme el nombre"
  ],
  [
   "y al ver que lo adivinabas",
   "me despedí sin mirarte"
  ],
  [],
  [
   "Perdona si al alejarme",
   "volví la cara una vez"
  ],
  [
   "Quería llevarme tus ojos",
   "por si no vuelvo a verte"
  ]
 ],
 "rom-es-009": [
  [
   "qué fácil se vuelve el cielo",
   "si estás aquí recostada"
  ],
  [
   "ahora hasta mi silencio",
   "se acompasa con el tuyo"
  ],
  [],
  [
   "Si alguna noche te asustas",
   "duérmete sobre mi voz"
  ],
  [
   "Yo velaré por tu sueño",
   "respirando por los dos"
  ]
 ],
 "rom-es-010": [
  [
   "por eso tardó aquel día",
   "la claridad en llegar"
  ],
  [
   "ahora hasta con los ojos",
   "cerrados te siento aquí"
  ],
  [],
  [
   "Ya sé de dónde ha sacado",
   "tanta dulzura el jardín"
  ],
  [
   "El jazmín pasó la noche",
   "aprendiendo de ti"
  ]
 ],
 "rom-es-011": [
  [
   "y ya te asoma en el pelo",
   "la plata de aquella noche"
  ],
  [
   "y al fin bailamos los dos",
   "sobre su cara de plata"
  ],
  [],
  [
   "Me preguntaste riendo",
   "si había viaje de vuelta"
  ],
  [
   "Si aún me tomas la mano",
   "es que seguimos allá"
  ]
 ],
 "rom-es-012": [
  [
   "dónde guardar tanto fuego",
   "si con mis besos bastaba"
  ],
  [
   "y me reclamas bajito",
   "lo que te debo otra vez"
  ],
  [],
  [
   "A veces llueve y me dices",
   "que hoy te lo debo dos veces"
  ],
  [
   "Y yo bendigo la lluvia",
   "que me deja darte el sol"
  ]
 ],
 "rom-es-013": [
  [
   "cuando por fin te atreviste",
   "a decirme yo te amo"
  ],
  [
   "hasta dejar en tu cuello",
   "sólo la luz de mis besos"
  ],
  [],
  [
   "Y si me pide la noche",
   "que le devuelva su brillo"
  ],
  [
   "Le bastará con mirarte",
   "cuando te ríes conmigo"
  ]
 ],
 "rom-es-014": [
  [
   "me falta el bien que me haces",
   "cuando no creo en mí"
  ],
  [
   "me enamoré de tus ojos",
   "me quedé por tu alma"
  ],
  [],
  [
   "Si hay un nombre más hermoso",
   "ven y dímelo al oído"
  ],
  [
   "Mientras lo encuentro mi cielo",
   "te llamaré mi todo"
  ]
 ],
 "rom-es-015": [
  [
   "qué larga ha sido la vida",
   "de aquel instante perdido"
  ],
  [
   "y al despertar me dolía",
   "la dicha de haber soñado"
  ],
  [],
  [
   "Si alguna vez me recuerdas",
   "no me recuerdes tan frío"
  ],
  [
   "Me ardía toda la sangre",
   "cuando te dejé partir"
  ]
 ],
 "rom-es-016": [
  [
   "con ese son de tu risa",
   "te buscaré donde estés"
  ],
  [
   "como la noche de abril",
   "en que nos conocimos"
  ],
  [],
  [
   "Y a la pregunta de siempre",
   "responderé como ayer"
  ],
  [
   "Sí mi amor para siempre",
   "y para después también"
  ]
 ],
 "rom-es-017": [
  [
   "y yo me pierdo a propósito",
   "por no llegar a la orilla"
  ],
  [
   "yo creo que le enseñaste",
   "el arte de enamorar"
  ],
  [],
  [
   "Ahora comprendo a la noche",
   "su empeño en durar un poco"
  ],
  [
   "También se queda prendida",
   "en tu cabello de seda"
  ]
 ],
 "rom-es-018": [
  [
   "tan sólo quiero pedirte",
   "un último favor"
  ],
  [
   "que aún me queda un poema",
   "por aprenderme en la arena"
  ],
  [],
  [
   "A mí me puedes mentir",
   "si dices que no me extrañas"
  ],
  [
   "Pero a ese mar de los dos",
   "se le conoce la pena"
  ]
 ],
 "rom-es-019": [
  [
   "y en vez de hacerte aquel gusto",
   "puse mis labios en ella"
  ],
  [
   "pero jamás como ahora",
   "en que envejeces conmigo"
  ],
  [],
  [
   "Por cada estrella que nazca",
   "te prometo un beso más"
  ],
  [
   "Se me hará corta la vida",
   "y eso me gusta mi amor"
  ]
 ],
 "rom-es-020": [
  [
   "pero el mar desde esa tarde",
   "suena distinto al volver"
  ],
  [
   "y te inclinabas despacio",
   "para besarlo también"
  ],
  [],
  [
   "Si alguna vez llega a ti",
   "un poco de sal con pena"
  ],
  [
   "Yo soy el que está llorando",
   "de este lado de la arena"
  ]
 ],
 "rom-es-021": [
  [
   "como si en sus pocas letras",
   "cupiera todo tu amor"
  ],
  [
   "y me regalas el lujo",
   "de ser pequeño otra vez"
  ],
  [],
  [
   "Déjame hacer por tu pena",
   "lo que tú hiciste por mí"
  ],
  [
   "Si un día te falta el canto",
   "te cantaré hasta dormir"
  ]
 ],
 "rom-es-022": [
  [
   "para aprender de memoria",
   "tu modo de respirar"
  ],
  [
   "y esa costumbre tan triste",
   "de darte las buenas noches"
  ],
  [],
  [
   "Tengo en el alma un ayer",
   "que no se deja morir"
  ],
  [
   "Y el sueño que más me duele",
   "me robó tu última mirada"
  ]
 ],
 "rom-es-023": [
  [
   "pon las tuyas en las mías",
   "y cierra los ojos amor"
  ],
  [
   "aunque se olvide mi voz",
   "mis manos te cantarán"
  ],
  [],
  [
   "Hay una vida escondida",
   "en las líneas de tu palma"
  ],
  [
   "Quiero vivirla contigo",
   "hasta la última caricia"
  ]
 ],
 "rom-es-024": [
  [
   "volví a ser aquel muchacho",
   "que te enseñaba a bailar"
  ],
  [
   "y si me dejas quedarme",
   "que hable por mí lo que haga"
  ],
  [],
  [
   "Te prometí tantas veces",
   "la luna que no te di"
  ],
  [
   "Hoy sólo traigo mi mano",
   "si quieres bailar conmigo"
  ]
 ],
 "rom-es-025": [
  [
   "y hasta la sombra del cuarto",
   "parece seguirte los pasos"
  ],
  [
   "la niña que hay en tus ojos",
   "todavía me enamora"
  ],
  [],
  [
   "Prometo ser tu reflejo",
   "si alguna vez se te olvida"
  ],
  [
   "Lo bella que eres por dentro",
   "cuando me miras mi vida"
  ]
 ]
};
 const letras=D.spanishLyrics=D.spanishLyrics.map(s=>{
   const e=anexos[s.id];if(!e)return s;
   const parts={...s.sections};
   for(const [k,i] of ['verse','verse2','chorus','bridge','outro'].entries()){
     if(e[k])parts[i]=[...(parts[i]||[]),...e[k]];
   }
   return {...s,sections:parts,...(s.verse1?{verse1:parts.verse,verse2:parts.verse2,chorus:parts.chorus,bridge:parts.bridge,outro:parts.outro,order:['verse1','chorus','verse2','bridge','chorus','outro']}:{})};
 });
 const form=o=>['original','reprise','story'].includes(o?.esForm)?o.esForm:'auto';
 const short=o=>['original','reprise'].includes(form(o));
 const C=D.cantoEs={};
 C.entry=(s,o)=>!D.bolero?.enabled(o)||short(o)?originales.get(s.id)||s:s;
 C.choose=(doc,song,track,section,kind,available,verse)=>{
   const o=song.gen?.opts;
   if(doc.language!=='es-419'||track.styleTrack!=='vox'||!D.bolero?.enabled(o)||o.lyricsId==='sheet'||form(o)==='original'||!available.length)return;
   if(!['verse','part','chorus','bridge','pre','interlude'].includes(kind)||section.length<4)return;
   const entry=letras.find(x=>x.id===doc.libraryId);
   if(!entry||JSON.stringify(doc.sections)!==JSON.stringify(C.entry(entry,o).sections))return;
   const span=section.length*D.barTicks(song), hz=song.tempo/15;
   const flag=kind==='verse'||kind==='part', hook=kind==='chorus',s=doc.sections;
   let base=flag&&verse>2?(verse%2?s.verse:s.verse2)||available:available;
   const seed=((song.gen.seed||0)*17+section.start*37)>>>0;
   // Keep a complete couplet, even when the next section is a short interlude.
   const part=(arr,at)=>arr.slice(at,at+2), head=part(base,0), tail=base.slice(-2);
   const next=(index)=>{
     if(!index)return head;
     if(2*index<base.length)return part(base,2*index);
     if(hook){
       // Entre dos estribillos cortos, retomar la última imagen del verso anterior.
       if(base.length===2&&index%2===1)return (index===1?s.verse2||s.verse:s.verse).slice(-2);
       if(form(o)==='story'&&index===2&&s.bridge&&!song.sections.some(sc=>/bridge/i.test(sc.name)))return part(s.bridge,0);
       return index%2===0||base.length>4?head:tail;
     }
     if(flag&&form(o)!=='reprise'&&index===3&&s.chorus)return part(s.chorus,0);
     return (seed+index)%2?tail:head;
   };
   const lines=[], weights=[],low=[];
   let size=0;
   const span6=span*6;
   for(let pair=0;pair<Math.ceil(section.length/2);pair++){
     let add=next(pair);
     if(pair&&add[0]===lines.at(-2)&&base.length>2)add=add[0]===head[0]?tail:head;
     if(!add.length||pair&&add[0]===lines.at(-2))break;
     // Measure the vocal line with the actual stress and tempo of this song.
     let dur=0;const ws=[],limits=[];
     for(let j=0;j<add.length;j++){
       const units=D.latin.units(add[j]);
       const times=D.bolero.rhythm(units,80,kind,lines.length+j,song);
       if(!times)return;
       const body=times.at(-1)-times[0];
       ws.push(body+hz*(j?.44:.29));
       limits.push(Math.ceil((units.length*.195+.26)*hz*6));
       dur+=body;
     }
     const needed=low.concat(limits).reduce((a,b)=>a+b,0);
     if(pair&&(needed>span6||size+dur>span*.99&&size>span*.62))break;
     if(needed>span6)return;
     lines.push(...add);low.push(...limits);weights.push(...ws);size+=dur;
     if(size>=span*(.76+(seed%5)*.019)||base.length<=lines.length&&form(o)==='story'&&(!hook||size>span*.64||lines.length>=6))break;
   }
   if(!lines.length)return;
   // Durations add exactly to the original bar boundaries. Allocate by syllable
   // weight, with a little more breathing space at the end of each couplet.
   const total=weights.reduce((x,y)=>x+y,0),free=span6-low.reduce((x,y)=>x+y,0);
   let cur=0,acc=0,floor=0;
   const windows=weights.map((w,i)=>{
     acc+=w;floor+=low[i];
     const end=i===weights.length-1?span6:floor+Math.round(free*acc/total);
     const unit={start:cur/6,span:(end-cur)/6};cur=end;
     return unit;
   });
   return {lines,windows};
 };
})(window.SDAW);
