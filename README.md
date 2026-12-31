# Spaccio in Intervallo

Gioco browser in **2D e 3D** in cui Pino, studente povero con grandi occhiali neri rettangolari, ciuffo scuro folto fino alle sopracciglia e maglietta chiara (come nella foto in `FOTO PROTAGONISTA/`), deve raccogliere **€100** per la gita. Nella modalità 2D vende la merce nell'armadietto durante l'intervallo evitando i professori. In 3D ci sono due modalità: **Storia** (compra da Omar e rivendi davanti a scuola) e **Open World** (gira libero, compra erba, rolla le canne, fumale, compra sigarette allo Shop 24H, vendi ai passanti, mena pugni e scappa dalla polizia).

> Storia di fantasia. Nessuna istruzione reale.
>
> **Un gioco creato da Michele Ferrara.**

## Avvio

Apri `index.html` in un browser moderno (Chrome, Edge, Firefox, Safari). Non servono installazioni, build o server: anche Three.js è incluso nel progetto (`vendor/three.min.js`), quindi tutto funziona offline.

In alternativa, dalla cartella del progetto:

```bash
python -m http.server 8000
```

Poi apri `http://localhost:8000`.

## Pubblicare online (per giocare con gli amici)

Il gioco è un sito statico: bastano i file di questa cartella, senza build né server. Tutti i percorsi sono relativi, quindi funziona in una sottocartella qualsiasi.

> **Attenzione:** carica tutta la cartella, comprese le sottocartelle `vendor/` (con `three.min.js`, serve per la modalità 3D) e `FOTO PROTAGONISTA/` / `FOTO SIGARETTA ELETTRONICA/`. Se `vendor/three.min.js` manca, il 2D funziona ma il 3D no.

### Modo più facile: Netlify Drop

1. Vai su <https://app.netlify.com/drop> (serve solo un account gratuito).
2. Trascina la cartella del progetto nella pagina (la cartella che contiene `index.html`, non solo i file).
3. Netlify ti dà subito un link pubblico tipo `https://nome-a-caso.netlify.app`: mandalo agli amici. Per aggiornare il gioco, trascina di nuovo la cartella.

### Alternativa: GitHub Pages

1. Crea un repository su GitHub e carica i file del progetto nella radice del branch `main`.
2. Su GitHub apri **Settings → Pages**, scegli **Deploy from a branch**, branch `main`, cartella `/ (root)`, e salva.
3. Dopo uno o due minuti il gioco è su `https://TUO-NOME.github.io/NOME-REPO/`.

### Alternativa: Cloudflare Pages o Vercel

Collega il repository GitHub (o carica la cartella) e imposta `index.html` come unico file statico. Non servono comandi di build.

> I salvataggi (record, traguardi, impostazioni) restano nel browser di chi gioca (`localStorage`), quindi ogni amico ha i suoi.

## Comandi

| Tasto | Azione |
| --- | --- |
| `W A S D` o frecce | Muovi il protagonista (in 2D e in 3D) |
| `E` | 2D: vendi, rifornisci, versa la quota, entra/esci di casa, dormi, apri l'armadio, prendi dal frigo · 3D: compra da Omar, allo Shop 24H o all'Autosalone, vendi a un cliente/passante/ragazzo, entra/esci di casa, entra/esci dalla scuola, dormi, apri l'armadio, bevi dal frigo, chiudi lo shop o l'autosalone, raccogli un oggetto posato a terra, sali/scendi dall'auto |
| `Spazio` | 3D: in auto, freno a mano (deriva) |
| `H` | 3D Open World: in auto, clacson |
| `I` | 2D: apri o chiudi lo zaino |
| `Q` | 2D: usa l'oggetto in mano (bevi l'energetica) · 3D: usa l'oggetto selezionato nello zaino (sigaretta, energetica, erba) |
| `1`–`5` | 3D: seleziona uno slot dello zaino |
| `X` | 3D: posa a terra l'oggetto selezionato (si riprende con `E`) |
| `R` | 3D Open World: rolla una canna (serve erba comprata da Omar) |
| `F` | 3D Open World: tira un pugno |
| `G` | 3D Open World: fuma una canna (sballo) |
| `C` | 3D Open World: fuma una sigaretta (serve una sigaretta comprata allo shop) |
| `P` o `Esc` | Pausa / riprendi |
| `M` | Audio on / off |

