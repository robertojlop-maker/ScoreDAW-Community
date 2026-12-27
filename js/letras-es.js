/* ScoreDAW Windows. Estrofas y vueltas para canto en español.
 * Las nuevas líneas se incorporan solo a la biblioteca y a proyectos nuevos.
 * El texto escrito o guardado por el usuario no se completa desde aquí. */
(function(D){
 'use strict';
 const originales=new Map(D.spanishLyrics.map(s=>[s.id,s]));
 const anexos={
 "bol-es-001": [
  [
   "Se va enfriando la sopa",
   "y yo ensayando un perdón"
  ],
  [
   "Tú desdoblaste la servilleta",
   "y allí escribiste el tuyo y el mío"
  ],
  [
   "Si nos tiemblan las palabras",
   "que hable el pan que parto en dos"
  ],
  [
   "El mozo aparta los cubiertos",
   "y nos regala un minuto"
  ],
  [
   "Señor, no retire esa silla",
   "por fin llegó mi amor"
  ]
 ],
 "bol-es-002": [
  [
   "Quise pagar al bajarme",
   "me cobraste una sonrisa"
  ],
  [
   "Ayer hallé entre las rosas",
   "la moneda de aquel día"
  ],
  [
   "Que no nos pidan boleto",
   "para volver a ser dos"
  ],
  [
   "Hay un jardín en la parada",
   "donde besarte es llegar"
  ],
  [
   "Hoy me toca a mí invitarte",
   "otra vuelta, corazón"
  ]
 ],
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
 "bol-es-004": [
  [
   "Se le ha borrado la pintura",
   "de darle vueltas en la mano"
  ],
  [
   "La luz se apagó de golpe",
   "yo seguí allí parado"
  ],
  [
   "Qué hago con tanto regreso",
   "guardado bajo este azul"
  ],
  [
   "La cerradura era pequeña",
   "cómo cabíamos los dos"
  ],
  [
   "La dejo al fondo del bolsillo",
   "por si regresas tú"
  ]
 ],
 "bol-es-005": [
  [
   "Al exprimir la primera",
   "sale el sol sobre el mantel"
  ],
  [
   "Tú dibujaste en la harina",
   "una cuna y un velero"
  ],
  [
   "Que el lunes espere afuera",
   "con los zapatos en la mano"
  ],
  [
   "La casa huele a café",
   "y a todo lo que vendrá"
  ],
  [
   "Un domingo, nada más",
   "y al otro vuelvo a empezar"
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
 "bol-es-007": [
  [
   "Le ato al pie una pregunta",
   "y se me escapa a volar"
  ],
  [
   "No le puse remitente",
   "conoces bien mi manera"
  ],
  [
   "Puse un balcón y una plaza",
   "y me faltaste al final"
  ],
  [
   "El sello tapa una esquina",
   "donde escribí que te extraño"
  ],
  [
   "Cuando regreses a San Juan",
   "te cuento lo que no cupo"
  ]
 ],
 "bol-es-008": [
  [
   "Preguntaste si me acordaba",
   "de aquel paso para atrás"
  ],
  [
   "Me faltó aire en la vuelta",
   "me sobró para besarte"
  ],
  [
   "Que cada punto en tu falda",
   "sea una noche en mis brazos"
  ],
  [
   "La aguja salta en el disco",
   "y repetimos la vuelta"
  ],
  [
   "Si vuelve a saltar la aguja",
   "déjala vivir con nosotros"
  ]
 ],
 "bol-es-009": [
  [
   "En cada carta caía",
   "una hoja en el renglón"
  ],
  [
   "Ni una pregunta en tus ojos",
   "solo sitio para dos"
  ],
  [
   "Que tengo los pies cansados",
   "de rodear la misma ausencia"
  ],
  [
   "Qué poco tarda un abrazo",
   "en desandar tantos años"
  ],
  [
   "Ya no enciendas la estrella",
   "estoy debajo del árbol"
  ]
 ],
 "bol-es-010": [
  [
   "Mi miedo bajó la escalera",
   "sin encender la bombilla"
  ],
  [
   "Arriba crujió una tabla",
   "y nos mordimos la risa"
  ],
  [
   "No vaya a ser que la casa",
   "despierte de la emoción"
  ],
  [
   "La niña se ríe en sueños",
   "quizá también nos oyó"
  ],
  [
   "Dímelo al oído otra vez",
   "que ya se durmió el reloj"
  ]
 ],
 "bol-es-011": [
  [
   "Borras mi nombre en la espuma",
   "vuelves a escribirlo después"
  ],
  [
   "Me preguntaste en voz baja",
   "si cabía yo en tu viaje"
  ],
  [
   "Dos tazas sobre la mesa",
   "y un solo miedo a perder"
  ],
  [
   "Corriendo junto a la ventana",
   "mi sombra se fue contigo"
  ],
  [
   "El tren partió con dos besos",
   "y un café a medio beber"
  ]
 ],
 "bol-es-012": [
  [
   "Guardabas todos los hilos",
   "en una lata de anís"
  ],
  [
   "Y aquella flor más pequeña",
   "ya la señala mi hija"
  ],
  [
   "Del lado que da en el pecho",
   "donde no alcance la lluvia"
  ],
  [
   "Tanta puntada escondida",
   "por sostener una casa"
  ],
  [
   "En el revés de la tela",
   "también florece tu amor"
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
 "bol-es-014": [
  [
   "Le di la espalda a la playa",
   "y el cielo se puso igual"
  ],
  [
   "Bebí de un trago el agua",
   "y te sentí aquí dentro"
  ],
  [
   "Qué lejos vine a buscarte",
   "creyendo que estaba solo"
  ],
  [
   "Llamé a recepción de noche",
   "para pedir otra almohada"
  ],
  [
   "Mañana vuelvo a mi casa",
   "la vista es la misma allí"
  ]
 ],
 "bol-es-015": [
  [
   "En una esquina del sobre",
   "ella le contestó te adoro"
  ],
  [
   "Empieza igual que la suya",
   "me tiembla el mismo renglón"
  ],
  [
   "Que un día encuentren mis hijos",
   "otro lazo en un cajón"
  ],
  [
   "Yo le creía tan serio",
   "y aquí suplica otro beso"
  ],
  [
   "Te dejo la carta abierta",
   "para que escribas también"
  ]
 ],
 "bol-es-016": [
  [
   "Me fui quedando en la deuda",
   "por volverla a pagar"
  ],
  [
   "Compré dos libras de besos",
   "y ninguna supo a ti"
  ],
  [
   "Ni la fruta más madura",
   "aprendió tanto del sol"
  ],
  [
   "El vendedor me pregunta",
   "si quiero lo de los dos"
  ],
  [
   "Partí la naranja a solas",
   "la mitad se quedó intacta"
  ]
 ],
 "bol-es-017": [
  [
   "La luna cruzó conmigo",
   "temblando de orilla a orilla"
  ],
  [
   "Dejé en el piso de tablas",
   "dos huellas junto a tus pies"
  ],
  [
   "Tu voz sabía mi nombre",
   "antes de verme llegar"
  ],
  [
   "Secándose en una silla",
   "mi camisa amaneció"
  ],
  [
   "Hoy cruza el puente la gente",
   "yo sigo nadando hacia ti"
  ]
 ],
 "bol-es-018": [
  [
   "Debíamos dos inviernos",
   "y tú le pusiste agua"
  ],
  [
   "Ya no se lee la cifra",
   "pero se entiende el amor"
  ],
  [
   "Si el sol se queda en tu pelo",
   "para qué pagar la luz"
  ],
  [
   "No tiene aroma y me trae",
   "la casa que compartimos"
  ],
  [
   "De tantas flores que compré",
   "solo esa sabe mi nombre"
  ]
 ],
 "bol-es-019": [
  [
   "Yo vi la luna en mi calle",
   "y abrí de todos modos"
  ],
  [
   "La calle seguía seca",
   "yo ya iba por la mitad"
  ],
  [
   "A mí me basta el silencio",
   "si lo respiras conmigo"
  ],
  [
   "Se oyó la llave en tu puerta",
   "antes de oír el adiós"
  ],
  [
   "Son las tres en punto, amor",
   "y está lloviendo en tu sala"
  ]
 ],
 "bol-es-020": [
  [
   "Las fui juntando en la mano",
   "para que no te cortaras"
  ],
  [
   "Si alguna vez te decides",
   "me encontrarás aprendiendo"
  ],
  [
   "Si la prefieres cerrada",
   "yo sabré volver mañana"
  ],
  [
   "Que nada de lo que diga",
   "te obligue a decir que sí"
  ],
  [
   "Me quedo al lado de afuera",
   "hasta que quieras abrir"
  ]
 ],
 "bol-es-021": [
  [
   "Le pedí otra al muchacho",
   "tú no quisiste cambiarla"
  ],
  [
   "Uno me tapa la cara",
   "el otro tiene tu risa"
  ],
  [
   "Qué suerte tuvo el verano",
   "de sorprendernos de veras"
  ],
  [
   "Alguien se mueve en la foto",
   "soy yo volviendo a ese banco"
  ],
  [
   "Dale la vuelta al retrato",
   "tu letra dice por siempre"
  ]
 ],
 "bol-es-022": [
  [
   "Con cada charco en la acera",
   "te inventabas otro paso"
  ],
  [
   "Dices que un par de zapatos",
   "nunca te llevó tan lejos"
  ],
  [
   "Yo aprenderé de la calle",
   "a sostener tu alegría"
  ],
  [
   "Llegamos tarde a la casa",
   "temprano para el amor"
  ],
  [
   "Descalza vino la aurora",
   "siguiéndonos el compás"
  ]
 ],
 "bol-es-023": [
  [
   "Para que nadie se fuera",
   "cerraba tarde la puerta"
  ],
  [
   "Me agaché a secar el suelo",
   "para esconder la alegría"
  ],
  [
   "Aunque me nombres tan bajo",
   "que no me oigan en la barra"
  ],
  [
   "Pasaron años y anoche",
   "lo coreó la ciudad"
  ],
  [
   "Hazme un lugar en la pausa",
   "donde respiras tú"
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
 "bol-es-025": [
  [
   "Dormía oyendo dos pulsos",
   "y no sabía cuál amar"
  ],
  [
   "Antes de abrirte la puerta",
   "supe que habías llegado"
  ],
  [
   "Ni el péndulo más preciso",
   "sabe lo que dura un beso"
  ],
  [
   "El reloj perdió los días",
   "yo no perdí la esperanza"
  ],
  [
   "Que se nos haga de noche",
   "dándole cuerda al amor"
  ]
 ],
 "es-026": [
  [
   "Una gota en tu muñeca",
   "Me decía lo que callas"
  ],
  [
   "Aprendimos a ir más cerca",
   "Al doblar cada esquina"
  ],
  [
   "Ven, que bajo el mismo techo",
   "También hay noches de agua"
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
 "es-035": [
  [
   "Hasta el cobre de las llaves",
   "Tuvo ganas de alumbrar"
  ],
  [
   "Por detrás del sobre puse",
   "Lo que sigue junto a ti"
  ],
  [
   "Queda un hueco junto al nombre",
   "Por si quieres dibujar"
  ]
 ],
 "es-036": [
  [
   "De pequeño yo miraba",
   "Si se movía el portal"
  ],
  [
   "Nos encontró la mañana",
   "Con dos tazas de café"
  ],
  [
   "Por la silla sin un dueño",
   "Que nos hizo conversar"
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
 "es-040": [
  [
   "Le inventé dos apellidos",
   "Y una vida frente al tren"
  ],
  [
   "Hasta el gesto de sorpresa",
   "Lo aprendió de mí también"
  ],
  [
   "A veces para que amanezca",
   "Hay que bajar a la calle"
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
