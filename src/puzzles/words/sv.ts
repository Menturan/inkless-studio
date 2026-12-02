import type { WordTopic } from './topics';

/** Swedish built-in words, one `word|clue` per line (hand-written). */
export const SV_WORD_DATA: Record<Exclude<WordTopic, 'mixed'>, string> = {
  animals: `
hund|Säger vov och är människans vän
katt|Jagar möss och spinner
häst|Ett djur man kan rida på
get|Har skägg och äter gräs
gris|Rosa djur på gården som säger nöff
får|Ger oss ull
kanin|Har långa öron och älskar morötter
räv|Rödaktigt skogsdjur med yvig svans
varg|Yler mot månen
björn|Stor och lurvig, sover hela vintern
älg|Skogens största djur med stora horn
hare|Snabb och har långa öron
mus|Litet djur som katten jagar
råtta|Gnagare med lång svans
orm|Slingrar sig fram utan ben
groda|Hoppar och kväker i dammen
fisk|Simmar och andas med gälar
haj|Fisk med vassa tänder
val|Det största djuret i havet
säl|Simmar i havet och har morrhår
uggla|Fågel som är vaken på natten
örn|Stor rovfågel med skarp blick
kråka|Svart fågel som kraxar
and|Simmar i dammen och säger kvack
gås|Stor fågel som kacklar
höna|Lägger ägg på gården
tupp|Gal på morgonen
fjäril|Insekt med färgglada vingar
myra|Liten och flitig, bor i en stack
spindel|Spinner ett nät och har åtta ben
lejon|Stor katt med man
tiger|Stor katt med ränder
apa|Klättrar i träd och äter bananer
elefant|Stort djur med lång snabel
giraff|Har en jättelång hals
igelkott|Taggigt djur som rullar ihop sig
ekorre|Gömmer nötter och klättrar i träd
padda|Liknar en groda men är torrare
hjort|Skogsdjur med horn
`,
  food: `
bröd|Bakas av mjöl, rostas till frukost
smör|Smetas på mackan
ost|Gul och gjord av mjölk
mjölk|Vit dryck från kon
ägg|Läggs av hönan
korv|Grillas och äts i bröd
pasta|Spaghetti är en sort
ris|Små vita korn som kokas
soppa|Varm mat som man äter med sked
pizza|Rund med ost och tomat
glass|Kall och söt, äts i strut
kaka|Söt bakelse med ljus på födelsedagen
bulle|Kanel gör den god
äpple|Röd eller grön frukt
päron|Frukt som är smal upptill
banan|Gul frukt med skal
apelsin|Rund och saftig orange frukt
citron|Sur och gul frukt
jordgubbe|Röd sommarbär med frön utanpå
morot|Orange rot, kaniner älskar den
potatis|Pommes frites görs av den
tomat|Röd och finns i ketchup
gurka|Lång, grön och knaprig
lök|Man gråter när man skär den
sallad|Gröna blad i en skål
kött|Köttbullar görs av det
kyckling|Fågel som man äter stekt
pannkaka|Tunn och stekt i stekpannan
våffla|Knaprig med rutor, med sylt
choklad|Söt brun godsak
godis|Sötsaker på lördagen
juice|Pressas ur frukt
yoghurt|Gjord av mjölk och äts med sked
gröt|Varm frukost av havre
honung|Söt mat som bin gör
sylt|Bärmos på mackan
melon|Stor, rund och saftig
druva|Små bär som växer i klasar
ärtor|Små gröna kulor i en balja
`,
  nature: `
sol|Lyser och värmer på dagen
måne|Lyser på natthimlen
stjärna|Blinkar på himlen om natten
moln|Vitt eller grått på himlen
regn|Droppar som faller från molnen
snö|Vit och kall, man kan åka pulka i den
blixt|Ljus streck på himlen under åskan
åska|Dånar under ett oväder
vind|Blåser i håret
storm|Mycket hård vind
dimma|Tät vit slöja nära marken
regnbåge|Färgglad båge efter regnet
frost|Vitt lager på marken en kall natt
hagel|Isbitar som faller från himlen
skog|Där många träd växer
berg|Högt och av sten
sjö|Vatten med land runt om
hav|Stort och salt vatten
flod|Rinner mot havet
strand|Där sanden möter vattnet
äng|Gräsmark full av blommor
träd|Har stam, grenar och löv
blomma|Doftar och har kronblad
gräs|Grönt och växer på gräsmattan
löv|Gröna på sommaren, gula på hösten
sten|Hård och ligger på marken
himmel|Ovanför oss, blå på dagen
vår|Årstiden när snön smälter
sommar|Varm årstid med lov
höst|Löven faller då
vinter|Kall årstid med snö
bäck|Litet rinnande vatten
dal|Lågt land mellan berg
värme|Det du känner när solen skiner
`,
  body: `
huvud|Sitter överst på kroppen
hår|Växer på huvudet
öga|Man ser med det
öra|Man hör med det
näsa|Man luktar med den
mun|Man äter och pratar med den
tand|Vit och hård, man borstar den
tunga|Sitter i munnen och smakar
hals|Sitter mellan huvud och kropp
axel|Där armen sitter fast
arm|Går från axeln till handen
armbåge|Armens knä
hand|Har fem fingrar
finger|Man har fem på varje hand
tumme|Det kortaste och tjockaste fingret
mage|Där maten hamnar
rygg|Motsatsen till magen
ben|Man går med dem
knä|Mitt på benet, man böjer det
fot|Sitter längst ner på benet
fotsula|Undersidan av foten
häl|Bakre delen av foten
hjärta|Det slår och pumpar blod
hud|Täcker hela kroppen
kind|Sitter på sidan av ansiktet
haka|Under munnen
panna|Sitter ovanför ögonen
nacke|Baksidan av halsen
bröst|Framsidan av kroppen över magen
ansikte|Ögon, näsa och mun finns där
lunga|Man andas med den
hjärna|Man tänker med den
ögonbryn|Små hårstrån ovanför ögat
läpp|Man har en över och en under
nagel|Växer på fingret och klipps
höft|Där benet sitter fast
fotled|Ledet mellan fot och ben
handled|Ledet mellan hand och arm
`,
  home: `
säng|Man sover i den
stol|Man sitter på den
bord|Man äter vid det
soffa|Man tittar på tv i den
lampa|Den lyser när det är mörkt
dörr|Man öppnar den för att gå in
fönster|Man tittar ut genom det
tak|Ligger överst på huset
golv|Man går på det
vägg|Sitter mellan golv och tak
kök|Där man lagar mat
badrum|Där man duschar och borstar tänderna
sovrum|Rummet där sängen står
kudde|Man har den under huvudet
filt|Man värmer sig under den
matta|Ligger på golvet
spegel|Man ser sig själv i den
tavla|Hänger på väggen
hylla|Böcker står på den
skåp|Man förvarar saker i det
spis|Man lagar mat på den
ugn|Man bakar bröd i den
kylskåp|Håller maten kall
frys|Mycket kall, där glassen ligger
tvål|Man tvättar händerna med den
handduk|Man torkar sig med den
borste|Man kammar eller sopar med den
tallrik|Maten ligger på den
gaffel|Har taggar och man äter med den
kniv|Vass, man skär med den
sked|Man äter soppa med den
glas|Man dricker ur det
mugg|Den har handtag och rymmer kakao
kruka|Blommor växer i den
klocka|Den visar vad tiden är
trappa|Man går upp och ner på den
hall|Rummet innanför ytterdörren
vardagsrum|Rummet där familjen softar
`,
  school: `
skola|Där barn lär sig saker
lärare|Han eller hon undervisar
elev|Barn som går i skolan
bok|Man läser i den
penna|Man skriver med den
suddgummi|Tar bort pennstreck
linjal|Man ritar raka streck med den
sax|Man klipper papper med den
lim|Klistrar ihop papper
papper|Man ritar och skriver på det
klass|Barnen som sitter i samma rum
rast|Paus då man leker ute
läxa|Uppgift man gör hemma
tavla|Läraren skriver på den
matte|Ämne med siffror
svenska|Ämne där man läser och skriver
engelska|Ämne där man lär sig ett annat språk
gympa|Ämne där man springer och hoppar
musik|Ämne där man sjunger
bild|Ämne där man målar
ryggsäck|Man bär böckerna i den
pennfodral|Pennorna ligger i det
sudd|Kort ord för suddgummi
räknare|Man trycker på siffror för att få svar
bänk|Man sitter vid den i klassrummet
kritor|Man ritar med dem i många färger
bibliotek|Där man lånar böcker
lunch|Måltid mitt på dagen
fröken|Sägs om en lärare i yngre klasser
måla|Man gör det med pensel och färg
läsa|Man gör det med en bok
skriva|Man gör det med en penna
räkna|Man gör det i matte
rita|Man gör det med kritor
glob|Ett runt klot av jorden
skolbänk|Där eleven sitter
`,
  sports: `
fotboll|Man sparkar bollen i mål
boll|Rund och rullar
mål|Där man vill få in bollen
bandy|Spel på is med klubba och boll
hockey|Spel på is med puck
tennis|Spel med racket och gul boll
golf|Man slår en liten boll i ett hål
simning|Man rör sig framåt i vatten
löpning|Man springer fort
hopprep|Man hoppar över det
cykling|Man trampar på två hjul
skidor|Man åker på dem i snön
skridsko|Man åker på is med den
pulka|Man åker nerför backen på den
handboll|Spel där man kastar bollen i mål
basket|Man kastar bollen i en korg
volleyboll|Man slår bollen över nätet
badminton|Spel med fjäderboll
dans|Man rör sig till musik
schack|Brädspel med kung och drottning
kort|Man delar ut dem och spelar spel med dem
tärning|Har sex sidor och prickar
pussel|Bitar som man lägger ihop
kula|Liten glaskula att spela med
tafatt|Lek där en jagar de andra
bowling|Man rullar ett klot mot käglor
ridning|Man sitter på en häst
judo|Kampsport med vita dräkter
boxning|Sport med handskar
segling|Man åker med vinden i en båt
klättring|Man tar sig uppför en vägg
spel|Man har roligt med det
lek|Barn gör det på rasten
vinna|Man blir bäst
lag|Spelare som är på samma sida
kurragömma|Lek där man gömmer sig
bordtennis|Spel med liten racket och vit boll
friidrott|Löpning, hopp och kast
`,
  vehicles: `
bil|Har fyra hjul och en ratt
buss|Många åker med den
tåg|Åker på räls
cykel|Man trampar den
båt|Flyter på vattnet
flygplan|Flyger högt över molnen
helikopter|Har en propeller på taket
lastbil|Stor bil som kör varor
traktor|Fordon på åkern
moped|Liten motor med två hjul
skateboard|Bräda med hjul
spårvagn|Åker på spår mitt i staden
tunnelbana|Tåg som går under jorden
taxi|Bil man betalar för att åka
färja|Båt som tar bilar över vattnet
skepp|Stor båt
ubåt|Båt som åker under vattnet
rymdskepp|Åker till stjärnorna
raket|Skjuts upp i rymden
ambulans|Kör sjuka till sjukhuset
brandbil|Röd bil med slang
polisbil|Bil med blåljus
motorcykel|Har motor och två hjul
sparkcykel|Man står på den och sparkar
segelbåt|Drivs av vinden
kanot|Man paddlar den
släde|Glider på snö
vagn|Dras av en häst
husbil|Man bor i den på semestern
grävmaskin|Gräver stora hål
fyrhjuling|Terrängfordon med fyra hjul
rullstol|Stol med hjul
barnvagn|Man kör bebisen i den
lok|Drar tågets vagnar
trehjuling|Liten cykel för små barn
flotte|Gjord av stockar och flyter
ballong|Fylld med luft, flyger iväg
`,
  clothes: `
tröja|Man har den på överkroppen
byxor|Har två ben
jeans|Blå byxor av tyg
kjol|Man har den runt midjan
klänning|Hel plagg för flickor
jacka|Man har den ute när det är kallt
kappa|Lång jacka
mössa|Håller huvudet varmt
hatt|Har brätte runt hela kanten
keps|Har skärm framtill
halsduk|Värmer halsen
vantar|Värmer händerna, utan fingrar
handskar|Värmer händerna, med fingrar
sockor|Man har dem på fötterna inne i skorna
strumpor|Ett annat ord för sockor
skor|Man har dem på fötterna
stövlar|Man har dem när det regnar
tofflor|Man har dem inne
sandaler|Sommarskor med remmar
shorts|Korta byxor
skjorta|Har knappar och krage
väst|Tröja utan ärmar
pyjamas|Man sover i den
overall|Hel dräkt i ett stycke
bälte|Håller upp byxorna
slips|Bärs under skjortkragen
kostym|Fin dräkt med byxor och kavaj
badbyxor|Man har dem när man badar
regnjacka|Håller dig torr när det ösregnar
munkjacka|Mjuk jacka med luva och dragkedja
gympaskor|Man har dem på idrotten
linne|Tröja utan ärmar på sommaren
tights|Tunna och åtsittande byxor
pannband|Håller håret borta
ficka|Där man förvarar små saker
knapp|Man knäpper den
dragkedja|Man drar upp den
badkläder|Man har dem på stranden
`,
};