Su tablet e telefoni compaiono i comandi touch (frecce + tasto `E`). Meglio giocare in orizzontale.

### Impostazioni

Dal menu iniziale o dalla schermata di pausa premi **Impostazioni**. In **Visuale 3D** puoi scegliere:

- **Terza persona** (predefinita): vedi il protagonista da dietro, come sempre.
- **Prima persona**: vedi con gli occhi del protagonista. Clicca sulla scena per bloccare il mouse e guardarti intorno; `W`/`S` avanti e indietro, `A`/`D` di lato, frecce `←`/`→` per girarti. Funziona in 3D Storia, 3D Open World e dentro la casa. Il 2D resta visto dall'alto.

La scelta resta salvata sul dispositivo (`localStorage`).

## Modalità 2D

1. Esci dall'atrio e vai in uno dei due bagni: sono **zone sicure**, i professori non possono beccarti lì dentro. Anche le **tre aule** sono aperte: le porte sul muro del corridoio sono varchi, puoi entrare in classe e nasconderti (i professori non ti prendono).
1-bis. **Nome del protagonista**: nella schermata iniziale puoi scrivere il nome che vuoi (max 14 caratteri). Resta salvato e compare sulla tessera, nell'armadietto, nello zaino e nei testi in 3D.
1-ter. **Casa**: in fondo all'atrio c'è la porta di casa (cartello «▼ CASA»). Premi `E` per entrare. In casa: il **letto** fa dormire (riposa, rifornisce il frigo, salva la partita), l'**armadio** serve a organizzare le cose (sposti bustine ed energetiche tra zaino e armadio, restano anche nelle partite successive), il **frigo** dà un'energetica (una per riposo).
1-quater. **Zaino**: premi `I` o il pulsante dello zaino in alto a destra. Scegli «In mano» per tenere un oggetto in mano al protagonista: la **bustina** si vede in mano, l'**energetica** si beve con `Q` e dà uno scatto di velocità per 14 secondi.
2. Avvicinati a un cliente (fumetto con `€`) e premi `E` per vendergli una bustina.
3. Quando finisci la merce, torna all'armadietto di Pino nell'atrio e premi `E` per rifornirti.
4. Nel corridoio i professori hanno un cono visivo giallo. Se diventa rosso e la barra si riempie, ti beccano: perdi fino a 2 bustine e €10 e torni in atrio.
5. Dopo i primi €55 arriva anche il vicepreside. I clienti hanno un timer: se li fai aspettare troppo se ne vanno.
6. Accumula €100: a quel punto la partita **non finisce**. Si passa all'atto finale: suona la campanella e devi andare alla **segreteria**, il bancone in fondo all'atrio (cartello «VERSI LA QUOTA QUI»). Avvicinati e premi `E` per versare la quota: la gita è pagata.
7. Le offerte base vanno da €9 a €15, quindi servono più vendite (e almeno un rifornimento all'armadietto) prima di arrivare a €100.

### Difficoltà, obiettivi e sorprese

- **Difficoltà 2D** (dal menu): `Intervallo` (facile), `Ricreazione` (normale), `Ultima ora` (difficile). Cambia velocità dei professori, sospetto, pazienza dei clienti, ritmo dei clienti e arrivo del vicepreside.
- **Obiettivi secondari**: ogni partita assegna 3 missioni (es. *Vendi 5 bustine*, *Serie x3*, *3 vendite senza sequestri*, *Servi 2 clienti speciali*, *2 vendite con il vicepreside in giro*, *2 vendite durante la campanella*, *€60 senza sequestri*). Ognuna dà un bonus in contanti. Sono elencati in alto a sinistra.
- **Serie**: due vendite entro 11 secondi l'una dall'altra aumentano la serie (fino a x6) e danno un bonus da +€1 a +€5.
- **Clienti speciali**: il cliente **generoso** (bolla dorata con ★) offre €24–32; il cliente **frettoloso** (bolla arancione con !) paga bene ma ha poca pazienza.
- **Campanella**: ogni 20–30 secondi suona la campanella. Per 4 secondi i professori si fermano, il sospetto cala e le vendite valgono per l'obiettivo dedicato.
- **Traguardi e record**: 19 traguardi sbloccabili tra 2D e 3D (inclusi «Roller provetto», «Rissa in strada», «Fumo in libertà», «Spesa veloce» e «Seminati» dell'Open World), con miglior incasso, miglior tempo e serie record. Si salvano nel browser (`localStorage`) e si consultano dal pulsante **Traguardi** nel menu.

## Modalità 3D — Storia e Open World

Dal menu scegli **3D · Storia** oppure **3D · Open World**. La scena è la stessa per entrambe: una strada di città al tramonto, con parco, scuola, luci e ombre.

### 3D · Casa

Sul marciapiede, alla destra del punto di partenza, c'è **casa tua**: tetto rosso, porta in legno, zerbino, finestre accese, cartello «CASA TUA» e etichetta sopra il tetto. Avvicinati alla porta e premi `E` per entrare (in Storia e in Open World).

- **Letto**: dormi e ti riposi. La vita torna al massimo, il frigo si rifornisce, la polizia calma l'attenzione; la merce nell'armadio viene salvata.
- **Armadio**: sposta la merce tra lo zaino e l'armadio (fino a 12 pezzi). In 3D Storia sono le **bustine**, in 3D Open World sono le **canne**. L'armadio è lo stesso della casa in 2D: i pezzi restano anche tra 2D e 3D e nelle partite successive.
- **Frigo**: in 3D Open World bevi un'energetica e recuperi **+50 vita** (una sola per riposo). In 3D Storia non serve.
- **Porta** (muro in fondo): esci e torni in strada, davanti a casa.

In casa la telecamera resta dentro la stanza. La polizia non ti segue dentro: entrare in casa azzera l'attenzione.

### 3D · Zaino a 5 slot

In 3D (Storia e Open World) in basso c'è la **barra dello zaino** con **5 slot**. Tutto quello che compri finisce lì: sigarette, pacchetti (che diventano 5 sigarette), energetiche, l'erba di Omar e le **canne** rollate.

- **Scegli** lo slot con i tasti `1`–`5` o con un clic/tocco sullo slot.
- **Usa** l'oggetto selezionato con `Q`: la sigaretta si fuma, l'energetica si beve (+50 vita), l'erba si rolla e la canna si fuma. Valgono anche `C`, `G` e `R`. Quando la rollata finisce, l'erba diventa una **canna** nello zaino (icona 🍁), fino a 6.
- **Posa** l'oggetto selezionato a terra con `X`: davanti a te compare l'oggetto con la sua etichetta. Avvicinati e premi `E` per rimetterlo nello zaino.
- Se lo zaino è pieno il negozio rifiuta l'acquisto: usa o posa qualcosa. Gli oggetti posati restano dove li lasci (anche in casa) finché non riprendi la partita.

### 3D · Mappa grande, quartiere est e radar

Oltre al centro (parco, strada, casa, scuola e Shop 24H) il mondo 3D è più grande:

- **Viale Est**: un viale nord-sud che parte dalla strada principale e arriva fino al parcheggio dell'autosalone e oltre.
- **Rotatoria**: all'est della strada principale. Ha l'isola verde centrale con alberi e cespugli (blocca il passaggio) e collega strada, viale, autosalone e zona sud.
- **Parcheggio e Autosalone**: un piazzale con 4 auto in mostra, il salone di Ruggero e il parcheggio dove esce l'auto comprata.
- **Palazzo sud-est** e nuove siepi di confine chiudono la mappa.
- Il **radar** in alto a destra mostra sempre la mappa (strada, viale, rotatoria, parcheggio, edifici) con la tua freccia bianca, l'auto, i passanti (grigi), la polizia (blu, rossa in inseguimento) e i punti fissi di casa, scuola, shop, autosalone e Omar. Dentro casa o a scuola il radar mostra il nome della stanza.

Tutte le collisioni (rettangoli per edifici e auto, cerchi per alberi, lampioni e isola della rotatoria) valgono sia a piedi sia in auto. Il cortile della scuola e la casa restano raggiungibili come prima.

### 3D · Autosalone e auto guidabile

- Davanti al salone (parcheggio est) c'è **Ruggero**: avvicinati alla zona interattiva e premi `E` per aprire l'**Autosalone**.
- Nella modale scegli tra **4 modelli**: **Ciao 500** (€40), **Panda Van** (€90), **Golfetta GT** (€160), **Furia RS** (€250). Ogni scheda mostra colore, prezzo, velocità massima, accelerazione, sterzo e resistenza.
- Compra l'auto: esce nel parcheggio. Avvicinati e premi `E` per **salire**; premi `E` da fermo (o quasi) per **scendere**. L'auto resta dove la lasci.
- **Guida arcade**: `W` accelera, `S` frena e in seguito va in retro, `A`/`D` sterzano, `Spazio` è il **freno a mano** (la coda scivola: deriva). La resistenza riduce la perdita di velocità negli urti.
- **Auto 3D**: carrozzeria del colore scelto, abitacolo con vetri, 4 ruote che girano e sterzano, fari accesi e **luci stop** che si accendono frenando o col freno a mano.
- **Telecamera**: in auto si allontana e alza con la velocità, guarda avanti nella direzione di marcia e allarga il campo visivo; vibra negli urti.
- **Clacson** con `H` (o pulsante touch): i passanti vicini scappano. Investire un passante lo stende; investire un poliziotto porta l'attenzione della polizia al massimo.
- In auto non puoi entrare in casa o a scuola, né usare lo shop: prima scendi.

### 3D · ElettroPiù e smartphone

- Sul lato sud della mappa (a ovest) c'è il negozio di elettronica **ElettroPiù**, con vetrina, insegna luminosa ed etichetta sopra il tetto. Avvicinati e premi `E` per aprire la scheda prodotto.
- Lo **Smartphone** costa **€100**. Se non hai abbastanza soldi il pulsante lo dice («Ti servono €…») e l'acquisto viene rifiutato con suono e scossone. Se lo hai già, non puoi comprarne un secondo.
- Dopo l'acquisto: scatola che si apre, telefono che si accende (boot), schermata di blocco con «Tocca per sbloccare» e home screen con orologio, batteria e icone.
- Lo smartphone va nello zaino (1 slot). Scegli il suo slot con `1`–`5` e aprilo con `Q` (o con il tasto grande **Azione** su mobile).
- App incluse: **Fotocamera** (anteprima simulata e scatto, con flash), **Galleria** (foto scattate, con vista grande), **Note** (si salva mentre scrivi), **Mappe** (mappa della città con la tua posizione e i negozi), **Musica** (3 brani sintetici con play/stop).
- Pulsanti: **‹ Indietro** in ogni app, tondo sotto lo schermo per tornare alla home, **Chiudi ✕** (anche `Esc`/`P`) per riporre il telefono.

### 3D · Il tizio losco: armi e munizioni

- Nell'**angolo nascosto a sud-ovest** della mappa (dietro l'ElettroPiù, vicino a cassonetto, casse e tenda) c'è il **Tizio losco** (etichetta «Tizio losco · armi e colpi · premi E», punto arancione sul radar e sulle Mappe del telefono). Solo in Open World: avvicinati e premi `E` per aprire il suo menu.
- **Catalogo e prezzi**: **Pistola 9mm** €30 (caricatore 6, riserva inclusa 6), **Revolver .38** €45 (caricatore 5, riserva inclusa 5), **Fucile compatto** €65 (caricatore 4, riserva inclusa 4). Ogni arma si compra una sola volta (1 slot) e non si può posare a terra.
- **Munizioni solo dal tizio losco**: pacchetti da 6 colpi pistola €6, 5 colpi revolver €8, 4 colpi fucile €10. Il tizio ha solo **3 pacchetti per arma** (poi «Esaurito»). Limiti riserva: pistola 18, revolver 15, fucile 12. Nessun altro negozio, passante o drop dà colpi.
- **HUD e zaino**: quando selezioni un'arma, in alto a sinistra compare il riquadro con **Caricatore** e **Riserva**; lo slot della barra mostra `caricatore/riserva` e la riga HUD dello zaino elenca le armi possedute. Il menu del tizio mostra caricatore e riserva di ogni arma.
- **Sparo**: con l'arma selezionata (`1`–`5`) premi `Q` o `LMB` (o il tasto grande Azione su touch). Pino mira avanti: il colpo colpisce il passante più vicino nel cono di tiro se la linea è libera (i muri fermano il colpo). Ogni sparo consuma 1 colpo, con rinculo, lampo, tracciante, luce e suono sintetizzato (pistola, revolver e fucile hanno suoni diversi).
- **Ricarica**: premi `R` (con l'arma selezionata). A caricatore vuoto si sente il clic e compare l'avviso; se la riserva è 0 bisogna tornare dal tizio losco.
- **Colpo letale**: ogni colpo a segno **elimina subito** il passante (nessun colpo di grazia, niente soldi). Il corpo resta a terra 40 secondi con l'etichetta «💀 eliminato», i passanti vicini scappano e gli spari avvisano la polizia (inseguimento se un poliziotto è abbastanza vicino).
- Controlli aggiornati anche sui pulsanti touch (`Q` diventa «Spara», `R` «Ricarica») e nel tasto Azione. Dentro casa o a scuola non si spara.

### 3D · Salvataggio Open World

- L'Open World salva da solo i progressi nel browser (`localStorage`, chiave `spaccio_openworld_save_v1`). Il salvataggio è un unico oggetto JSON con: soldi, vita, attenzione della polizia, eliminazioni, tempo, posizione e rotazione di Pino, inventario a 5 slot (e-cig con tiri residui, smartphone, armi con caricatore e riserva), scorte del tizio losco, oggetti posati a terra, auto comprata e sua posizione, foto/note/brano del telefono, armadio di casa.
- **Autosalvataggio**: dopo ogni azione importante (acquisto, tiro di e-cig, fumo, sparo, ricarica, cambio slot, posa/raccolta, vendita, ingresso/uscita da casa, scuola e auto, letto, frigo, armadio, foto e note del telefono), ogni 10 secondi mentre giochi e prima di chiudere la pagina (`beforeunload`/`pagehide`).
- **Caricamento automatico**: quando premi «3D · Open World» il gioco carica l'ultimo salvataggio e mostra il toast «Salvataggio caricato». Se il salvataggio è corrotto o di una versione vecchia, viene eliminato e parte una nuova partita con un avviso.
- **Menu Pausa** (`P` o `Esc`): riquadro «Salvataggio Open World» con **Salva ora**, **Esporta backup (.json)**, **Importa backup (.json)** e **Nuova partita / Reset dati** (chiede conferma con un secondo clic).
- Se salvi mentre sei in casa o a scuola, al caricamento Pino ricompare fuori dalla porta. Se salvi in auto, al caricamento l'auto resta dov'era e Pino è sceso accanto. I traguardi e i record restano in `spaccio_meta_v2` e non vengono azzerati dal reset dell'Open World.

### 3D · Scuola

Nel cortile, davanti alla porta d'ingresso dell'edificio scolastico, compare l'etichetta **SCUOLA**. Avvicinati alla porta e premi `E` per entrare (in Storia e in Open World).

Dentro è un'ala grande con un **corridoio** centrale, armadietti e cartelli con i nomi delle stanze:

- **5 aule** (1ª A, 2ª A, 3ª A a nord; 4ª A, 5ª A a sud). Ogni aula ha lavagna, cattedra, **professore** (con etichetta e materia: italiano, matematica, storia, scienze, inglese), **4 alunni** seduti ai banchi e quaderni sul banco.
- **2 bagni** (Bagno 1 e Bagno 2) con lavandini, specchio, due cabine wc e **2 ragazzi** fermi in ciascuno. In Open World, se hai almeno una canna nello zaino, avvicinati a un ragazzo e premi `E` per vendergliela (€12–21, più €5 se è generoso ★): il ragazzo esce nel corridoio e torna dopo un po' con una nuova offerta.
- Le porte del corridoio sono varchi: entra nelle aule e nei bagni per vedere chi c'è. In alto compare il nome della stanza dove sei.
- Per uscire torna alla porta dell'ingresso (muro est del corridoio) e premi `E`: torni in cortile.
- In terza persona la telecamera guarda dall'alto (il soffitto è nascosto); in prima persona vedi l'aula con i tuoi occhi, soffitto compreso. La polizia non entra: come per la casa, entrare azzera l'attenzione.

### 3D · Storia — prima compra, poi vendi

1. **Capitolo 1 · Compra**: Pino parte vicino al parco con €20. Raggiungi **Omar**, il fornitore vicino alla panchina (ha l'etichetta sopra la testa) e premi `E`.
2. Parte una breve scena cinematografica: Omar apre il borsone, tira fuori una **bustina trasparente con le cime verdi**, Pino gli allunga i **€20** e riceve la merce. Dopo lo scambio hai **€0 e 6 bustine**.
3. **Capitolo 2 · Vendi**: vai verso la scuola, entra dal cancello aperto tra i due pilastri e raggiungi i clienti nel cortile. Ognuno offre tra **€17 e €21**.
4. Vicino a un cliente premi `E`: una breve scena mostra bustina e banconota che cambiano mano, il cliente se ne va e ne arriva un altro.
5. Dopo 6 vendite hai almeno **€102**: la gita è pagata.

In 3D Storia non ci sono professori: è una modalità rilassata, senza inseguimenti. I clienti aspettano il loro turno e non se ne vanno se li fai aspettare. Come in 2D, le vendite ravvicinate entro 12 secondi formano una **serie** con un piccolo bonus, e ogni tanto arriva un cliente **generoso** (etichetta dorata con ★) che offre €5 in più. Le partite 3D Storia sbloccano 4 traguardi dedicati.

### 3D · Open World — spaccia, rolla, fuma, pugni, polizia

Giri libero per strada, parco e cortile senza obblighi né fine partita: l'obiettivo è riempire il portafoglio.

- **Erba e canne**: avvicinati a **Omar** al parco e premi `E` per comprare una porzione d'erba (€6). Con l'erba in tasca premi `R` (fermo sul posto) oppure scegli lo slot dell'erba e premi `Q`: Pino tira fuori cartina ed erba e, con una breve **animazione di rolling**, prepara una canna che finisce nello zaino. Puoi tenerne fino a 6.
- **Fumare una canna**: con almeno una canna in tasca premi `G`. Pino si porta la canna alla bocca e per **22 secondi** è **sballato**: esce fumo, lo schermo si colora e ondeggia, la telecamera oscilla, i passanti offrono **€4 in più** per ogni canna, i colpi dei passanti fanno metà danno e la vita si rigenera più in fretta. In cambio, la **polizia ti nota** molto più in fretta se ti vede fumare. Una canna alla volta.
- **Shop 24H e sigarette**: sul marciapiede a destra c'è il **Shop 24H** con Nadia (etichetta «Shop 24H»). Avvicinati e premi `E` per aprire lo shop: **sigaretta** (€2), **pacchetto da 5** (€7), **energetica** (€5, +50 vita con `Q`). Gli acquisti vanno nello zaino a 5 slot. Puoi tenere fino a 8 sigarette e 5 energetiche. Premi `C` per fumare una sigaretta: per **9 secondi** esce fumo, lo schermo si scurisce, Pino recupera **10 di vita** e i passanti arrabbiati entro 6 metri si calmano.
- **Vendere**: i passanti camminano lungo il marciapiede e nel cortile, e nei bagni della scuola ci sono 4 ragazzi ad aspettare. Con almeno una canna nello zaino, avvicinati a uno di loro e premi `E`: l'etichetta mostra la sua offerta (€13–22 per i passanti, €12–21 per i ragazzi, più il bonus se è **generoso** con la stellina ★).
- **Pugni**: premi `F` per tirare un pugno al passante che hai davanti. Ogni passante ha 3 punti vita: dopo il primo pugno si arrabbia, ti viene incontro e risponde; quando va **KO** lascia cadere €3–7 e gli altri scappano. Pino ha una barra **Vita**: se scende a zero perde fino a €12 e si risveglia al parco.
- **Polizia**: due poliziotti in divisa fanno la ronda (etichetta «Poliziotto»). La barra **Polizia** nell'HUD è la loro attenzione: sale se ti vedono **fumare una canna**, se ti vedono con erba o canne addosso da vicino, se **vendi** o **tiri pugni** vicino a loro. A «Inseguimento!» ti corrono dietro; se ti prendono ricevi una **multa** (€8–15), ti sequestrano erba e canne e torni al parco. Se li semini l'attenzione scende e tornano in ronda.
- I comandi sono sempre visibili in basso (su touch sono anche pulsanti: `E Azione`, `R Rolla`, `F Pugno`, `G Fuma canna`, `C Sigaretta`). L'HUD mostra portafoglio, vita, attenzione della polizia, canne pronte, erba e sigarette.
- L'Open World sblocca i traguardi «Roller provetto», «Rissa in strada», «Fumo in libertà» (prima canna fumata), «Spesa veloce» (primo acquisto allo shop) e «Seminati» (semina la polizia dopo un inseguimento).

## Multiplayer (3D Open World)

Il multiplayer è solo per il **3D Open World**: stanza da 2 a 8 giocatori, sincronizzazione di posizione, zona (strada, scuola, casa) e veicolo.

> In breve: **uno** crea la stanza e manda il codice, l'**altro** scrive nome e codice. Tutti aprono lo stesso link: nessun indirizzo da configurare.

### Prima di tutto: serve un server acceso

Il gioco è una pagina web, ma le stanze le tiene un piccolo server Node (`server/index.js`). Senza server acceso la lobby dice «Non connesso» e non si crea niente.

**Se il server gira sul tuo PC (stessa Wi-Fi, la strada più semplice):**

1. Apri la cartella del gioco in Esplora file (`C:\Users\miche\Desktop\game nathan - Copia`).
2. Clicca nella barra dell'indirizzo in alto, scrivi `cmd` e premi Invio: si apre il terminale già in quella cartella.
3. Scrivi questi comandi uno alla volta, premendo Invio dopo ognuno:

   ```bash
   cd server
   npm install
   npm start
   ```

   - `npm install` scarica la libreria `ws` (solo la prima volta; se la cartella `server/node_modules` c'è già puoi saltarlo).
   - `npm start` accende il server: compare una riga tipo `Server WebSocket in ascolto su :3000`.
4. **Lascia quella finestra aperta** mentre giocate: se la chiudi, le stanze spariscono.
5. Se `npm` non viene riconosciuto, installa Node.js da <https://nodejs.org> (versione LTS) e riapri il terminale.

**Se il server è online** (Render, Railway, Fly.io, Glitch…) non devi accendere niente: ti basta l'indirizzo `wss://...` che ti ha dato l'hosting.

### Passo per passo: giocare in due

**Chi apre per primo**

1. Apre il link del gioco (quello di GitHub Pages, sempre lo stesso) e preme **🌐 Multiplayer**.
2. Scrive il proprio nome e preme **Non hai un codice? Creane uno**.
3. Compare un codice di 5 caratteri, per esempio `K7Q2M`, e l'elenco dei giocatori con sé dentro.
4. Manda **solo il codice** all'amico.
5. Quando l'amico è nell'elenco, preme **Avvia 3D Open World**.

**Chi entra dopo**

1. Apre lo stesso link, **🌐 Multiplayer**.
2. Scrive il proprio nome e il codice ricevuto, poi **Entra nella stanza**.
3. Compare l'elenco dei giocatori: è nella stanza.
4. Preme **Avvia 3D Open World** (o aspetta che lo prema l'amico): il mondo parte e si vedono.

Nient'altro: nessun indirizzo, nessuna porta, nessun `?ws=` da scrivere. Il collegamento al server parte da solo quando si apre la lobby.

### Mettere il server online (Render, gratis)

Serve perché il link di GitHub Pages (`https://`) possa collegarsi: da una pagina cifrata il browser accetta solo un server `wss://`.

1. Carica il progetto su GitHub (la cartella `server/` deve essere nel repository).
2. Vai su <https://dashboard.render.com> → **New +** → **Blueprint** → scegli il repository.
   Render legge il file `render.yaml` che è già nel progetto e crea il servizio `spaccio-server`
   (cartella `server`, `npm install`, `npm start`, controllo di salute su `/health`).
   Se preferisci farlo a mano: **New + → Web Service**, *Root Directory* `server`,
   *Build Command* `npm install`, *Start Command* `npm start`.
3. Quando il servizio è **Live**, copia l'indirizzo mostrato in alto, per esempio
   `https://spaccio-server.onrender.com`.
4. Aprilo in `net.js`, riga 14, cambiando `https://` in `wss://`:

   ```js
   const PUBLIC_WS = 'wss://spaccio-server.onrender.com';
   ```

5. Ricarica `net.js` su GitHub Pages. Da questo momento il link del gioco è unico e chiunque
   scrive solo nome e codice.

**Piano free di Render:** il servizio si addormenta dopo 15 minuti senza traffico e riparte
alla prima richiesta (circa 30-50 secondi di attesa la prima volta). Per non farlo aspettare
agli amici, apri il link del gioco un minuto prima di giocare.

Per controllare che il server sia sveglio: apri `https://spaccio-server.onrender.com/health`
nel browser, deve rispondere `{"ok":true,...}`.

### Il link è sempre lo stesso

Il link del gioco è uno solo, quello di GitHub Pages, e lo apri sempre uguale: **chi gioca non tocca indirizzi, porte o `?ws=`**. Deve solo scrivere nome e codice.

Perché il link sappia a quale server collegarsi, l'indirizzo si imposta **una volta sola** da te, in `net.js` (riga 14):

```js
const PUBLIC_WS = 'wss://tuo-server.onrender.com';
```

- `PUBLIC_WS` compilato → tutti quelli che aprono il link di Pages si collegano a quel server.
- `PUBLIC_WS` vuoto (com'è adesso) → se il gioco è aperto da `https://` prova `wss://<stesso-dominio>:3000`; se è aperto in locale (`index.html`, `http://localhost:8000`) prova `ws://localhost:3000`, cioè il server acceso sul tuo PC.
- `?ws=` esiste ancora per le prove, ma non va più detto agli amici.

### Cosa si vede in partita

- L'HUD in alto mostra il codice della stanza e il numero di giocatori.
- Gli altri giocatori hanno il proprio nome sopra la testa, camminano e guidano come te; se sono in un'altra zona (scuola o casa) non li vedi finché non ci vai anche tu.
- Uscendo dal 3D la stanza resta aperta: rientrando nel mondo ritrovi gli altri. **Esci dalla stanza** nella lobby chiude la stanza.

### Se non funziona

| Cosa vedi | Cosa fare |
| --- | --- |
| «Non connesso» nella lobby | Il server non è acceso: apri il terminale e lancia `npm start` nella cartella `server`. |
| «Server non raggiungibile» | Il server multiplayer è spento o non configurato: accendilo (o controlla `PUBLIC_WS` in `net.js`) e riprova. |
| «Stanza non trovata» | Codice sbagliato (5 caratteri) o stanza chiusa: chi l'ha creata ha premuto «Esci dalla stanza» o ha spento il server. |
| Si entra ma non si vede l'altro | Siete in zone diverse (strada, scuola, casa): guardate l'HUD in alto, dice il codice stanza; tornate entrambi fuori, sulla strada. |
| L'amico non riesce ad aprire il link di Pages | La pagina è `https` e il server è `ws://`: usate `http://` o il file `index.html`, oppure mettete il server online con `wss://`. |

### Test automatico

```bash
node _net_smoke.js
```

Avvia da solo un server di prova sulla porta 3996, crea una stanza, fa entrare un secondo giocatore e verifica snapshot, interpolazione, zone, scambio e uscita. In `_net_smoke.log` deve comparire `NET CLIENT TESTS PASSED`.

## File

- `index.html` — struttura della pagina, HUD, schermate delle due modalità e comandi touch.
- `style.css` — grafica dell'interfaccia, animazioni e layout responsive.
- `meta.js` — 19 traguardi, record, difficoltà, nome del protagonista, armadio di casa e impostazioni (visuale in prima persona) salvati in `localStorage`.
- `game.js` — modalità 2D: mappa, personaggi, professori, obiettivi, campanella, logica di gioco, audio sintetizzato.
- `mode3d.js` — modalità 3D: scena Three.js, personaggi, cutscene dell'acquisto, vendite, Open World (passanti, rolling, pugni, fumo, Shop 24H, polizia), casa (esterno e interno: letto, armadio, frigo), scuola (interno grande: 5 aule con professori e alunni, 2 bagni, corridoio con armadietti), zaino a 5 slot con oggetti da posare a terra, visuale in prima persona, telecamera e HUD.
- `net.js` — client di rete del multiplayer (connessione WebSocket, stanze, snapshot interpolati).
- `server/index.js` — server WebSocket a stanze del multiplayer (`npm start` nella cartella `server/`).
- `render.yaml` — configurazione per mettere il server online su Render in un clic.
- `_net_smoke.js` — test automatico del multiplayer da riga di comando.
- `vendor/three.min.js` — Three.js r149 (UMD) incluso localmente.
- `FOTO PROTAGONISTA/FOTO PROTAGONISTA.jpg` — foto di riferimento per il look di Pino.
