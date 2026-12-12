# Voces de rock en ScoreDAW 0.1.2

## Probar dos interpretaciones

1. Abre **Guitarist → Eddie Van Halen** o **Band → Van Halen**. Ambas entradas usan la guitarra de Eddie y los arreglos de la banda.
2. En **Choose everything** elige **With singer** y **Singing sound → Auto · Match style**. El texto inferior muestra la voz y el registro en notación internacional. C4 corresponde al do central.
3. Prueba **New idea**. Cada idea elige una voz con probabilidades propias del estilo. Es posible repetir cantante. La misma idea con los mismos ajustes conserva la elección. Elige un nombre para fijar al cantante.
4. Genera la canción. En **Lead Vocal → Inspector → Sound Slot → Vocal arc**, compara **Natural build and release** con **Dramatic climax**. **Go to climax** sitúa el cursor en la nota. Retrocede uno o dos compases para escuchar la preparación.
5. Para rehacer la pista completa, **Auto Generate Track → Singer** permite elegir **Auto · Match style** o **Keep current singer**. La selección parcial conserva al cantante. Usa **Ctrl+Z** para deshacer.
6. **Original interpretation** retira la curva de intensidad, altura y duración. El timbre se elige en **Singer**. La voz seleccionada manualmente en el inspector se conserva al regenerar.

## Cómo se eligieron los registros

