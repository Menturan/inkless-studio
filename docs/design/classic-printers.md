# Stöd för fler kattskrivare: analys och plan

Status: förslag, inte godkänt. Senast uppdaterad 2026-12-02.

## Sammanfattning

- **Två protokollfamiljer.** Kattskrivarna delar sig i två protokoll som båda använder Bluetooth-tjänsten AE30:
  - *Klassiska* skrivare (GB01–GB03, GT01, MX05–MX13, YT01 med flera) skickar paket som börjar `51 78`.
  - *V5X* (MXW01 med flera) skickar paket som börjar `22 21`. MXW01-drivrutinen har vi redan.
- **Namnet säger inte vilket protokoll skrivaren talar.** Det här är den största fallgropen.
  - I tillverkarappens modelldata, sammanställd av TiMini-Print, finns samma namn i båda familjerna: MX05, MX10, YT01 och fler.
  - Tillverkarappen skiljer familjerna åt med hjälp av tillverkardata i Bluetooth-annonsen. Den datan kan Web Bluetooth inte läsa i dag.
  - **MXW009 och MXW010 är klassiska** trots att namnen börjar på `MXW`.
  - **X1, X2, C17, KERUI, INSTANTPRINTPLUS** och några till talar MXW01-protokollet, men vår skrivarlista döljer dem.
- **Vår nuvarande identifiering är fel för klassiska skrivare.** Appen kräver att kanalen AE03 finns och tar då skrivaren för en MXW01. En riktig MX10 har också AE03, enligt opsecfreaks mätning på hårdvara. Lösningen är att fråga skrivaren: skicka en statusfråga i varje protokoll och se vilket som får svar.
- **Den klassiska drivrutinen är en avgränsad uppgift.** Samma ramformat, samma CRC8, samma bitordning (LSB först, exakt som vår 1-bitspackning) och samma bredd på 384 punkter som MXW01. Det som skiljer är kommandona, takten och slutet på jobbet.
- **Det går att få stöd för fler skrivare med en gång (fas 0).** Vi bredar skrivarlistan och byter till identifiering via statusfrågan, utan någon ny drivrutin. Då kan V5X-skrivarna ovan använda MXW01-drivrutinen direkt.
- **Den största risken är att vi saknar en klassisk skrivare att testa på.** Allt nedan bygger på källkod och andras mätningar.

## Källor

Alla källor är lästa på källkodsnivå. Licensen avgör vad vi får återanvända.

