/* Fingerstyle Guitar · vocabulary for a single instrument.
   Each entry is a right-hand study. The digits describe eighth-note attack
   positions, NOT pitches. In triple metres the cell has six slots, in 2/4 four.
   Columns: style, harmony, thumb, upper voice, inner voice, idiom, default sound.
   A slash separates an answering gesture from its call. */
(function(D){
'use strict';
const F=D.fingerstyle={}, SG=D.songgen, {profiles,sheets}=D.fingerLibrary;
const byId=F.byId=Object.fromEntries(profiles.map(p=>[p.id,p]));
const studies=`
clasica_arpegiada tonal root 0346/0257 1257/136 cascade nylon
clasica_melodica song line 0235/014 14/235 cantabile nylon
tremolo tonal pulse 0246 0246 tremolo nylon
romantico_beethoven song line 035/0124 124/35 sigh nylon
barroco_vivaldi circle pulse 0124567/01234567 36/15 sequence nylon
medieval_estampie modal drone 012345/02345 03/14 dance nylon
medieval_cantiga modal drone 0245/013 14/25 chime nylon
barroco_preludio circle line 0256/0347 1347/1256 cascade nylon
barroco_minueto tonal waltz 024/01345 24/25 court nylon
barroco_bourree circle walk 023467/012456 15/37 counter nylon
jazz_walking jazz walk 0357/1246 25/036 shell hollow
jazz_chord_melody jazz line 02356/1347 035/147 shell hollow
jazz_balada jazz root 036/0235 257/136 cantabile hollow
jazz_blues jazzblues walk 01357/02346 24/157 blue hollow
jazz_manouche gypsy pompe 0124567/013567 26/26 pompe steel
jazz_bebop jazz walk 01234567/123456 26/15 bebop hollow
jazz_modal modal pedal 03467/0125 25/046 fourth hollow
jazz_vals jazz waltz 01345/0245 24/15 shell hollow
jazz_swing_riff jazz skip 01346/12467 26/25 riff hollow
bossa_nova rio bossa 0356/12457 035/136 bossa nylon
bossa_cancion rio bossa 036/0135 136/025 cantabile nylon
samba_bossa rio samba 013567/12467 0357/1356 samba nylon
blues_delta blues stomp 0357/01246 26/35 slide steel
blues_piedmont blues travis 01357/02356 25/147 roll steel
country_travis folk travis 0357/12467 1357/0357 roll steel
country_balada song waltz 024/0135 135/24 sigh steel
western_swing jazz skip 01256/13467 26/15 swing steel
celta_jig modal jig 012345/01345 03/24 cut steel
celta_reel modal drone 01234567/0124567 04/26 cut steel
celta_aire modal pedal 035/0245 124/15 chime steel
celta_hornpipe modal skip 0124567/023567 25/36 dance steel
ragtime_salon rag stride 013467/12356 26/26 rag steel
rag_comico rag stride 01356/12457 26/15 stop steel
blues_hokum blues skip 01257/13467 26/35 stop steel
rag_vodevil rag stride 02357/012467 26/25 slide steel
rag_cartoon chromatic stride 013567/012457 26/16 stop nylon
blues_lento blues slow 023578/134679 35/16 blue steel
blues_slide blues stomp 0356/01257 26/37 slide steel
blues_texas blues shuffle 01257/023567 26/25 riff steel
boogie_woogie blues boogie 0357/12467 26/37 boogie steel
blues_menor blues line 0356/12357 26/15 sigh hollow
blues_gospel gospel slow 013568/03579 03/25 gospel steel
blues_delta_mississippi blues stomp 03467/01256 26/36 drone steel
navidad_swing jazz skip 01356/12467 26/15 swing hollow
navidad_cajita tonal waltz 0245/0124 135/24 chime nylon
navidad_aguinaldo latin jig 012345/02345 024/135 dance nylon
navidad_balada song line 0356/0125 1257/136 cantabile nylon
navidad_bossa rio bossa 0357/1246 035/136 bossa nylon
navidad_swing_villancicos jazz walk 01356/12457 26/15 shell hollow
navidad_salsa clave tumbao 0357/1246 035/136 montuno nylon
navidad_ragtime rag stride 013467/12356 26/26 rag steel
navidad_balada_villancicos song root 035/0236 1257/136 sigh nylon
navidad_vals_villancicos tonal waltz 024/0135 24/25 court nylon
bolero_trio bolero bolero 03567/12356 2357/136 thirds nylon
bolero_romantico bolero line 036/01256 1257/136 sigh nylon
bolero_son clave tumbao 0357/12356 035/136 son nylon
slack_taro island travis 02357/1346 1357/0257 chime steel
slack_lento island pedal 034/0125 125/34 slide steel
slack_hula island skip 01356/1247 2356/1367 dance steel
cine_balada screen line 035/0236 1257/136 cantabile nylon
cine_vals screen waltz 02345/014 24/135 cascade nylon
cine_cuna song pedal 035/024 124/135 chime nylon
cine_epica screen pulse 02467/01256 036/157 octave steel
cine_misterio chromatic pedal 0357/1246 1256/347 fourth nylon
vals_venezolano latin waltz 01345/0235 24/13 hemiola nylon
vals_criollo bolero waltz 0245/0134 24/25 thirds nylon
vals_salon tonal waltz 024/01345 24/24 court nylon
vals_musette gypsy waltz 01245/02345 24/25 cut steel
pasillo bolero waltz 0135/02345 24/35 sigh nylon
vals_ranchero folk waltz 0245/0134 24/25 thirds nylon
polka_ranchera folk polka 0123/023 13/13 dance steel
huapango latin jig 012345/02345 024/135 hemiola nylon
bolero_ranchero bolero bolero 0346/01257 235/136 thirds nylon
corrido folk polka 023/0123 13/13 pick steel
son_jarocho latin jig 01345/012345 024/135 brush nylon
rock_balada pop line 0356/0247 1257/136 cascade steel
rock_riff rock stomp 01346/02457 26/37 riff steel
rock_sureno rock travis 02357/01346 26/15 slide steel
rock_50s blues boogie 01256/13467 26/37 boogie steel
rock_alternativo rock pedal 0357/1246 125/367 fourth steel
bachata_romantica pop bachata 03567/12357 1357/1356 thirds nylon
bachata_amargue bolero bachata 01356/02357 1357/1235 sigh nylon
bachata_derecho latin bachata 013567/12467 1357/1357 pick nylon
folk_fingerpicking folk travis 0357/1246 1357/0257 cascade steel
folk_fogata folk root 0245/013 24/135 brush steel
bluegrass_banjo folk travis 013467/02357 1257/1346 roll steel
clawhammer modal skip 02346/01256 2367/1357 brush steel
folk_apalache modal drone 035/0124 124/135 drone steel
milonga_campera latin milonga 03567/12356 135/136 counter nylon
zamba latin jig 02345/0135 024/135 hemiola nylon
chacarera latin jig 01245/02345 024/1345 dance nylon
milonga_ciudadana chromatic milonga 01356/12467 036/135 stop nylon
soleares andalus cadence 024/0135 24/025 compas nylon
alegrias iberia cadence 01245/02345 024/135 compas nylon
fandango andalus waltz 02345/0145 24/135 picado nylon
tangos andalus stomp 01356/12467 26/136 brush nylon
rumba_flamenca latin rumba 03567/12457 1356/2357 brush nylon
bulerias andalus cadence 01345/01245 024/135 compas nylon
sevillanas iberia waltz 02345/014 24/135 brush nylon
guajiras iberia cadence 01245/0235 024/135 compas nylon
farruca latin pulse 023567/01246 26/135 picado nylon
salsa_dura clave tumbao 0357/12467 0357/136 montuno nylon
salsa_romantica rio tumbao 0356/12457 035/136 thirds nylon
son_montuno clave tumbao 0357/12356 035/1367 son nylon
cha_cha_cha clave cha 02467/12356 2356/1367 dance nylon
mambo jazz tumbao 01357/12467 0357/136 octave hollow
`.trim().split('\n');
function study(p,fields){
 const [harmony,thumb,top,inner,art,tone]=fields;
 Object.assign(p,{harmony,thumb,top:top.split('/'),inner:inner.split('/'),art,tone});
}
for(const row of studies){
 const [id,...fields]=row.split(/\s+/);
 study(byId[id],fields);
}
// A lead sheet supplies the treble, never the guitar arrangement. Each edition has
// its own right-hand part, tonal plan and concert variations.
const editions={
 noche_paz:'song jig 0235/013 124/35 cantabile',
 jingle:'folk skip 02467/01356 26/135 dance',
 deck:'tonal pulse 012456/013567 26/157 court',
 we_wish:'tonal waltz 0245/0134 24/135 court',
 joy:'circle line 012456/02357 1257/136 sequence',
 hark:'gospel line 0356/01246 025/136 gospel',
 o_come:'tonal pulse 0246/01357 26/35 shell',
 angels:'circle walk 0124567/02357 26/15 counter',
 first_noel:'song waltz 024/0135 124/35 chime',
 good_king:'folk skip 02467/01346 26/15 pick',
 what_child:'modal jig 0135/0234 125/34 sigh',
 three_kings:'modal jig 01245/0235 03/14 drone',
 auld:'song line 02467/0135 1257/136 thirds',
 god_rest:'circle line 012456/01357 26/135 counter',
 ding_dong:'tonal pulse 01234567/02457 26/15 chime',
 jolly_nick:'rag stride 01356/12467 26/15 rag',
 away_manger:'song waltz 0235/014 135/24 cantabile',
 go_tell:'gospel skip 01357/12346 26/15 gospel',
 himno_alegria:'tonal pulse 0246/01246 1257/136 octave',
 para_elisa:'chromatic jig 012345/02345 125/34 sigh',
 minueto_sol:'tonal waltz 024/01245 24/35 court',
 canon:'circle line 0124567/02357 1357/0257 cascade',
 amazing_grace:'gospel waltz 035/0124 24/135 gospel',
 oh_susanna:'folk travis 01357/02467 1357/0257 roll',
 santos:'jazz walk 01356/12467 26/15 swing',
 clementine:'folk waltz 0245/0134 24/15 thirds',
 cuna_brahms:'song pedal 035/0124 124/135 chime',
 estrellita:'tonal root 0246/01357 1257/136 chime',
 martinillo:'circle line 0124567/0246 26/15 counter',
 cumpleanos:'tonal waltz 0245/0135 24/15 brush',
 yankee_doodle:'folk skip 0124567/01357 26/15 pick',
 aura_lee:'song line 0356/0125 1257/136 sigh',
 greensleeves:'modal jig 0135/02345 125/34 cantabile',
 auld_cancion:'song root 02467/0135 1357/126 cantabile'
};
for(const p of profiles){
 if(!p.art){
  const s=editions[p.tunes[0]].split(' ');
  if(p.group==='Navidad country'){
   s[0]='folk'; s[1]=p.meters[0]==='4/4'?'travis':p.meters[0]==='3/4'?'waltz':'jig';
   s[3]=p.meters[0]==='4/4'?'1357/0257':'135/24';
   s[4]=['roll','slide','pick','thirds'][Object.keys(editions).indexOf(p.tunes[0])%4];
  }
  study(p,[...s,p.group==='Navidad country'?'steel':'nylon']);
 }
 if(p.id==='slack_taro')p.name='Slack key · Taro Patch (adaptación en afinación estándar)';
 p.genre='Fingerstyle · '+p.group;
 const st=D.STYLES[p.genre]??={family:'Fingerstyle Guitar',fpLabel:p.group,fingerstyle:true,types:{},
  desc:'Guitarra sola · melodía, voces interiores y bajo en seis cuerdas.',key:0,mode:'major',
  tempo:[55,200,105],swing:0,grid:8,structures:{Standard:'intro4 verse8 bridge8 chorus8 outro4'},
  progs:[{name:'Cadencia',m:'major',c:'I IV V I'}],tracks:[{id:'lead',name:'Fingerstyle Guitar',role:'melody',lead:true,inst:SG.RIG_ITEMS[p.tone],fx:'Room'}]};
 st.types[p.id]={n:p.name,set:{tempo:[...p.tempo,Math.round((p.tempo[0]+p.tempo[1])/2)],swing:p.swing},
   tracks:{lead:{inst:SG.RIG_ITEMS[p.tone]}}};
}
F.pick=(genre,type,seed)=>byId[SG.typeOf(D.STYLES[genre],{songType:type,seed})];
F.random=(seed,key)=>D.autogen.util.makeRand(D.autogen.util.hash('finger|'+seed+'|'+key));
F.keyInfo=k=>({key:D.noteIndex(k.match(/^[A-G][b#]?/)[0]),mode:/m$|dor|fri/.test(k)?'minor':'major',scale:k.match(/dor|mix|fri/)?.[0]||''});
F.defaults=function(genre,seed,type){
 if(!seed)return F.fresh(genre,type);
 seed=(seed>>>0)||1;
 const p=F.pick(genre,type,seed),r=F.random(seed,p.id),model=p.tone;
 return {genre,seed,songType:p.id,...F.keyInfo(r.pick(p.keys)),tempo:r.int(...p.tempo),meter:r.pick(p.meters),
  structure:'Concert',intro:'auto',ending:'auto',movement:'auto',route:'auto',contrast:'auto',
  emotion:'auto',model,complexity:.78,density:.72,reach:3,cap:14,source:p.tunes?'sheet':'new',
  guitarEngine:'rig',vocals:'instrumental',choir:'none',melody:{},leadPlan:{},extras:[],progs:{},
  tracks:{lead:{on:true,inst:SG.RIG_ITEMS[model],fx:'Room'}}};
};
})(SDAW);