Los enlaces de cada fila documentan ejemplos de repertorio. Los rangos de canciones que estima [Singing Carrots](https://singingcarrots.com/artist-range?artist=Van+Halen) pueden incluir coros o falsete. El programa usa esas referencias para decidir el registro habitual de una parte nueva y ajusta los extremos a la voz disponible. El rango que muestra ScoreDAW corresponde a su intérprete virtual. Los valores de duración, pesos y dinámica son decisiones musicales de esta versión. No se han clonado voces, copiado melodías ni usado audios de esos artistas.

| Estilo | Referencia vocal | Ejemplo y fuente | Decisión para la voz automática |
| --- | --- | --- | --- |
| Bon Jovi | Jon Bon Jovi | [Livin’ on a Prayer](https://singingcarrots.com/artist-range?artist=Bon+Jovi) | Tenores con ascenso al estribillo |
| Boston | Brad Delp | [More Than a Feeling](https://singingcarrots.com/artist-range?artist=Boston) | Registro alto, clímax largo |
| Extreme | Gary Cherone | [More Than Words y Get the Funk Out](https://singingcarrots.com/artist-range?artist=Extreme) | Tenor flexible |
| Guns N' Roses | Axl Rose | [Sweet Child o’ Mine](https://singingcarrots.com/artist-range?artist=Guns+N%27+Roses) | Estrofa media y estribillo alto |
| Iron Maiden | Bruce Dickinson | [The Trooper](https://singingcarrots.com/artist-range?artist=Iron+Maiden) | Tenor alto sostenido |
| Led Zeppelin | Robert Plant | [Stairway to Heaven](https://singingcarrots.com/artist-range?artist=Led+Zeppelin) | Subida desde el registro medio |
| Metallica | James Hetfield | [One y Master of Puppets](https://singingcarrots.com/artist-range?artist=Metallica) | Mezcla media y grave, con empuje al final |
| Ozzy Osbourne | Ozzy Osbourne | [Crazy Train y No More Tears](https://singingcarrots.com/artist-range?artist=Ozzy+Osbourne) | Registro medio alto |
| Queen | Freddie Mercury | [Somebody to Love](https://singingcarrots.com/artist-range?artist=Queen) | Amplio contraste y nota sostenida |
| The Beatles | Paul McCartney y otras voces principales | [Yesterday y Here Comes the Sun](https://singingcarrots.com/artist-range?artist=The+Beatles) | Selección media y melódica |
| Thin Lizzy | Phil Lynott | [Jailbreak y The Boys Are Back in Town](https://singingcarrots.com/artist-range?artist=Thin+Lizzy) | Centro medio con subida |
| Van Halen | David Lee Roth y Sammy Hagar | [Jump y Right Now](https://singingcarrots.com/artist-range?artist=Van+Halen) | Dos tenores con extensión alta, también para Eddie Van Halen |
| ZZ Top | Billy Gibbons y Dusty Hill | [La Grange y Tush](https://singingcarrots.com/artist-range?artist=ZZ+Top) | Predominio grave con alternativas |
| Albert King | Albert King | [Born Under a Bad Sign](https://singingcarrots.com/artist-range?artist=Albert+King) | Blues grave |
| B.B. King | B.B. King | [The Thrill Is Gone](https://singingcarrots.com/artist-range?artist=B.B.+King) | Blues de registro medio y alto |
| Chuck Berry | Chuck Berry | [Johnny B. Goode y Roll Over Beethoven](https://singingcarrots.com/artist-range?artist=Chuck+Berry) | Ataques cortos y remate medio |
| Eric Clapton | Eric Clapton | [Wonderful Tonight y Tears in Heaven](https://singingcarrots.com/artist-range?artist=Eric+Clapton) | Medio, con final moderado |
| Eric Johnson | Eric Johnson | [My Back Pages](https://singingcarrots.com/artist-range?artist=Eric+Johnson) | Registro medio opcional |
| Jimi Hendrix | Jimi Hendrix | [Hey Joe y All Along the Watchtower](https://singingcarrots.com/artist-range?artist=Jimi+Hendrix) | Preferencia por voces graves |
| Joe Satriani | Joe Satriani | [Big Bad Moon e I Believe](https://listeniowa.com/back-in-satch-the-return-of-joe-satriani/) | Instrumental por defecto. Si se canta, parte grave a petición del usuario, con tope de do sostenido 4 |
| Paul Gilbert | Eric Martin, de Mr. Big | [To Be With You](https://singingcarrots.com/artist-range?artist=Mr.+Big) | Tenor opcional |
| Robert Johnson | Robert Johnson | [Sweet Home Chicago y Love in Vain Blues](https://singingcarrots.com/artist-range?artist=Robert+Johnson) | Medio, con contraste |
| Santana | Rob Thomas y otros invitados | [Smooth y Black Magic Woman](https://singingcarrots.com/artist-range?artist=Santana) | Registro medio con opciones diferentes |
| Steve Vai | David Coverdale en Whitesnake | [Fool for Your Loving](https://singingcarrots.com/artist-range?artist=Whitesnake) | Tenor opcional |
| Stevie Ray Vaughan | Stevie Ray Vaughan | [Pride and Joy](https://singingcarrots.com/artist-range?artist=Stevie+Ray+Vaughan) | Medio, con empuje |
| Yngwie Malmsteen | Mark Boals | [Trilogy](https://en.faceoffrockshow.com/post/yngwie-malmsteen-trilogy-1) | Tenor alto opcional |

**Referencias complementarias.** [Sammy Hagar describe el registro de Dreams](https://ultimateclassicrock.com/sammy-hagar-van-halen-dreams/). [Brad Delp habla de la altura de su voz](https://thirdstage.ca/boston/articles/interviews/375-classic-rock-revisited-presents-an-exclusive-interview-with-brad-delp-of-boston). El [estudio acústico de Freddie Mercury](https://pubmed.ncbi.nlm.nih.gov/27079680/) ayuda a distinguir entre registro hablado y cantado. Para los proyectos de guitarra se consultaron [las bandas de Steve Vai](https://vai.com/bands/), [la formación de Mr. Big](https://www.guitarworld.com/magazine/paul-gilbert-and-billy-sheehan-discuss-mr-big-s-new-album-stories-we-could-tell) y [la entrevista con Mark Boals](https://dmme.net/interviews/boals/).

Los géneros Rock, Metal y Latin Rock incluyen voces femeninas y masculinas. Las agrupaciones con tesituras especialmente altas alternan principalmente entre los dos tenores disponibles. Elías llega hasta sol 4 y Mateo hasta la 4 dentro de los límites actuales de Voz Viva. El sistema elige una nota armónicamente compatible, reserva tiempo para las sílabas anteriores y no extiende la nota al siguiente fragmento. Algunas frases breves admiten menos duración.

Los estilos instrumentales de jazz y guitarra flamenca conservan su configuración. Las canciones ya guardadas mantienen su interpretación al abrirlas. Para aplicar la nueva selección en una pista antigua de Voz Viva, elige **Auto · Match style** y regenera la pista completa. Guarda una copia de la canción si quieres conservar las dos versiones.