| Källa | Licens | Används till |
|---|---|---|
| NaitLee/Cat-Printer `printer_lib/commander.py`, `models.py` | CC0 (filhuvud) | Kommandon, modelltabell (`problem_feeding`, `is_new_kind`) |
| NaitLee/kitty-printer `common/cat-protocol.ts` | CC0 (filhuvud) | Web Bluetooth-flöde, statusflaggor |
| Dejniel/TiMini-Print | Apache-2.0 + NOTICE | Tillverkarappens modelldata: familjer, paketstorlek, fördröjning per modell |
| opsecfreak/mini-thermal-printer-ble | Apache-2.0 | Mätningar på en riktig MX10: kanaler, flödeskontroll, takt |
| rbaron/catprinter | MIT | RLE-format, signal för klart jobb |
| bitbank2/Thermal_Printer | Apache-2.0 | Issues om MX10-matning (#62, #63) |
| opuu/cat-printer | AGPL-3.0 | Bara som jämförelse |
| bossly/catprint, matheisenheim/agodeo-web-printer | ingen licens | **Bara fakta, ingen kod** |
| werwolv.net-artikeln | ingen licens | Bara fakta |

## Protokollet (klassiskt, `51 78`)

**Ram:** `51 78 | cmd | 00 | len LE16 | payload | crc8(payload) | FF`.
- CRC8 använder poly 0x07 och init 0 och räknas bara över payload. Svar från skrivaren har typbyte `01`.
- Testvektorer: `BE 01` ger crc `07`, och `A4 32` ger crc `9E`.

| Kmd | Betydelse | Payload | Säkerhet |
|---|---|---|---|
| A3 | Status | `00` | Hög. Svaret har flaggor på byte 6: 01 papper slut, 02 lock öppet, 04 överhettad, 08 svagt batteri, 10 paus/laddar (källorna är oense), 80 upptagen |
| A4 | Kvalitet | `32` | Medel. GB-modeller behöver det, MX klarar sig utan |
| A6 | "Lattice" start/slut | `AA 55 17 38 44 5F 5F 5F 44 38 2C` / `AA 55 17 00 00 00 00 00 00 00 17` | Medel. Tillverkarappen skickar det, och det är ofarligt |
| AF | Energi (svärta) | u16 LE | Hög för LE. rbarons big-endian är fel. Användbart intervall är ungefär 8000–32000, och nära max kan bli *ljusare* |
| BD | Hastighet | u8 | Hög. Lägre värde går snabbare, under 4 stannar matningen. Vid utskrift används 10–32, före matning 8 eller 25 |
| BE | Läge | `00` bild / `01` text | Medel |
| A9 | Verkställ inställningar | `00` | Medel |
| A2 | En rasterrad | 48 byte, LSB först, 1 = svart | Hög |
| A1 | Mata papper | u16 LE rader | Hög för u16. Med 1 byte händer ingenting på MX10 |
| A0 | Backa papper | u16 LE | Låg. Inte alla modeller klarar det |
| BF | RLE-rad | `(färg<<7)\|antal` | Hoppas över. Rå A2 fungerar på alla modeller |

**Flödeskontroll** sker via AE02:
- Skrivaren skickar `51 78 AE 01 01 00 10 70 FF` när bufferten är full, och `51 78 AE 01 01 00 00 00 FF` när den kan ta emot igen eller jobbet är klart.

**Ett jobb**, sammanställt från tillverkarappen (TiMini v5g) och Cat-Printer:
1. Före raderna: A3, A4 32, A6 start, AF energi, BE, BD hastighet, A9.
2. Raderna skickas som A2, en rad per paket, med de tomma raderna kvar.
3. Efter raderna: BD 25, matning, A6 slut, A3.
4. GB03 vill ha ett startpaket med `12` framför: `12 51 78 A3 …`.

## Fallgropar och hur planen hanterar dem

| # | Fallgrop | Följd om vi missar den | Åtgärd |
|---|---|---|---|
| 1 | `WebBluetoothTransport.connect()` kräver kanalen AE03 | Klassiska skrivare utan AE03 kraschar redan vid anslutningen | Transporten slår upp kanaler valfritt, och drivrutinen talar om vilka den behöver |
| 2 | Identifieringen utgår från att AE03 betyder MXW01 | En MX10 behandlas som MXW01 och skriver ut skräp eller ingenting | **Fråga skrivaren:** skicka en statusfråga med `22 21` och sedan en med `51 78` och se vilken som får svar. Namnet används bara som tips. Om ingen svarar blir det "Not supported" |
| 3 | Samma namn i båda familjerna, och `MXW` täcker klassiska MXW009/MXW010 | Fel drivrutin | Löses också av statusfrågan i #2 |
| 4 | Filtret i skrivarlistan visar bara namn som börjar på `MXW` | Skrivarna syns aldrig i listan | Fler prefix (GB, GT, YT, MX, BQ, PD, SC03), exakta namn för korta namn (X1, X2, X5, X6, C17 …) och tjänsterna AE30/AF30. `namePrefix` skiljer på stora och små bokstäver |
| 5 | Gråskala (4-bit) visas alltid i utskriftsvyn | Klassiska skrivare saknar gråskala, så jobbet misslyckas eller blir fel | Utskriftsvyn läser `capabilities.modes`. Designer som sparats med Grey faller tillbaka till 1-bit (**ändrar UI, så det kräver mockup**) |
| 6 | Negativ startförskjutning backar papperet utan att kontrollera `canRetract` | Fel mitt i utskriften | Om skrivaren inte kan backa begränsas förskjutningen till 0 och en förklaring visas (**ändrar UI, så det kräver mockup**) |
| 7 | Svärtan har fem steg och är hårdkodad mot MXW01:s intensitet | Utskriften blir för ljus eller för mörk | Den klassiska drivrutinen översätter steg 1–5 till energi och hastighet via en tabell som kan finjusteras |
| 8 | Matningen strular på MX05–MX10 | Sista raderna blir kvar inne i skrivaren | Profilen avgör: tomma A2-rader på MX-modellerna, A1 u16 på övriga |
| 8b | GB03 kräver ett annat startpaket | Ingen utskrift | Flagga i modellprofilen |
| 9 | Data skickas för fort | Förvrängd utskrift, eller skrivaren låser sig | En rad per paket, fördröjning per modell (4–6 ms enligt tillverkarappen, 15–20 ms som säkrare standard), paus på `AE…10`. Ingen statusfråga mitt i ett jobb. Alla skrivningar köas efter varandra |
| 10 | Signalen för färdigt jobb saknas på vissa modeller (SC03h) | Utskriften "hänger sig" i appen | Vänta på `AE…00` eller svaret på sista A3, med tidsgräns. När tiden gått ut räknas jobbet som klart och det loggas, utan att visas som fel |
| 11 | Skrivaren tillåter bara en anslutning åt gången | "Communication failed" | Ett felmeddelande som säger "Close other printer apps" när anslutningen misslyckas |
| 12 | Långa, mörka jobb överhettar skrivaren | Utskriften smetar eller avbryts | Lägre hastighet på steg 4–5, och överhettningsflaggan visas som fel |
| 13 | Svagt batteri ger tomma utskrifter | Användaren förstår inte vad som hänt | Flaggan 08 visas som `low-battery` |
| 14 | Webbläsaren saktar ner timers när skärmen släcks eller fliken byts | Utskriften stannar halvvägs (gäller MXW01 också) | Screen Wake Lock under utskrift. Bra för båda drivrutinerna |
| 15 | Statusflagga 10 tolkas olika (paus eller laddar) | Felaktigt felmeddelande | Flaggan används inte för fel |
| 16 | Kalibreringen sparas per rulle, inte per skrivare | Fel position när man byter skrivare | Det dokumenteras som begränsning. Kalibrering per skrivare blir en senare fråga |
| 17 | Modeller som A4-skrivarna (GT08, GT10 …) och MX03 med 576 punkter | Fel bredd | Utanför planen. De identifieras och avvisas med ett tydligt meddelande |
| 18 | Licenser | Upphovsrättsbrott | Kod portas bara från CC0-, MIT- och Apache-källor. NOTICE för Apache och filhuvuden som för thermo |

## Plan

### Fas 0: identifiering och skrivarlista (ingen ny drivrutin)
- **Transport:**
  - Kanalerna slås upp valfritt.
  - API:t blir `write(characteristic, data)`.
  - MXW01 fortsätter att använda AE01 och AE03.
- **`PrinterDriver`:**
  - `matches(characteristics)` ersätts av `probe(transport): Promise<boolean>`.
  - Registret frågar drivrutinerna i tur och ordning, MXW01 först.
- **Skrivarlistan:** filter för V5X-namnen (X1, X2, C17, KERUI, INSTANTPRINTPLUS, MXW-W5 …) och för tjänsterna AE30/AF30.
- **Tester:**
  - Simulatorn svarar bara på sitt eget protokoll.
  - Enhetstester för statusfrågan: ingen tar fel på familjen, och tystnad ger "unsupported".
- **Hårdvaru-test (du, med din MXW01):** anslutning och utskrift fungerar som förut, och den klassiska statusfrågan påverkar inte MXW01 alls.
- **Följd:** fler V5X-skrivare kan fungera direkt. De märks som "untested model" tills någon har rapporterat.

### Fas 1: klassisk drivrutin `src/printer/classic/`
- **Filer:** `packet.ts` (ram och CRC, med testvektorer), `commands.ts`, `status.ts`, `models.ts` och `printer.ts`.
  - `models.ts` innehåller profiler: matning, startpaket, fördröjning och om skrivaren kan backa.
  - `printer.ts` innehåller jobbsekvens, flödeskontroll och signalen för klart jobb.
- **`capabilities`:** 384 punkter, 8 punkter per mm, bara `1bpp`, 5 steg, `canRetract: false`, inget batteri och ingen temperatur.
- **`SimulatedClassicTransport`:** flödeskontroll, felflaggor och modeller som inte skickar klarsignal.
- **Tester:** protokollvektorer från källorna, ett helt jobb inspelat i simulatorn, paus och återupptagning, tidsgräns, avbryt.

### Fas 2: appen anpassas efter skrivarens förmågor (mockup först)
- Utskriftsvyn döljer Grey, och sparad Grey faller tillbaka till 1-bit.
- Startförskjutning utan stöd för backning.
- Texter som i dag säger "MXW01" blir "MXW01 and similar cat printers":
  - Välkomstkortet, PrintHelpSheet, PrinterCard och README.
- Varningen "Close other printer apps".
- Wake Lock under utskrift.
- ADR-23 i `docs/architecture.md`.

### Fas 3: verifiering och lansering
- Test på minst en klassisk skrivare.
- Fram till dess märks klassiska skrivare "Experimental".
- En issue-mall där användare kan rapportera modell, firmware och diagnostiklogg.
- Lista över testade modeller i README.

## Öppna frågor till dig
1. **Testskrivare:** köper du en klassisk skrivare? Säkrast är något i GB-serien (GB01/GB02/GB03) eller GT01. En "MX10" kan tillhöra vilken familj som helst, och det går inte att se innan man köpt den.
2. **Lansering före hårdvarutest:** får klassiskt stöd släppas som "Experimental" innan vi har testat på en egen skrivare?
3. **Ordning:** ska fas 0 göras och pushas för sig först? Den är liten, ger fler V5X-skrivare och kan testas på din MXW01.
