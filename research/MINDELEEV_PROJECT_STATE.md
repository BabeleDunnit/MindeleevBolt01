# Mindeleev — Stato del progetto

**Documento canonico di continuità fra chat e sessioni di lavoro.**

- **Ultima revisione:** 9 dicembre 2026.
- **Posizione canonica:** `main/research/MINDELEEV_PROJECT_STATE.md`.
- **Codice sperimentale corrente:** [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), **non** `main`.
- **Funzione:** indice aggiornato di decisioni, implementazioni, verifiche e domande aperte. Non sostituisce le sessioni storiche, i test, il codice, né il [protocollo del Design Team](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/research/DESIGN_TEAM_PROTOCOLLO.md).

## 0. Come riprendere il lavoro in una nuova chat

Alla richiesta **«Riprendi Mindeleev dallo stato del progetto su GitHub»**:

1. Leggere **questo documento su `main`** e controllare la data dell'ultima revisione.
2. Leggere il [protocollo Design Team](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/research/DESIGN_TEAM_PROTOCOLLO.md), poi solo i documenti storici pertinenti al problema.
3. Identificare il **prototipo** e il **branch** interessati; verificare commit, codice e test attuali prima di proporre modifiche. `main` può essere meno aggiornato dei rami sperimentali.
4. Distinguere **decisione esplicita dell'autore**, **meccanica presente nel codice**, **risultato verificato**, **ipotesi aperta**. Una proposta non è una feature realizzata; una CI verde non è un playtest.
5. Concludere ogni sessione significativa aggiornando questa pagina con data, link ai commit, decisioni nuove, dubbi e test realmente svolti. Collegare la ricerca preesistente **senza duplicarla**.

**Precedenza:** il codice sul ramo corretto dice *cosa fa il software*; le ultime decisioni esplicite dell'autore dicono *cosa dovrebbe fare*. In caso di conflitto segnalare la discrepanza, non scambiare l'una per l'altra.

## 1. Identità e vincoli trasversali del progetto

Mindeleev esplora Polytroni (numeri polytronici, cinque gruppi platonici, periodi, palette/Chromatica, Shape-DNA e fenotipi) nel Mutatron, con topologie esagonali, trasformazioni, risonanza, fisica e sistemi audiovisivi. Coesistono **esperimenti diversi**, con regole volutamente differenti.

Orientamenti progettuali acquisiti nelle sessioni di ricerca:

- Il sistema deve offrire **causalità comprensibile**, scoperta, bellezza e possibilità di contemplare; evitare test di riflessi e missioni arbitrarie di raccolta.
- La simmetria è una risorsa estetica e sistemica, non una regola che obbliga ogni composizione a essere perfettamente simmetrica.
- ENERGY è il riferimento economico: non introdurre cicli che creano ricchezza illimitata senza fonte o vincolo dimostrabile.
- Distinguere **identità permanente**, **manifestazione/numero polytronico**, **posizione** e **viaggiatori anonimi**. Alcuni modelli storici assumono 72 individui nominati; non trasferire automaticamente ogni vincolo a ogni laboratorio.
- **Kaleidoscope/Resonance Playground, RC01 e MindeleevSpatial Unity sono linee differenti.** Non applicare modifiche all'una senza un mandato esplicito.

## 2. Mappa dei prototipi e dei riferimenti

| Sistema | Dove si trova | Stato alla revisione |
| --- | --- | --- |
| **Kaleidoscope Lab / Resonance Playground** | [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius) | **Prototipo attivo** delle ultime discussioni: Difficulty Analyzer, bilancio ENERGY, Dance, editor manifestazione |
| **Mindeleev RC02** | [`release-candidate/rc02-manifestation-trail`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/release-candidate/rc02-manifestation-trail) | Nuova linea giocabile: singolo Polytrone, deposito/recupero di manifestazioni, nessuna ENERGY per ora |
| **Mindeleev RC01** | [`release-candidate/rc01-mobile-board`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/release-candidate/rc01-mobile-board) | Linea distinta di boardplay, controlli touch e fisica; non confondere con il prototipo di risonanza |
| **MindeleevSpatial (Unity)** | [Repository Unity](https://github.com/BabeleDunnit/MindeleevSpatial) | Fonte storica per il concetto originale di Dance e le sperimentazioni fisiche |
| **Altri esperimenti** | Rami `experiments/*` e [ricerca storica](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius/research) | Studi e prototipi autonomi; non assumerli come versione corrente |

**Apri il prototipo attivo:** [Kaleidoscope — Resonance Playground](https://babeledunnit.github.io/MindeleevBolt01/?experiment=kaleidoscope-lab&mode=resonance&radius=2&family=metatron&symmetry=D6&seed=0).

**Baseline codice controllata:** [`eff6b5454f520683900926fc13d18ded5374b32a`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/eff6b5454f520683900926fc13d18ded5374b32a); [GitHub Actions 45646895632](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/45646895632) completata con successo il **25 novembre 2026** (TypeScript, test di regressione, build e deploy). **Non** è una verifica sperimentale dell'equilibrio energetico di lungo periodo.

## 3. Decisioni per il prototipo **Resonance Playground**

| Tema | Decisione dell'autore | Stato nel prototipo |
| --- | --- | --- |
| Affinità di gruppo | Usare **solo il gruppo effettivo del tile**, mai il gruppo duale | **Implementata** nel campo di risonanza |
| Polytroni Home ↔ Mutatron | **Nessun costo di acquisto**, nessun rimborso; i trasferimenti conservano l'energia intrinseca | **Implementata** |
| Evoluzione del Mutatron | **Nessun costo di evoluzione per ora**; eventuale costo legato al raggio è futuro e non deciso | **Implementata** come evolve gratuito |
| Polytron Dance | Dopo Evolve, cercare disposizione più simmetrica con ricompensa **invariata o lievemente inferiore**, senza fisica/animazione per ora | **Euristica corretta** per evitare stasi frequente, con fallback dichiarato; risultato energetico e playtest da misurare |
| Editor in plancia | Consentire modifica di **gruppo, periodo e numero polytronico** e aggiornare valutazione/capacità energetica | **Implementato** come editor sotto la plancia quando si seleziona un Polytrone; accessibilità visiva corretta, test manuale ancora richiesto |
| Screensaver energeticamente stabile | Bilancio medio per ciclo circa **zero**, non crescita indefinita | **Obiettivo aperto**, non dimostrato |
| Decadimento / memoria configurazionale | Considerarli solo dopo aver verificato se la Dance basta | **Ipotesi aperte**, non implementate |

**Situazione energetica esatta:** nella versione attuale `treasury` rappresenta la capacità ENERGY disponibile, `occupiedEnergy` l'energia intrinseca **impegnata** dai Polytroni sulla plancia. Entrata, uscita e spostamento non consumano ENERGY. La modifica diretta della manifestazione con l'editor cambia l'energia intrinseca e ricalcola l'impegno: è un'operazione **di test**, non una meccanica canonica di mutazione gratuita. La **presentazione di una commissione** può ancora aggiungere ENERGY alla `treasury`; il semplice `Evolve` non accredita. Questa asimmetria è parte del problema di accumulo da studiare.

**Dance attuale:** dopo l'evoluzione della richiesta, `polytronDance` esplora un campione deterministico di permutazioni/orbite e riutilizza le funzioni di risonanza condivise col Difficulty Analyzer. Conserva Seal/nome, numero, palette e somma delle energie dei Polytroni. **Cerca anzitutto** una variazione della **ricompensa teorica** tra `0` e `-1 E`, senza abbassare la simmetria misurata; esplora esaustivamente le collocazioni per uno/due Polytroni sulle plance piccole e usa ricerca campionata per plance più dense. Se il vincolo è impossibile da soddisfare, una modalità di ripiego privilegia comunque un movimento visibile, dichiarando esplicitamente che la previsione energetica è fuori obiettivo. Nessun movimento accredita ENERGY. **Non ne deriva** una dimostrazione di rendimento netto nullo dell'intero ciclo.

**Difficulty Analyzer:** euristico (ricerca greedy limitata), non ottimo matematico certificato. La portata di risonanza influisce sia sul valutatore sia sull'analisi. Distinguere la sua previsione dal bilancio energetico realmente accreditato.

**Codice e test da aprire prima di intervenire** (tutti nel ramo `experiment/kaleidoscope-radius`):

- [`src/experiments/KaleidoscopeLab.tsx`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/KaleidoscopeLab.tsx): richieste, configurazione, `Evolve`.
- [`src/experiments/ResonancePlayground.tsx`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/ResonancePlayground.tsx): plancia, editor, economia, trigger Dance.
- [`src/polytron/resonanceField.ts`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceField.ts): compatibilità, qualità, simmetria, ricompensa.
- [`src/polytron/resonanceDifficulty.ts`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceDifficulty.ts): solutore euristico e scenari di difficoltà.
- [`src/polytron/polytronDance.ts`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/polytronDance.ts): ricerca delle disposizione simmetriche.
- [`scripts/check-resonance-playground.mjs`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-resonance-playground.mjs): invarianti e regressioni.

## 4. Domande aperte / prossimo esperimento

**Priorità:** accertare se `Evolve + Dance` consente un funzionamento autonomo, gradevole e con bilancio ENERGY medio vicino a zero **senza introdurre subito decadimento o memoria**.

**Protocollo proposto, non ancora eseguito:**

1. Usare configurazioni iniziali replicabili con 2, 3, 6 e più Polytroni, più seed, raggi e portate.
2. Confrontare `Evolve` da solo, `Evolve + Dance` casuale e `Evolve + Dance` guidata da simmetria e resa.
3. Loggare per ciclo: `treasury`, energia impegnata, libera, ricompensa effettivamente accreditata, variazione della ricompensa teorica dopo Dance, simmetria, qualità, quantità di spostamenti, visite a stati già visti.
4. Distinguere cicli **con commissione presentata** da cicli **Evolve gratuito**.
5. Misurare deriva media/varianza e ripetitività visiva su sequenze lunghe; **solo dopo** confrontare memoria, decadimento e revisione del sistema di premi.

**Rischio progettuale:** massimizzare la simmetria o ridurre la ricompensa teorica **non** garantisce che l'economia del gioco rimanga in equilibrio. Evitare di confondere qualità estetica, punteggio di risonanza, ricompensa e profitto cumulativo.

### Correzione allineamento WebGL durante lo scroll mobile — 29 novembre 2026

**Segnalazione con screenshot su iPhone** (utente): nel Resonance Playground, muovendo verticalmente la pagina, i tile-indizio e i Polytroni rimanevano reciprocamente allineati **ma si separavano dagli esagoni SVG**, con offset variabile durante lo scroll. Si trattava di un problema di compositing/coordinate, **non** delle posizioni esagonali o delle regole della risonanza.

**Diagnosi nel codice:** il renderer globale [PolytronPeriodicLab.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/PolytronPeriodicLab.tsx) usava un canvas CSS fixed a 100vw × 100vh, ma dimensionava il drawing buffer con window.innerWidth × window.innerHeight e proiettava ogni rettangolo DOM riferendolo all'origine della finestra. Su mobile Safari la misura di 100vh, la visual viewport e innerHeight possono differire e variare durante l'apparizione delle barre del browser: il canvas compositato introduceva scala e traslazione spurie rispetto agli SVG/DOM.

**Modifica** nel ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), commit [61d0b58](https://github.com/BabeleDunnit/MindeleevBolt01/commit/61d0b5821b944025cd0e0ace2360accb750847ef):
- Nuovo helper puro [sharedWebglViewport.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/sharedWebglViewport.ts): la dimensione WebGL è la *dimensione reale misurata* del canvas; ogni rettangolo Polytron viene espresso **in coordinate locali del medesimo canvas**; Y è invertita per WebGL. I rettangoli completamente fuori canvas sono esclusi.
- La **viewport di proiezione conserva l'intero riquadro del Polytrone**; la sola **scissor** viene ritagliata per non stirare o spostare figure parzialmente visibili al margine quando si scorre.
- [check-kaleidoscope-lab.mjs](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-kaleidoscope-lab.mjs): regressioni automatiche su differenza 100vh/innerHeight, offset della barra browser, scorrimento verticale, resize, clipping superiore/inferiore/laterale.
- Nessun cambiamento a generatore artistico, geometria/coordinate esagonali, scoring, tre economie, Polytron Dance o ENERGY. **Verifica visiva sullo stesso browser iOS che presentava il difetto ancora necessaria**, indipendentemente da CI/browser desktop.

[Workflow Actions di controllo](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46255067389). La modifica vale per il **renderer condiviso**, quindi verificare regressioni anche nelle viste generatore, Explorer e Tavola Polytronica.

### Tre modelli economici selezionabili — esperimento del 27 novembre 2026

**Motivazione dell'autore:** le risposte degli Explorer non risultavano convincenti; tornare al valutatore già fondato su colore, gruppo, periodo, grafo e simmetrie. Il problema immediato è che una commissione qualunque può generare ricompensa >= 0, favorendo il clic ripetuto. Non alterare per ora generatore artistico, scorer di qualità, Polytron Dance, né introdurre costi di acquisto, di movimento, di evoluzione del Mutatron o upkeep. L'energia dei Polytroni deve rimanere conservativa.

**Implementazione** in [resonanceEconomyModels.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceEconomyModels.ts), nel ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius). Tre esiti alternativi della **sola presentazione** (qualità Q esistente, massimo storico M = ricompensa della qualità 100%, arrotondamento simmetrico al numero intero):

1. **Attuale** — ricompensa storica positiva o nulla, senza modifiche: resonanceReward(layout,Q).
2. **Soglia** — roundSigned(M*(Q-50)/100); sotto il **50%** il saldo perde energia, sopra ne guadagna. Il 50% è **soglia iniziale sperimentale**, non bilanciamento definitivo. Anche senza fare mosse, una configurazione ereditata con qualità sopra soglia può generare profitto.
3. **Miglioramento** — roundSigned(M*(Q-Q0)/100), dove **Q0 è la qualità della configurazione iniziale effettiva DOPO la Dance della nuova domanda**. Le manifestazioni e posizioni di partenza vengono congelate come snapshot; cambiando portata di risonanza, Q0 viene ricalcolata sulle stesse manifestazioni/posizioni con quella portata, prevenendo guadagno passivo. Senza azioni, l'esito è **0 E**; la riduzione di qualità può creare perdite.

**Vincolo conservativo sul saldo:** l'energia intrinseca di ogni Polytrone presente è **impegnata, non spesa**, anche dopo l'evoluzione e la Dance. Una presentazione con esito negativo può essere eseguita solo quando l'ENERGY **libera** (treasury meno energia impegnata) copre **interamente** la perdita. In caso contrario viene disabilitata e la UI comunica l'ammanco: il giocatore può migliorare la risposta o riportare Polytroni a Home; **nessun taglio silenzioso della penalità, nessun debito implicito, nessuna distruzione di energia intrinseca**. Evolve senza presentare resta gratuito. Le presentazioni sono singole per commissione.

**Interfaccia:** pannello nella sidebar **«Economia energetica»** con selettore modelli, valore Q0, esito teorico contemporaneo dei tre modelli, storico saldo per ogni commissione presentata; lo header e le anteprime mostrano variazioni con segno e condizioni di liquidità. **Comportamento originario del 27 novembre, SUPERATO il 30 novembre:** cambiare modello azzerava plancia, Home, saldo e storico; ora il selettore conserva integralmente la situazione per confrontare la **stessa risposta** nei tre modelli, senza nuove richieste. Il Difficulty Analyzer **non cambia solver**, ma le sue cinque strategie e frontiere mostrano l'esito dell'economia selezionata: sono **previsioni euristiche non ricalibrate** al modello.

**Regressioni:** modelli in più configurazioni e simmetrie, eredità post-Dance e variazione portata, segni opposti guadagno/perdita, assenza di profitto da inattività nel modello Miglioramento, identità del modello Attuale, energia riservata e impossibilità di saldi sotto l'impegno, UI e calcoli Analyzer. [CI/build/Pages](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46052332773) (verificare esito definitivo del workflow). Le tre economie sono **ipotesi in prova**, non una regola RC01; occorre osservare anche possibili strategie di sfruttamento come l'Evolve gratuito ripetuto e la presentazione opportunistica di commissioni favorevoli. Prossimo passo: test di deriva del saldo lungo sequenze, confronto per raggio, portata, densità, qualità e Dance, senza modificare il valutatore estetico prematuramente.

### RC02 v016 / Enumeration Lab v002 — 11 dicembre 2026

**Decisione dell'autore:** dieci periodi sono insufficienti per valutare la progressione. Tutte le enumerazioni hanno mapping biunivoco illimitato, quindi devono essere esplorabili come la tavola canonica. Il laboratorio ora apre 100 periodi (500 manifestazioni) e consente di estenderli fino al medesimo limite operativo del visualizzatore canonico, 2.000 periodi / 10.000 manifestazioni. La conversione BigInt numero/DNA rimane illimitata anche oltre il budget di visualizzazione. L'estensione impostata si conserva passando da un ordine all'altro o entrando/uscendo dal laboratorio; pulsanti rapidi 50/100/250/500/1000/2000. Il confronto delle quattro sequenze copre l'intero intervallo impostato con pagine da 25 periodi, ciascun periodo cliccabile per raggiungere le geometrie della tavola. Metriche progressivamente misurate per bande 1, 2–6, 7–20, 21–50, 51–100 e successive bande di 100: generati, classificati, multiclasse, media/massimo classi, media facce, equivalenze precedenti e verifiche incomplete. Le percentuali multiclasse sono riferite ai classificati, non al target non ancora generato. Palette e mapping invariati. B/C restano prefissi curati seguiti da shortlex canonico con skip: non sono un nuovo criterio di ordinamento estetico globale.

Test esteso a 100 periodi reali per ciascuna delle quattro alternative, 2.000 voci di catalogo complessive e verifica di preservazione delle righe iniziali durante l'estensione. Rimangono i test di 20.000 roundtrip e BigInt grandi. I limiti di render e verifica geometrica sono quelli già documentati; eventuali celle non misurabili sono segnalate. Commit [99ac5b9](https://github.com/BabeleDunnit/MindeleevBolt01/commit/99ac5b9f7e849fae9a0a89e2e1cd2a7c449d1294). Verifica CI/deploy tramite workflow RC02.

### RC02 v015 / Enumeration Lab v001 — 11 dicembre 2026

**Decisione dell'autore:** implementare il laboratorio sperimentale all'interno della tavola periodica prima di scegliere una nuova numerazione canonica. Pulsante Open Enumeration Lab; URL diretto `?experiment=polytron-periodic&enumeration=lab`, con `&order=hybrid` opzionale. Quattro ordini selezionabili: Current, A Linear (alfabeto riordinato t,e,p,k,g,x,c,b,s seguito dagli operatori rimanenti), B Chromatic (prefisso ∅,e,p,x,ak,ag,kk,gg,s,t), C Hybrid (∅,t,e,p,ak,ag,k,g,kk,gg). I prefissi B/C sono seguiti dallo shortlex canonico con esclusione delle parole già numerate; tutte le mappe sono biiettive, BigInt, cinque gruppi invariati, N+5 stesso gruppo. Il codec canonico politronicNumber.ts e le regole del gioco non sono modificati. La versione RC02 aumenta a 015 per la distribuzione.

Il laboratorio apre dieci periodi (la tavola canonica conserva 100 come default), presenta la matrice di confronto dei primi dieci periodi, statistiche multiclasse dei periodi 2–6, conteggio facce/vertici, renderer 3D e viste X/Y/Z originali, equivalenze e ShapeDNA ricalcolati nell'ordine selezionato. Lookup numero/DNA bidirezionale coerente con l'ordine; un nuovo worker a ogni cambio evita contaminazioni tra numerazioni. Palette Chromatica iniziale comune Ruber Kyanos (2,8), contrast mode; selezionabile come prima e mantenuta nei cambi d'ordine. Il link della tavola periodica pubblica alla radice è rediretto alla build RC02 aggiornata; gli altri laboratori restano sul rilascio precedente.

Verifiche: codec sperimentali, 20.000 roundtrip, BigInt oltre precisione Number, prime dieci righe e mesh effettive, conteggi multiclasse 9/15/25/25, riferimenti equivalenze, isolamento canonico e regressioni tavola/Chromatica/RC01/RC02. Prima CI fallita per replaceAll non disponibile nel target TypeScript; corretto con alfabeto letterale, aggiunto arresto del worker precedente prima del cambio. Commit [a6ded81](https://github.com/BabeleDunnit/MindeleevBolt01/commit/a6ded8173fb8d1788f65f07b4af879e9b926b662) e [a3f3610](https://github.com/BabeleDunnit/MindeleevBolt01/commit/a3f361090de060623eaa6d44186cc4aaf9945c5e). Verifica finale CI/deploy e playtest visuale da completare.

### RC02 v014 — difensore immutato a Home e studio enumerazione Conway — 11 dicembre 2026

**Decisione dell'autore:** il Polytrone catturato va a Home senza mutazioni: identità, numero esplicito, palette e intera Mindeleev Table invariati. L'attaccante mantiene la ricombinazione v013 e l'avanzamento N+5; nessuna regressione o incremento cromatico per il difensore. Test di uguaglianza completa del difensore prima/dopo eccetto cellKey, su gruppi e periodi diversi e stati raggiungibili. Aggiornati messaggi e inspector.

**Ricerca non ancora adottata:** anticipare periodi con più classi di facce (Chromatica assegna un campione di gradiente per classe geometrica, due classi rendono visibili entrambi gli endpoint). Mantenere anche mutazioni geometriche monocromatiche come kis/gyro se interessanti, posticipare dual e ridondanze iniziali senza eliminare DNA. Audit riproducibile `node scripts/explore-conway-order.mjs`: genera i cinque semi per ogni operatore singolo e 20 parole doppie selezionate, misura classi, numero facce, area relativa minima dei due endpoint e corrispondenza topologica coi semi. Il criterio topologico è un proxy, non prova di congruenza; la qualità estetica richiede revisione visiva. La numerazione canonica in politronicNumber.ts resta invariata finché non viene scelto un nuovo ordinamento reversibile. Conservare gruppi/periodi di cinque elementi, compatibilità N+5, biiezione BigInt e un solo codec condiviso tra gioco e tavola periodica.

Commit [95c4521](https://github.com/BabeleDunnit/MindeleevBolt01/commit/95c4521d623561183f1e7478414a3b820dd6e4b0), [CI](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/48808987858).

**Risultati audit v014 (CI riuscita, deploy riuscito):** 18.269 stati raggiungibili, 29.853 transizioni legali e 1.714 fusioni verificati nella ricerca limitata a quattro mosse da apertura standard e playtest. Le classi di facce nei cinque gruppi T/C/O/D/I sono: d=1/1/1/1/1; a=1/2/2/2/2; k,g=1/1/1/1/1; t,c,p,x=2/2/2/2/2; e,b=2/3/3/3/3; s,ak=3/3/3/3/3; ag=4/4/4/4/4; kk=2/2/2/2/2; gg=5/5/5/5/5. Minima quota di superficie di ciascuno dei primi due endpoint su tutti i semi: t 13%, p 31%, x 34%, e 37%, ak 24%, ag 17%, kk 34%, gg 21% (arrotondamenti percentuali). Sono proxy di leggibilità, non giudizi estetici. d e r hanno topologie presenti già nei semi per tutti i gruppi. Le riscritture del motore (e=aa, b=ta, dd=identità, ad=a, gd=g, aO=aC, aI=aD, gO=gC, gI=gD) impongono attenzione alle equivalenze, non tutte riconducibili al numero di classi o facce.

**Alternative di ricerca, non adottate:** A: shortlex con prefisso alfabetico t,e,p,k,g; B: e,p,x,ak,ag come prime cinque righe dopo i semi, quindi k/g più avanti; C: prefisso di periodi curato t,e,p,ak,ag,k,g,kk,gg (proposta preferita per alternare leggibilità, scoperta cromatica e ricchezza geometrica, da confrontare visivamente con B). Tutti i 25 elementi dei periodi 2–6 di B/C hanno almeno due classi contro 9/25 nella numerazione attuale. Una permutazione finita di parole seguita dall'enumerazione shortlex originale che salta le parole già usate mantiene la biiezione infinita; conservare ordine dei semi T,C,O,D,I e aritmetica N+5. Non modificare indiscriminatamente OPERATORS di mapping.ts: è anche parte del codec storico degli esagoni con palette. Nuovo codec polytronicNumber.ts condiviso dopo approvazione; eventuale migrazione dei riferimenti numerici e dei test. Nessuna decisione definitiva sulla nuova sequenza.

### RC02 v013 — nascita diagonale e ricombinazione cromatica — 10 dicembre 2026

**Decisione dell'autore:** al nucleo nascono solo Polytroni con palette sulla diagonale della matrice Chromatica; la presa mantiene il primario dell'attaccante e acquisisce il secondario del difensore, introducendo le palette non diagonali attraverso il gioco. I dodici abbinamenti canonici sono quelli con riga uguale a colonna, corrispondenti alle famiglie cromatiche accoppiate nel catalogo. Si mantiene il primario iniziale Ruber, quindi #1 nasce Ruber Erythros (2,2), #2 Fulvus Pyrrhos (3,3), e così via ciclicamente; le 72 identità percorrono sei volte la diagonale. Tutte le cinque manifestazioni iniziali del singolo Polytrone hanno la medesima palette di nascita.

La presa rimane consentita per uguaglianza del numero esplicito, indipendentemente dalla palette. L'attaccante acquisisce (N+5, riga attaccante, colonna difensore prima della cattura); conserva le manifestazioni precedenti nel set. Il difensore mantiene le regole v012: regressione di periodo con minimo 1, incremento della propria palette primaria-first e trasferimento a Home. I tile, la semina, la raccolta, le identità e il nucleo rimangono invariati. In tre mosse l'apertura standard può generare N=7 Ruber Pyrrhos da due N=2 Ruber Erythros e Fulvus Pyrrhos.

Test: ciclicità dei 72 Seal, nascita diagonale, prima presa dall'apertura standard, ricombinazione di tutti i 144 abbinamenti possibili a partire da coppie diagonali compatibili in fixture; non costituisce una prova che tutte le palette siano raggiungibili in una singola partita con 72 identità. Commit [08e829b](https://github.com/BabeleDunnit/MindeleevBolt01/commit/08e829bae28da5e1948400ada2cdec49aec82200). Verifica CI/deploy tramite workflow RC02.

### RC02 v012 — presa per corrispondenza del numero polytronico — 10 dicembre 2026

**Decisione dell'autore:** la presa/fusione richiede soltanto lo stesso numero polytronico delle manifestazioni esplicite attuali, anche se le palette differiscono. Questo sostituisce il vincolo cromatico delle versioni v006–v011 e risolve il blocco della prima fusione introdotto dalle palette di nascita distinte. L'attaccante mantiene la propria palette e avanza di un periodo; il difensore regredisce di un periodo (minimo primo periodo), incrementa la propria palette nell'enumerazione primaria-first e rimane a Home. Invariati set personali distinti per numero e palette, tile sottostanti, adiacenza e divieto di coinvolgere il nucleo. Il playtest opzionale usa ora le palette di nascita distinte.

Test dell'apertura standard: uscita di #1 e #2 in celle adiacenti, entrambi N=2 con palette diverse; terza mossa, presa di #1 su #2, N=7 per #1 e #2 a Home con N=2 e palette incrementata. Test di cattura con differenze primarie/secondarie, tutti i gruppi, periodi 1–3, rifiuto di numeri diversi, wrap-around e conservazione delle identità. Commit [0a7fed6](https://github.com/BabeleDunnit/MindeleevBolt01/commit/0a7fed6b9c87752e51dc1e8e366fa3a111664b4e). Verifica CI/deploy tramite workflow RC02.

### RC02 v011 — presa a Home e palette della sorgente — 10 dicembre 2026

**Decisioni dell'autore:** sostituire lo scambio di posizione della fusione con una presa che manda il difensore a Home, senza possibilità di ritorno per ora. Ogni nuovo Polytrone al nucleo riceve una palette successiva, con il primario che varia più rapidamente del secondario.

**Implementazione:** l'attaccante occupa la destinazione e avanza di un periodo; il difensore regredisce (minimo primo periodo), incrementa la palette e passa nell'insieme Home, con identità e tavola personale preservate. I tile nelle celle di origine e arrivo restano invariati. La fisica della presa riusa la collisione e il moto verso Home di RC01; al completamento della mossa il difensore esce dalla scena della plancia e rimane nel roster Home, consultabile dal pulsante HOME con conteggio, identità, manifestazione e palette della tavola. Nessun movimento da Home. I nuovi Seal sono numerati sul totale delle identità già introdotte, incluse quelle a Home; dopo la partenza di #72 il nucleo resta vuoto. Le cinque manifestazioni iniziali di ogni Seal condividono la propria palette di nascita. #1 conserva la palette precedente (riga 2, colonna 4, indici da zero); l'enumerazione locale RC02 avanza prima la riga primaria e poi la colonna secondaria, con wrap-around sulle 144 combinazioni. La stessa enumerazione si applica al difensore; le altre modalità non cambiano.

**Limite strategico da risolvere:** la fusione continua a richiedere numero e palette identici. Nell'apertura normale ciascuno dei 72 Seal riceve una palette distinta; ogni coppia numero/palette iniziale esiste in una sola tavola. Semina e raccolta trasferiscono la manifestazione senza duplicarla, quindi non possono generare la prima fusione. Il setup opzionale `setup=fusion` conserva due forme 3 con palette identica per provare la nuova presa. Non si introduce una nuova regola di compatibilità senza approvazione dell'autore.

Commit [29b7b93](https://github.com/BabeleDunnit/MindeleevBolt01/commit/29b7b93ce45e629cc69cc32c9967df1467fcc12d). Test e deploy via workflow RC02; verifica visiva della presa su mobile ancora necessaria.

### RC02 v010 — etichette simmetriche nel riepilogo — 9 dicembre 2026

Il riepilogo della cella mostra `Polytron: #<uniqueId> - <uniqueName>, N: <numero polytronico attuale>` e, su una riga separata, `Tile: N: <numero polytronico del tile>`, omettendo ciascun occupante assente. Nessuna altra modifica. Commit [cfef3d5](https://github.com/BabeleDunnit/MindeleevBolt01/commit/cfef3d500173e5a2928285ca208e27a1659d1060).

### RC02 v009 — riepilogo sintetico della cella — 9 dicembre 2026

Il pannello della cella selezionata sotto la plancia mostra su righe indipendenti, soltanto se presenti, `<nome univoco Polytrone>: #<Seal> - N: <numero polytronico attuale>` e `Tile: N: <numero polytronico del tile>`. Per una cella senza occupanti resta la dicitura Empty cell. Il nome proviene dal repertorio canonico delle identità tramite pawnName; l'ID non è il numero della manifestazione. Nessuna modifica alle regole o all'inspector esteso. Il testo può andare a capo su viewport stretti senza comprimere il pulsante Info.

Commit [0c0b138](https://github.com/BabeleDunnit/MindeleevBolt01/commit/0c0b1385c6e3e022fd427c919e3ce5859f7ff7bf). Verifica CI e deploy tramite workflow del ramo RC02.

### RC02 v008 — inspector separato e preview temporanea delle manifestazioni — 9 dicembre 2026

**Richiesta dell'autore:** mostrare separatamente i dati del tile e del Polytrone nella cella (numero polytronico, palette), l'identità immutabile con #Seal e nome, swatch cromatici più grandi e rollover per visualizzare temporaneamente la manifestazione scelta.

**Implementazione:** schede distinte per occupante vivente e tile neutrale, anche quando coesistono; ciascuna riporta numero, gruppo, periodo, DNA e nome/gradiente della palette effettiva. Le informazioni non cambiano al variare della preview. Identità via pawnIdentity (#Seal - nome). Swatch dell'inspector con gradiente alto almeno 62 px e strip compatta più larga. Un unico canvas 3D persistente nella testata sticky dell'inspector mostra forma e palette in rollover (mouse), focus da tastiera o tap (touch: seconda pressione o Current per tornare alla forma effettiva). Il rollover termina all'uscita del puntatore, ripristinando la preview eventualmente selezionata o il modello corrente. La preview del tile si sceglie separatamente. Nessuna modifica allo stato di gioco o alle regole v006. Test di presenza dei controlli, regressioni delle regole e TypeScript in CI; verifica visiva e gesture reali ancora da fare sul dispositivo.

Commit [97d173a](https://github.com/BabeleDunnit/MindeleevBolt01/commit/97d173a5efd6f4d10192d99697c92647e9567a74), [workflow RC02](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/48334352627). Verificare esito deploy.

### RC02 v007 — leggibilità dei Polytroni e orientamento radiale dei tile — 9 dicembre 2026

**Richiesta dell'autore:** rendere immediatamente distinguibili i Polytroni viventi dai tile depositati, recuperando il linguaggio visivo del generatore artistico. I Polytroni ruotano lentamente (0,32 rad/s) con inclinazione di 8°, agendo sul solo nodo visuale interno senza interferire con la posizione e la rotazione fisica Rapier. La rotazione idle si ferma durante le mosse; se il sistema richiede movimento ridotto resta la sola inclinazione. I tile sono immobili, piatti e orientati radialmente rispetto al nucleo: la cella ruotata di 60° in senso orario produce una rotazione del tile di −60°, coerente con la convenzione C6 del generatore; le due orbite del secondo anello hanno fase relativa di 30°. Nessun cambiamento alle regole v006, alle palette o alle dimensioni.

Test matematici per tutti i 18 siti non nucleari e regressioni sull'aggiornamento separato della geometria vivente e dei tile. Commit [75b6077](https://github.com/BabeleDunnit/MindeleevBolt01/commit/75b60774c466dd15a0bf4d003977feac74a9779d). Verificare CI, deploy e resa visiva sul dispositivo.

### RC02 v006 — fusione di manifestazioni identiche — 9 dicembre 2026

**Decisione dell'autore:** sostituire il vincolo v005 con l'identità della manifestazione esplicita attuale: stesso numero polytronico **e** stessa palette (riga e colonna). L'attaccante avanza di un periodo mantenendo gruppo e palette; il difensore regredisce di un periodo mantenendo il gruppo e incrementa la palette nella enumerazione Chromatica, con wrap-around. Scambio di identità, divieto di coinvolgere il nucleo, set personali e tile sottostanti invariati.

**Confine adottato:** al primo periodo il difensore mantiene il numero e cambia comunque palette. Questo rende la prima fusione accessibile senza nuove forme preassegnate. Esempio verificato dal test: #1 dal nucleo a (1,0), #2 dal nucleo a (0,1), entrambi forma 2 e palette iniziale; #1 attacca #2, ottiene forma 7, #2 rimane forma 2 con palette successiva. Le nuove forme entrano nei set senza duplicati. La stessa regola vale ai periodi superiori, dove il difensore regredisce effettivamente. Il setup opzionale fusion ora parte da due forme 3 identiche. Il test copre i cinque gruppi, periodi 1–3, rifiuto di numeri o palette differenti, wrap-around, apertura normale, identità e set. La raggiungibilità di tutte le forme e la qualità strategica restano da verificare.

Commit [136c369](https://github.com/BabeleDunnit/MindeleevBolt01/commit/136c369af1d69764968c1e6b96d8d0c56750059d). Verificare CI e deploy.

### RC02 v005 — fusione per gruppi e periodi contigui — 9 dicembre 2026

**Decisione dell'autore:** sostituire la somma/differenza dei numeri polytronici con una transizione verticale nella Tavola Periodica. La fusione è consentita soltanto fra manifestazioni esplicite attuali dello stesso gruppo e di periodi contigui. L'attaccante avanza di un periodo (+5), il difensore regredisce di un periodo (−5) e avanza di una palette nell'enumerazione Chromatica, con wrap-around. Scambio di identità, set delle manifestazioni, tile sottostanti e divieto del nucleo invariati.

**Limite inferiore adottato:** un difensore al primo periodo non può regredire e quindi la mossa è vietata. Ai periodi superiori sono ammesse entrambe le direzioni di attacco se i periodi sono contigui. La palette dell'attaccante resta invariata. Le nuove manifestazioni sono registrate come set, conservando quelle già possedute.

**Conseguenza da risolvere nel design:** l'apertura normale (tutte le tavole iniziali 1–5) non può generare una prima fusione: semina e riassorbimento non introducono periodi nuovi. Inoltre, con il vincolo sul difensore al primo periodo, un repertorio limitato ai primi due periodi non può ancora generare il terzo. Non si introduce una nuova regola di progressione senza approvazione. Per verificare la fusione, disponibile un avvio esplicito separato con [setup=fusion](https://babeledunnit.github.io/MindeleevBolt01/rc02/?experiment=mindeleev-rc02&v=005&setup=fusion): due identità in celle adiacenti, forme 3 e 8, e sorgente pronta al centro. Reset mantiene il setup scelto. L'apertura normale resta invariata.

Motore e anteprima drag validano la stessa regola. Test per tutti e cinque i gruppi, periodi non contigui, gruppi differenti, confine del primo periodo, entrambe le direzioni compatibili nei periodi superiori, conservazione delle identità, set cromatici, wrap-around palette e ricerca di stati raggiungibili. Commit [7ef76ad](https://github.com/BabeleDunnit/MindeleevBolt01/commit/7ef76ad718d4ffd1b24e44ade2b74b142f18edc3), [workflow RC02](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/48325389907). Verificare esito CI e deploy.

### RC02 v004 — set cromatici e fusione aritmetica — 9 dicembre 2026

**Decisioni dell'autore:** le Mindeleev Table sono set di manifestazioni distinte per tripla (numero polytronico, riga palette, colonna palette), non multiset. La presa/fusione scambia le posizioni delle identità permanenti, trasforma l'attaccante nella somma dei numeri e il difensore nella differenza con minimo 1; il difensore avanza di una palette nell'enumerazione completa (wrap-around). L'inspector mostra rettangoli allungati con numero e gradiente.

**Implementazione:** differenza assoluta con minimo 1. Attaccante mantiene la palette; difensore avanza nella enumerazione row-major già definita da ALL_GRADIENTS (prima colonna, poi riga, 144 combinazioni). Le nuove forme vengono inserite nel set senza cancellare quelle precedenti. Il riassorbimento di un tile identico a una forma già posseduta elimina il tile e rende corrente la forma senza creare duplicati. La fusione non tocca i tile sottostanti e ha priorità sul riassorbimento; è vietata anche dal nucleo, poiché lo scambio porterebbe il difensore nel nucleo riservato alla sorgente. La protezione dell'ultima forma si applica solo alla semina. La conservazione del numero di token della v003 è sostituita da validazione di unicità, palette e identità, poiché la fusione scopre nuove forme e il riassorbimento può unificare duplicati.

Animazione di scambio lungo archi speculari dopo drop, geometrie nuove al termine; Rapier invariato per semina e raccolta. Preview viola per fusione; swatch con nomi palette e numero sia nella tavola compatta sia nell'inspector, con selezione distinta per tripla. Nessuna ENERGY. Somme limitate al range di interi esatti JavaScript; verificare la resa delle geometrie di numeri elevati e l'usabilità mobile nel playtest.

Commit [c6317d8](https://github.com/BabeleDunnit/MindeleevBolt01/commit/c6317d8694bd61a977036137e20650d967af49c8), [workflow RC02](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/48312796526). Test su collisioni di set, palette con stesso numero, wrap-around, scambio, sorgente e mosse raggiungibili. Verificare esito CI e deploy.

### RC02 v003 — nucleo sorgente, identità multiple e tile neutrali — 9 dicembre 2026

**Decisioni dell'autore:** ridurre le dimensioni dei tile che sbordavano dalle celle; vietare il deposito dell'ultima manifestazione (resta consentito il recupero); rendere sempre disponibile nel nucleo il prossimo Polytrone con identità immutabile progressiva e tavola iniziale 1–5, manifestazione 1; qualsiasi Polytrone può recuperare qualsiasi tile, indipendentemente da chi lo ha depositato. Nessun ritorno al nucleo, nessuna ENERGY.

**Implementazione v003:** stato con una collezione di Polytroni e tavole personali separate, nuovo Seal al nucleo dopo ogni partenza completata. Le celle con un altro Polytrone vivente sono bloccate (nessuna presa o sovrapposizione di individui). I tile sono neutrali, senza proprietario. Le manifestazioni sono token trasferibili: recuperare una forma già presente aggiunge una seconda copia; la semina rimuove una sola copia. L'ordine crescente resta ciclico, e la forma successiva può coincidere col numero appena depositato se ne esiste un'altra copia. Conservazione globale: cinque token per ciascun Seal introdotto, incluso quello pronto al centro; nessuna duplicazione al di fuori della nuova introduzione. Etichette #Seal distinte dai numeri delle forme sui tile. Tile da .88 a .72 del raggio della cella, fondino da .92 a .86; inspector, selezione, drag&drop e fisica adattati alla pluralità di individui, tavola personale scorrevole.

Commit [b695dd0](https://github.com/BabeleDunnit/MindeleevBolt01/commit/b695dd0285dbaf6b783b820d6bd09f3849b5e95a), [workflow RC02](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/48308703176). Verificare il deploy e la resa visiva su mobile. Le nuove regole sostituiscono le corrispondenti regole v002.

### RC02 v002 — semina all'arrivo e riassorbimento — 9 dicembre 2026

**Correzione approvata dall'autore, sostituisce le regole v001:** un Polytrone al nucleo con cinque manifestazioni (1–5, primo periodo, forma corrente 1/tetraedro). Verso cella vuota deposita la propria forma **nella destinazione**, si sovrappone al tile, perde la forma dalla Mindeleev Table e assume la successiva disponibile in ordine crescente. Verso una cella con tile, lo riassorbe e assume la sua forma, senza depositarne un altro. La partenza non altera mai il tile eventualmente sottostante. Non può rientrare nel nucleo. Dopo il deposito dell'ultima forma, la tavola è vuota e ogni mossa è vietata; l'identità resta visibile con un marcatore neutro (0 è un sentinel interno, non una forma polytronica). Per il caso di recupero della forma più alta con altre forme inferiori ancora disponibili, la v002 assume la prima forma rimasta in ordine ciclico: scelta implementativa da confermare nel playtest.

Invariante: cinque manifestazioni distinte fra tavola e tile, con sovrapposizione ammessa. Tile ingranditi da .56 a .88 del raggio della cella, fondino cromatico esagonale, numero visibile; inspector distinto per il Polytrone e il tile sottostante. Nessuna ENERGY. Codice e test in [commit b54ec07](https://github.com/BabeleDunnit/MindeleevBolt01/commit/b54ec07ca74475e51dcf269c5d303e70de01cedd). Pubblicazione subordinata al [workflow RC02](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/48297123855).

### RC02 — traccia delle manifestazioni, ispirazione Mancala — 8 dicembre 2026

**Mandato dell'autore:** nuova Release Candidate giocabile, non un laboratorio. Derivata direttamente da RC01 (base `d8d9a3127bca7537ccbc8b9d5eac2cde0a836912`), senza modificare le regole RC01 o quelle dei laboratori. [Ramo RC02](https://github.com/BabeleDunnit/MindeleevBolt01/tree/release-candidate/rc02-manifestation-trail).

- Mutatron di raggio 2 (19 celle, nucleo + anelli da 6 e 12); identico ingombro orizzontale rispetto al board RC01 nello stesso stage, centro preservato. Tutte le celle inizialmente vuote eccetto un unico Polytrone nominato (Seal 1), al centro. La sua Mindeleev Table personale contiene le manifestazioni 1–6, corrente 6; palette iniziale RC01 (row 2, col 4).
- Drag/drop solo a una cella esagonale confinante. A ogni partenza da una cella non nucleare, la forma corrente viene depositata sotto forma di tile nella cella di origine e tolta dalla tavola; entrando in cella vuota si assume il maggiore numero precedente ancora disponibile. Entrando su un tile lo si rimuove e si recupera nella tavola, assumendone immediatamente la forma, anche quando il Polytrone aveva una sola manifestazione.
- **Interpretazioni iniziali esplicite da verificare col playtest:** dal nucleo non si deposita e non si perde nulla; verso un tile si deposita comunque la forma di partenza, salvo il nucleo, e il recupero sostituisce la regressione. Se non esiste una forma precedente, non è consentita una mossa verso una cella vuota (anche verso il nucleo); si può recuperare un tile adiacente. Le sei manifestazioni sono conservate, ciascuna esiste esattamente una volta tra tavola e tile. Non c'è ancora obiettivo finale, vittoria/sconfitta, punteggio o regola ENERGY: nessuna meccanica di acquisto, fusione, Home, evoluzione automatica, risonanza o entanglement importata.
- Nuovo motore puro `src/polytron/rc02Game.ts`; `src/experiments/RC02ThreeBoard.tsx` usa le geometrie Conway, camera, Rapier e puntamento touch della RC01. Durante il drag solo proxy della cella, highlight/preview della mossa; movimento fisico dopo drop valido; deposito/recupero a fine movimento. I tile sono proiezioni appiattite della geometria con numero, non altri Polytroni viventi.
- `src/experiments/MindeleevRC02.tsx` e CSS: UI mobile-first, MAP/AREA/3D, contatore mosse, tavola personale sempre visibile, inspector di celle vuote/tile/Polytrone con numero, DNA, gruppo/periodo, palette, preview 3D e forme della tavola ispezionabili; reset. Nessuna modifica alle forme tramite inspector.
- `scripts/check-mindeleev-rc02.mjs`: regressioni su footprint, 19 celle, adiacenze, deposito/recupero, eccezioni del centro/ultima forma, conservazione e stati raggiungibili. TypeScript e regressioni RC01 incluse nella CI. Playtest touch reale ancora necessario.
- **Pubblicazione separata:** [RC02](https://babeledunnit.github.io/MindeleevBolt01/rc02/?experiment=mindeleev-rc02); workflow `pages-rc02-manifestation-trail.yml` assembla il sito v006 precedentemente verificato al root e RC02 in `/rc02/` per mantenere anche RC01 e Potential Laboratory. La route root `?experiment=mindeleev-rc02` reindirizza a RC02. Non dichiarare deploy riuscito senza controllare l'esito Actions. Il workflow del laboratorio non è stato modificato: un suo futuro deploy richiederà conservare anche la directory RC02.

**Prossima domanda:** che cosa rende interessante la distribuzione e il recupero delle sei forme? Stabilire attraverso gioco diretto l'obiettivo (pattern, raccolta/ordine, percorso, configurazione finale) e soltanto dopo introdurre ENERGY o altre regole.

### Potential Laboratory v006 — entanglement orbitale delle scelte — 4 dicembre 2026

**Nuova decisione dell'autore:** rendere **automaticamente simmetriche** le modifiche della risposta alla Ideal Dance: il giocatore sceglie un Polytrone, ma ogni intervento (downgrade di gruppo/periodo, cambio palette, rimozione, spostamento e ripristino) si applica ai suoi **gemelli della stessa orbita simmetrica**, con identici **numero polytronico e palette**. Motivazione: introdurre il concetto di *entanglement*, vincolare scelte energetiche collettive e verificare sperimentalmente se la strategia diventa più impegnativa.

**Implementazione sul ramo** [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), build **v006** comune alle cinque schede:

- `src/polytron/potentialEntanglement.ts`: motore di mutazioni PURE. Individua l'**orbita completa C2/C3/C6/D6** del Polytrone selezionato e ne convalida occupazione, numero e coppia palette; una scelta trasforma l'intera orbita, o viene rifiutata. Riduzione di un periodo o di un gruppo libera **1 E per ciascun gemello** secondo la formula intrinseca corrente; una rimozione libera l'intera capacità del gruppo. Nessuna ENERGY viene consumata e non vengono accreditate ricompense.
- **Spostamenti:** per ogni posizione d'origine, la destinazione degli altri gemelli è calcolata applicando la **stessa trasformazione del gruppo di simmetria** alla destinazione scelta. Per D6 si considerano anche riflessioni. Se esistono ambiguità dovute a stabilizzatori, collisioni, orbite di cardinalità diversa o celle esterne, l'intera mossa è rifiutata: non possono apparire disallineamenti o sovrapposizioni.
- **Ripristino ideale:** ripristina l'intera orbita originale se tutte le celle sono disponibili o già occupate in modo coerente; la conferma è ancora condizionata alla ENERGY globale disponibile. Tentativi di modificare un'orbita parziale o con identità non omogenea sono respinti esplicitamente.
- `src/experiments/PotentialLaboratory.tsx` e CSS: tutte le azioni ora passano dal motore comune, nessun edit individuale rimane in UI. Evidenzia gemelli legati, mostra coordinate e ENERGY collettiva, offre destinazioni simmetriche verdi e informa su impedimenti. Un pannello sperimentale mostra **numero di decisioni individuali** contro **numero di gruppi entangled**, non equiparando riduzione della ramificazione a maggiore difficoltà cognitiva.
- `scripts/check-potential-lab.mjs`: regressioni per tutte le quattro simmetrie su propagazione di downgrade, palette, rimozione, ripristino, spostamento, collisioni, capacità conservata, rifiuto di orbite corrotte e impossibilità di produrre il compromesso asimmetrico «2 × #18 + 4 × #3» su una singola C6. Test separati esistenti di campi, quantizzazione, budget e scoring rimangono invariati.
- Nessun cambiamento a RC01, Resonance Playground, economia reale, pesi di scoring dei potenziali o generatori artistici. La v005 è la baseline prima del vincolo; **non sostenere che la v006 sia più difficile senza comparazioni sperimentali**.

**Stato:** codice e test conservati sul ramo; verificare il successo dell'ultima GitHub Actions e il deploy GitHub Pages prima di dichiarare disponibile v006. Il playtest dovrà confrontare **qualità del miglior compromesso, numero di alternative utili, mosse e intuibilità delle regole**, non soltanto il numero di decisioni possibili.

### Potential Laboratory — campi, Ideal Dance e compromessi energetici — 2 dicembre 2026

**Visione approvata dall'autore:** il generatore artistico presenta una richiesta **bella e simmetrica**, la cui configurazione di tile genera diversi **potenziali su tutte le celle** del Mutatron. La quantizzazione deterministica dei campi produce una **risposta ideale** (cella vuota oppure numero polytronico/gruppo/periodo/palette). Una **Ideal Dance virtuale** mostra i Polytroni che raggiungono il posto ideale, **anche se la loro somma di energia intrinseca supera il budget disponibile**. Il giocatore deve allora scegliere come ridurre, eliminare, spostare o cambiare i Polytroni per rientrare nel budget; la qualità dipende da risonanza locale, interazioni cooperative e simmetria, non soltanto dal costo degli individui. In seguito si sperimenterà una progressione dinamica che faccia emergere richieste più complesse e Polytroni di periodo più alto.

**Prima implementazione, autonomo laboratorio v005** sul ramo [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):

- `src/polytron/potentialLaboratory.ts`: per ogni cella non nucleare della richiesta, somma le influenze delle **altre** celle occupate secondo un kernel esagonale a breve attivazione (distanza 1) e più larga inibizione (distanze 2–6). Le sorgenti modulano il campo attraverso gruppo, periodo e palette. Si calcolano canali per cinque gruppi, periodo, palette iniziale e finale in OKLab; la quantizzazione avviene **per intere orbite** C2/C3/C6/D6 per non generare asimmetrie accidentali. Il livello di complessità 1–5 influisce sul periodo ideale. I coefficienti sono **sperimentali**, non nuove leggi RC01.
- `src/experiments/PotentialLaboratory.tsx` e CSS: **quinta scheda**, due plance (richiesta e risposta), Polytroni flat-Z autentici, Ideal Dance progressiva, modalità di editing della proiezione oltre-budget, selezione di una cella e ispettore del suo ideale, riduzione di gruppo/periodo, rimozione, spostamento, variazione palette, ripristino ideale solo entro il budget, Undo, nuovo seed, scelta raggio 2/3, simmetria, grammatica, livello di complessità e budget 45–90% dell'ideale. La **conferma resta disabilitata** mentre la configurazione eccede il budget; in questa versione confermare è soltanto una simulazione locale.
- `scorePotentialResponse`: valuta la vicinanza locale all'ideale (65%), le **interazioni di coppia** (23%, dipendenti dalla presenza di entrambi i partner e dalla compatibilità) e la simmetria delle orbite (12%) con penalità per Polytroni fuori dal bersaglio. Due strategie di uguale costo (sei #8 contro due #18 + quattro #3 su sei posizioni C6) devono poter produrre risonanze diverse. Non si presume che un ottimizzatore greedy trovi l'ottimo globale.
- `src/experiments/KaleidoscopeLab.tsx`: quinta scheda visibile `Potential Laboratory v005`; numero di build **v005** identico su tutte le schede.
- `scripts/check-potential-lab.mjs`: regressioni per 4 simmetrie × 4 grammatiche × 2 raggi × 3 difficoltà, campi deterministici, risposta ideale simmetrica, ENERGY virtuale superiore al budget, punteggio perfetto 100, qualità persa con rimozione, strategie di pari energia e presenza dei controlli d'interfaccia. Collegato alla CI prima dello stress test organico.

**Vincoli economici invariati:** l'energia intrinseca di ciascun Polytrone è capacità impegnata, **NON un costo di acquisto**; ritirare o alleggerire un Polytrone libera energia. La Ideal Dance è una proiezione, non trasferisce alcuna ENERGY. **NESSUN accredito o perdita della tesoreria nel nuovo laboratorio**, nessuna influenza sulla progressione reale, nessuna modifica a Resonance Playground, RC01 o al costo del Mutatron. Le ricompense e la scelta della complessità successiva sono da progettare dopo il playtest.

**Stato:** implementazione sul ramo sperimentale; richiede successo della CI e deploy Pages prima di dichiarare la v005 disponibile. I pesi di campo e scoring sono parametri di ricerca da confrontare con il design team.

### Coerenza visiva della simmetria guida (organica) — 2 dicembre 2026

**Feedback visivo G20 → G21:** la guida poteva passare da C3 a C6 mentre un edit locale C2 introduceva un'ulteriore asimmetria; la simmetria effettiva restava C1 e l'evoluzione produceva ornamenti isolati. La guida era usata soltanto per enumerare sottogruppi, non per decidere *quali* mutazioni fossero esteticamente coerenti. La modalità rigorosa deve restare invariata.

**Implementazione proposta/testata** su [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):

- `src/polytron/kaleidoscopeCoherence.ts` misura una **disarmonia continua** rispetto alle orbite della guida. Considera celle mancanti/presenti, equivalenza geometrica reale tramite le stesse verifiche della Tavola Periodica (`Earlier equivalents`) e palette Chromatica *effettivamente visibili* (ignorando il colore finale per i Polytroni con una sola classe di facce). Leggera ponderazione maggiore per gli anelli esterni; risultato `debt` e `percent`, 100% significa orbite visivamente complete e coerenti. Non si tratta di un test di fotometria pixel per pixel.
- `src/polytron/kaleidoscopeOrganic.ts`: per una mutazione locale, la disarmonia può crescere **solo** se il valore finale resta entro **0,27** e l'incremento del singolo Evolve è al massimo **0,14**; oltre tale budget, solo mutazioni neutre o riparatrici. Durante un **cambio di simmetria guida**, l'edit visibile associato **non può peggiorare la disarmonia rispetto alla nuova guida**, anche se la configurazione complessiva non è ancora una C6 esatta. La selezione favorisce le riparazioni senza eliminare C2/C3 quando il budget lo consente. Versione dei pulsanti condivisa **v004**.
- `src/experiments/KaleidoscopeLab.tsx` mostra la percentuale **«Coerenza con la simmetria guida»**; il registro delle mutazioni organiche aggiunge la percentuale prima/dopo, per osservare la progressione. La simmetria *effettiva* (C1/C2/C3/C6 e sottogruppi dihedral) rimane separata da questa misura.
- `scripts/check-kaleidoscope-lab.mjs`: regressioni per una configurazione C6 già asimmetrica che non deve accettare un nuovo C2 isolato, passaggio C3 → C6 ammesso soltanto con intervento coerente, C2 locali ancora ammissibili a basso debito, identità visiva per geometrie equivalenti e Polytroni monocromatici.
- Non toccare la simmetria rigorosa/Resonance, scoring di risonanza, ENERGY o regole RC01.

**Stato:** salvo commit del ramo sperimentale; considerare la versione distribuita **solo** dopo successo verificato GitHub Actions + deploy Pages. Playtest visivo necessario per tarare i due budget.

### Transizioni di gruppo/periodo senza cambiamento geometrico — 2 dicembre 2026

**Feedback e decisione dell'autore:** una trasformazione del numero polytronico per aumento/diminuzione di gruppo (o periodo) **non** è un Evolve atomico *visibile* se la manifestazione risultante ha ConwayDNA diverso ma **geometria equivalente**, come indicato dagli **«Earlier equivalents»** nella Tavola Periodica. Esempio: **#12 (aC) ↔ #13 (aO)** produce la stessa geometria; anche **#1 (T) ↔ #6 (dT)** sono equivalenti fra periodi. Escludere entrambe le direzioni, preservando i normali cambi di gruppo/periodo quando modificano la geometria.

**Implementazione** nel ramo [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):

- `src/polytron/polytronGeometricVisibility.ts`: confronta due numeri usando **le medesime funzioni** del catalogo periodico `geometryFingerprint`, `plausibleSameGeometry`, `fullGeometrySignature` e `sameFullGeometry` in `geometryEquivalence.ts`; non deduce equivalenza dai soli numeri, dai colori o dal ConwayDNA. Cache limitate di impronte, firme e risultati per evitare ricostruzioni ripetute della geometria durante Evolve. Con geometrie troppo complesse o non verificabili, il cambiamento non viene assunto visibile.
- `src/polytron/kaleidoscopeMutations.ts`: candidati di gruppo **e** periodo filtrati per reale differenza geometrica; `describeKaleidoAtomicDifference` non accetta un cambio identitario verso un equivalente come una distanza atomica visibile. Questo vincolo vale per il generatore rigoroso e le operazioni composite utilizzate dal Playground.
- `src/polytron/kaleidoscopeOrganic.ts`: lo stesso filtro agisce su tutti i sottogruppi locali.
- `scripts/check-kaleidoscope-lab.mjs`: regressioni per #12↔#13, #1↔#6, controllo del rilevamento di equivalenza in entrambe le direzioni, rifiuto delle mutazioni esplicite impossibili, e permanenza di una transizione geometrica distinta (#12→#11).
- `src/experiments/KaleidoscopeLab.tsx`: versione di build comune ai quattro pulsanti incrementata a **v003**.

**Stato:** test e modifiche salvati nel ramo sperimentale; verificare esplicitamente CI e deploy GitHub Pages prima di dichiarare v003 pubblicata. Non mutare la contabilità energetica, RC01 o il punteggio di risonanza.

### Versione visibile delle schede e mutazioni Chromatica percepibili — 2 dicembre 2026

**Richiesta dell'autore:** mostrare un numero di build in **tutti e quattro** i pulsanti del laboratorio («Generatore artistico», «Resonance Playground», «Esplora e confronta», «Archivio voti») per riconoscere vecchie versioni servite dal browser o da una cache. Implementato **v001** come versione iniziale condivisa, costante `KALEIDOSCOPE_LAB_BUILD_VERSION` in `src/experiments/KaleidoscopeLab.tsx`. **Regola operativa vincolante per le prossime revisioni:** incrementare di **uno** questa costante a ogni revisione pubblicata del laboratorio, anche se riguarda un solo componente. Il `v1` già presente in «Archivio voti» indica *lo schema dei dati*, NON la build. La versione visualizzata resta quella caricata nel browser finché non viene ricaricata la pagina.

**Glitch Chromatica risolto a livello di candidatura:** quando un Polytrone ha **una sola classe di facce / un solo colore effettivo**, la gradazione Chromatica usa unicamente il colore **iniziale** (campione `t=0`). Cambiare soltanto il colore **finale** della palette non è un'operazione percettibile e quindi **non deve essere proposta come evoluzione atomica**. Non eliminare il cambio del colore iniziale: quello rimane percepibile. Per i Polytroni con almeno due classi di facce, entrambi gli assi della palette restano consentiti.

**Implementazione sul ramo** [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):

- `src/polytron/polytronChromaticaUsage.ts`: conta le classi di facce usando **lo stesso** `generatePoly` + `polyFaceClasses` della Tavola Periodica; memoizzazione per numero polytronico. In caso di classificazione non disponibile il cambio finale non viene selezionato come visibile.
- `src/polytron/kaleidoscopeMutations.ts`: filtra i comandi `palette` con `axis:"destination"` per i Polytroni monocromatici e ne rifiuta la classificazione come distanza atomica visibile; include il caso di mutazioni di contesto accorpate.
- `src/polytron/kaleidoscopeOrganic.ts`: esclude il cambio finale invisibile anche dalle orbite di mutazione dei sottogruppi.
- `src/experiments/KaleidoscopeLab.tsx` e CSS: versione **v001** visibile accanto al nome di ciascuna delle quattro schede; non alterare versione dei dati archiviati.
- `scripts/check-kaleidoscope-lab.mjs`: regressioni per **#2** (cubo, una classe di facce) e **#12** (ambo del cubo, due classi), rifiuto del cambio finale invisibile nel motore rigoroso, nel verificatore di atomicità e nella modalità organica; ammissione del cambio iniziale e della destinazione per forme policromatiche; presenza dei quattro indicatori di build.

**Verifica al momento della registrazione:** commit e test salvati sul ramo; l'esito CI e il deploy su GitHub Pages devono ancora essere confermati prima di dichiarare la nuova versione disponibile. **Non cambiare** le regole del Resonance Playground o le energie: entrambi consumano il motore atomico senza ulteriori variazioni.

### Classe atomica di palette: numero polytronico + colore — 2 dicembre 2026

**Regola confermata dopo playtest:** avere la stessa palette **non** basta a rendere atomico un cambiamento cromatico simultaneo. Tutti i tile coinvolti dalla stessa mutazione atomica di palette devono condividere **sia il numero polytronico sia la coppia di palette iniziale/finale**. Una palette identica su Polytroni con numeri diversi rappresenta **classi di mutazione distinte**. Le mutazioni locali di sottogruppo in modalità organica devono rispettare lo stesso requisito.

**Implementazione** in `experiment/kaleidoscope-radius`, commit [`a62d3ac`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/a62d3aca4fea761b3e23b11b43b2368b5ecb995f) e test fino a [`2728a46`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/2728a46d2e96e3072e8d537f61e988ca95e8c8b4):

- `src/polytron/kaleidoscopeMutations.ts`: il comando atomico `palette` identifica `number,row,col,axis,delta`. Generazione dei candidati, applicazione, calcolo della dimensione visiva e verifica indipendente della distanza atomica raggruppano per **(numero polytronico, palette)**, non più per sola palette. Un colore di destinazione già usato da un numero *diverso* non impedisce l'operazione; la reversibilità impedisce soltanto di fondere due classi **dello stesso numero**. Le trasformazioni accorpate di contesto sono soggette alla medesima verifica.
- `src/polytron/kaleidoscopeOrganic.ts`: le mutazioni locali di palette già richiedono omogeneità di **numero e palette** in tutti i membri del sottogruppo. Non è legale modificare l'intera orbita quando due sue porzioni hanno numeri differenti.
- `scripts/check-kaleidoscope-lab.mjs`: regressioni mirate che riproducono il colore condiviso da più numeri; verificano che cambi **una sola classe**, che un cambiamento multi-numero non venga riconosciuto come edit atomico, che sia consentita la stessa palette di destinazione fra numeri diversi e che gli eventuali sottogruppi organici disomogenei non vengano selezionati.

**Stato della verifica:** codice e test salvati nel ramo sperimentale. Il connettore restituisce gli SHA dei commit; l'esecuzione CI e la pubblicazione aggiornata **non risultano ancora confermate**. Nessuna modifica alle regole energetiche o di Resonance/RC01.

### Simmetria organica, sottogruppi locali e palette — 1 dicembre 2026

**Decisione dell'autore:** una composizione con simmetria guida C6 può generare mutazioni C2 (2 tile) o C3 (3 tile), senza imporre a ogni mutazione la chiusura dell'intera orbita globale. Separare **simmetria guida** e **simmetria effettiva**, che può temporaneamente scendere e poi ricomporsi. Evitare che la stessa palette globale faccia cambiare colore a tile con numeri polytronici differenti in una sola mutazione locale.

**Codice implementato** nel ramo [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), da [`a14ad0e`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/a14ad0e4b0217362b6a59290d9f9b058b2fe878f) fino alle correzioni [`fd9820b`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/fd9820b8fa7a5da3eed0772e88240b5fb544b6ee):

- [`kaleidoscopeOrganic.ts`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/kaleidoscopeOrganic.ts): motore indipendente per C2/C3/C6/D6 secondo i sottogruppi ammessi dalla simmetria guida. Preferisce mutazioni locali di 2/3 tile, cambia palette e numero solo in un motivo, rileva anche le simmetrie effettive D3/D2/D1 oltre a quelle cicliche, e può ricomporre un'orbita superiore quando una nascita completa il motivo con attributi compatibili. Contesti raggio/grammatica/simmetria sono accoppiati a una sola modifica visibile.
- [`kaleidoscopeGenerator.ts`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/kaleidoscopeGenerator.ts): la ricostruzione consente **solo con opzione esplicita** orbite globali parziali, mentre l'invariante rigoroso predefinito resta intatto.
- [`KaleidoscopeLab.tsx`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/KaleidoscopeLab.tsx): selettore **Organica/Rigorosa** (organica predefinita nel generatore), simmetria guida ed effettiva in UI e due cronologie Undo indipendenti. Il Resonance Playground riceve solo lo stato rigoroso; reset e ripartenze organiche non azzerano la sessione del Playground. La modalità artistica originale resta selezionabile.
- [`check-kaleidoscope-lab.mjs`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-kaleidoscope-lab.mjs): nuovi test per nascite C2/C3, rottura/ricomposizione C6, palette con identità polytroniche diverse, determinismo e stress fra famiglie/raggi/simmetrie. [`check-resonance-playground.mjs`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-resonance-playground.mjs) aggiornato per verificare l'isolamento.

**Aggiornamento 2 dicembre 2026:** commit [8de516c](https://github.com/BabeleDunnit/MindeleevBolt01/commit/8de516c8c17a76a244903e2da8fb582c8032698c) distingue anche le simmetrie con riflessioni e aggiunge test di regressione dedicati.

**Verifica al momento della registrazione:** modifiche e test presenti sul ramo GitHub; **non ancora confermato l'esito della CI sul nuovo commit**. Playtest estetico ancora necessario. Nessuna modifica deliberata all'economia ENERGY, al valutatore di risonanza o alle regole RC01.

### Evoluzione percettibile e Undo — 1 dicembre 2026

**Feedback dell'autore dopo playtest della modalità incrementale:** aumento del raggio senza nuovi tile quasi invisibile; l'occupazione di orbite grandi è troppo monolitica; al raggio 2 le palette dei nuovi tile convergevano a quelle vicine (copia delle vecchie proprietà); cambiare grammatica o simmetria non produceva alcun cambiamento visivo; il pulsante Evolve nella colonna laterale si spostava continuamente; impossibile tornare alla figura precedente per confrontarla.

**Decisione implementativa:** ogni Evolve incrementale deve produrre **una sola variazione visibile**, ma il cambiamento contestuale invisibile (raggio/simmetria/grammatica) può essere combinato **nello stesso passo macro** con una singola mutazione visibile. **Distinzione metrica da mantenere esplicita:** questi passi possono contenere **due operazioni primitive**; la loro distanza come **macromutazioni percettibili** è 1, ma non sarebbe corretto chiamarli tutti distanza 1 nella precedente grammatica elementare senza un'operazione composita. `kaleidoAtomicEditDistance` ora riconosce direttamente le transizioni composite con vincoli stretti, non calcola ancora la distanza minima globale fra due figure arbitrarie.

**Comportamento del motore** ([kaleidoscopeMutations.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/kaleidoscopeMutations.ts), ramo `experiment/kaleidoscope-radius`):

- **Raggio +1:** il nuovo anello nasce insieme a **una orbita minima ammissibile** di indizi simmetrici. I vecchi tile mantengono le proprietà. **Raggio −1:** se l'anello esterno ha una sola orbita occupata la si rimuove insieme alla contrazione; se è vuoto si aggiunge una sola orbita visibile fra quelle rimaste. La riduzione resta vietata quando ci sono Polytroni reali sull'anello eliminato o quando richiederebbe la perdita di più orbite simultaneamente. Non vengono scelte evoluzioni di raggio puramente invisibili.
- **Simmetria/grammatica:** il cambio di vincolo o della propensione delle prossime evoluzioni viene accompagnato da **una** mutazione visibile (una nuova orbita ammessa oppure una modifica ±1 di una classe di palette/numero). Nessun ridisegno degli altri tile.
- **Comparsa/scomparsa:** per le normali aggiunte o rimozioni il campionatore **preferisce le orbite di cardinalità più piccola**. Resta rigorosa la simmetria: sotto D6 il minimo, fuori dal nucleo, può essere di **6** tile; sotto C3 e C2 possono apparirne 3 o 2. Non si suddivide arbitrariamente un'orbita D6 da 12 in pezzi incompatibili con D6.
- **Diversità cromatica e numero polytronico:** i nuovi tile ereditano il *contesto* di un motivo vicino ma ricevono, quando possibile, una **coppia di palette assente nella scena**, preferibilmente vicina di ±1/±2 a uno dei due estremi, e un numero polytronico vicino non già presente (gruppo ±1 senza salto di periodo o periodo ±1). La comparsa di un'orbita è una sola mutazione visibile: i nuovi attributi, non esistendo prima, non sono ulteriori cambiamenti di tile preesistenti. Obiettivo: evitare il collasso verso poche palette al raggio 2.
- **Verifica:** il motore ricostruisce esplicitamente le operazioni primitive, comprime la generazione al singolo Evolve e verifica indipendentemente che la trasformazione complessiva sia una sola macromutazione legale. Le modalità originali di generazione e gli operatori primitivi sono rimasti accessibili e non alterati nelle regole base.

**UI** ([KaleidoscopeLab.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/KaleidoscopeLab.tsx)): pulsante **Evolve fisso sotto la plancia**, accanto a **Undo Evolve**, al posto dell'Evolve nella sidebar in colonne CSS. Undo conserva veri **snapshot completi** (layout, parametri, tile, grafo e storia) e torna alla generazione precedente anche dopo raggio/simmetria/grammatica e in modalità artistica originale. **Undo è intenzionalmente limitato alla vista Generatore artistico**: nel Resonance Playground annullare una richiesta dovrebbe ripristinare insieme Polytron Dance, risposte, saldo ENERGY e baseline della commissione; non viene simulato incompletamente. Il pulsante è disattivato quando non ci sono passi annullabili; Nuova origine/Carica preset/Riparti dall'origine puliscono lo stack Undo. Nella UI la distinzione metrica è ora presentata come «distanza macro 1»/«una variazione visibile» anche nel Resonance Playground.

**Convalida:** [check-kaleidoscope-lab.mjs](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-kaleidoscope-lab.mjs) include stress test per gli stati iniziali e sequenze in 4 grammatiche × 4 simmetrie × 5 raggi, transizioni composite raggio/grammatica/simmetria, verifica che crescita e contrazione siano visibili e proteggano i Polytroni, non-copia delle palette al raggio 2, UI e Undo. [Workflow CI/Pages](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46653100707), da verificare prima di dichiarare la pubblicazione. Conferma percettiva su dispositivi reali ancora necessaria; non è garantito che un'intera orbita di sei tile risulti sempre un cambiamento piccolo.

**Invarianti non toccati:** generatore artistico `generateKaleidoscope`, scoring, Difficulty Analyzer, bilancio ENERGY, Polytron Dance e RC01.

### Nuova evoluzione incrementale del Mutatron — 30 novembre 2026

**Decisione dell'autore dopo analisi del Design Team:** mantenere intatta come modalità selezionabile la successione artistica storica, ma introdurre una **seconda evoluzione a distanza di editing esattamente uno**: ogni Evolve modifica UNA proprietà semantica, anche quando questa incide su una classe intera di tile. Obiettivo: elevata continuità fra richieste successive, genealogia interpretabile e maggiore leggibilità per il giocatore, senza inventare un nuovo valutatore o modificare la logica energetica.

**Stato del codice** nel ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):
- [kaleidoscopeMutations.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/kaleidoscopeMutations.ts) definisce sette operatori atomici, la selezione deterministica, il controllo dei vincoli e il certificato di distanza 1 tra generazioni adiacenti: (1) raggio ±1, (2) un estremo di una palette esistente ±1, su **tutti** i tile con la medesima coppia palette, (3) periodo ±1, equivalente a numero polytronico ±5 su **tutti** i tile con lo stesso N, (4) gruppo ±1, equivalente a N±1 **senza attraversare** il confine di periodo, (5) una singola orbita occupata aggiunta/rimossa (non eliminare l'ultima), (6) un passaggio adiacente fra vincoli di simmetria D6–C6–C3 / C6–C2, (7) una variazione della grammatica attiva. Le trasformazioni per classe evitano, ove possibile, di fondere due classi originariamente distinte: servono anche alla reversibilità delle variazioni di numero/palette.
- La simmetria può **indebolirsi** conservando la figura; per **rafforzarsi** deve già rispettare occupazione, numero e palette della simmetria più forte. Gli angoli/orientamenti interni dei tile vengono **ereditati** e non riproiettati: l'invariante di simmetria controllato è volutamente sulla posizione e sugli attributi, non un'affermazione di simmetria fisica perfetta della silhouette interna.
- **Raggio:** quando aumenta, il nuovo anello nasce vuoto; i tile esistenti non vengono cambiati. Può diminuire solo quando l'anello esterno non contiene **né indizi né Polytroni del giocatore**. La conseguente variazione della scala di visualizzazione nella viewport non conta come mutazione dei tile.
- **Grammatica:** cambia la propensione statistica delle prossime operazioni (piccoli bias leggibili), non ridisegna la figura corrente. Il reticolo di collegamenti viene ereditato; dopo aggiunta/rimozione di un'orbita si aggiungono/eliminano solo i collegamenti coinvolti, mantenendo quelli storici. Anche il motivo decorativo di Metatron mantiene la grammatica visiva d'origine.
- [kaleidoscopeGenerator.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/kaleidoscopeGenerator.ts): aggiunta una funzione distinta `kaleidoRebuildLayout` con validazione delle orbite, ricostruzione delle metriche e preservazione degli attributi. La funzione originaria `generateKaleidoscope` resta immutata nel suo comportamento ed è usata per Genesis e per la vecchia modalità artistica.
- [KaleidoscopeLab.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/KaleidoscopeLab.tsx): selettore **Incrementale / Artistica originale** (predefinita Incrementale), storia delle mutazioni con etichetta, generazione, tile coinvolti e distanza strutturale 1; **Riparti dalla stessa origine** per confrontare due sequenze dalla stessa configurazione iniziale. Il cambio di modalità non ridisegna la plancia; la linea di eventi atomici riparte se si interrompe con la modalità classica.
- [ResonancePlayground.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/ResonancePlayground.tsx): selettore e cronologia analoghi; **Evolve** incrementale mantiene i Polytroni reali, la Home, la treasury, le baseline economiche e lo storico commissioni anche se la *richiesta* modifica raggio/grammatica/simmetria. Il raggio riceve dall'interfaccia le celle dei Polytroni occupanti, così non vengono mai eliminate. La Polytron Dance continua per il momento a muovere i Polytroni dopo la mutazione della domanda: questo comportamento è un secondo fenomeno, da valutare separatamente.

**Distanza:** `kaleidoAtomicEditDistance(a,b)` restituisce 0 per stati semanticamente identici, 1 per **una trasformazione diretta indipendentemente verificata** (senza fidarsi della descrizione dell'evento) e `null` quando una distanza maggiore richiederebbe la ricerca del cammino minimo. L'event log riporta il **numero di passi percorsi**, che è un limite superiore alla distanza minima fra origine e stato corrente, **non** una misura geodetica già calcolata per stati arbitrari. La distanza semantica e la grandezza percettiva possono divergere (un'orbita D6 grande o un cambio di raggio può essere visivamente forte). Lo studio di una metrica percettiva separata è futuro, non implementato.

**Test** in [check-kaleidoscope-lab.mjs](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-kaleidoscope-lab.mjs): tutti e sette i tipi, test della reversibilità delle classi, raggio protetto dalle pedine, conservazione esatta di tile/connessioni sulle modifiche semantiche, simmetrie orbitali, genealogie lunghe e riproducibili su famiglie/simmetrie/raggi, regressioni delle quattro grammatiche generative originali, interfaccia. [Workflow corrente](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46467569190), verificare prima di dichiarare successo deployment. **Necessario un playtest percettivo**: il vincolo logico d=1 non garantisce da solo che ogni Evolve sembri visivamente lieve.

**Da non fare in questa fase:** non introdurre costi di evoluzione/acquisto, non modificare l'algoritmo di scoring né il Difficulty Analyzer, non addestrare reti neurali, non alterare la mobilità fisica della Dance prima di un test dedicato. Il registro eventi è in memoria della pagina, non ancora un archivio persistente dopo reload.

### Bugfix: crash su «Conferma piazzamento» dopo Analyzer economie — 30 novembre 2026

**Segnalazione dell'autore:** confermando il piazzamento di un Polytrone nella modalità Resonance Playground, l'app mostrava «Uncaught Error: Invalid Resonance treasury, commitment or change» e cessava di funzionare.

**Causa nel codice:** il Difficulty Analyzer calcola i campioni in un Web Worker asincrono. Immediatamente dopo un piazzamento, React può renderizzare una plancia con più energia impegnata mentre conserva per un fotogramma il vecchio report, campionato per la plancia precedente. `inspectEconomicRisks` sommava l'energia del nuovo stato ai costi dei vecchi campioni, poi chiamava `planResonanceSettlement` con energia impegnata superiore al saldo, generando un'eccezione non gestita **durante il render**. Questo non significa che l'utente avesse realmente superato il budget.

**Correzione** nel ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):
- [ResonancePlayground.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/ResonancePlayground.tsx): il risultato del worker ora è associato a una firma esatta degli input di analisi (domanda/generazione, budget, settings, Polytroni). Il report è utilizzato/renderizzato solo quando la firma corrisponde a quella degli input **correnti**; gli esiti di vecchi worker non possono essere combinati con nuovi piazzamenti.
- [resonanceEconomicRisk.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceEconomicRisk.ts): difesa aggiuntiva. Se un campione di piazzamento non può essere effettuato, perché energia già impegnata più energia del campione supera il saldo, il campione viene **ignorato** invece di richiedere una settlement con parametri invalidi; contatori e denominatori dei campioni validi restano coerenti.
- [check-resonance-playground.mjs](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-resonance-playground.mjs): regressione che costruisce un vecchio report con candidati originariamente validi, quindi simula la conferma di un Polytrone che occupa quasi tutto il budget: nessuna eccezione e nessun candidato non collocabile contato come valido. Test UI sulle firme dei worker.

**Invarianti:** non cambia il budget, la capacità occupata, il costo intrinseco dei Polytroni, le regole di piazzamento, la baseline post-Dance, il generatore artistico, il valutatore di qualità, i tre modelli economici né il meccanismo della Dance. [Workflow di verifica](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46453836063); richiedere verifica funzionale anche nel browser dell'autore.

### Miglioramento comparazione delle tre economie — 30 novembre 2026

**Due osservazioni dell'autore:** (1) cambiare modello economico non deve resettare il Mutatron, poiché lo scopo del laboratorio è valutare la **stessa risposta** sotto tre formule; (2) il pannello **Difficulty Analyzer · Rischi e mosse sfavorevoli** mostrava ancora i contatori e gli esempi calcolati con la vecchia `resonanceReward`, dunque non rifletteva realmente la selezione del dropdown.

**Correzione** nel ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):
- [ResonancePlayground.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/ResonancePlayground.tsx): `changeEconomyMode` modifica **solo** il modello attivo e il messaggio esplicativo: **non** azzera domanda, Polytroni, Home, identità, ENERGY disponibile/impegnata, qualità iniziale congelata dopo Dance o ledger. I risultati teorici si aggiornano, ma una variazione ENERGY è realmente accreditata/addebita **soltanto alla presentazione**, utilizzando il modello selezionato allora. Il ledger registra il modello effettivamente scelto per ogni commissione. La modalità sperimentale consente quindi anche scelte opportunistiche del modello: **non** è un bilanciamento definitivo da usare direttamente in partita.
- [resonanceDifficulty.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceDifficulty.ts): il solver conserva per ciascun piazzamento/spostamento **campionato** qualità e geometria (non solo gli aggregati calcolati dalla ricompensa storica). Il solver e il valutatore di qualità rimangono invariati.
- [resonanceEconomicRisk.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceEconomicRisk.ts): nuovo livello di analisi **puro, senza rifare la ricerca costosa**, che ricalcola immediatamente nel modello selezionato Δ ricompensa, resa per energia impegnata, commissioni con saldo negativo e presentazioni **non pagabili** con l'ENERGY libera dopo la mossa. Gli indicatori **di qualità** (Δ qualità trascurabile, peggioramento della qualità dovuto a piazzamenti o spostamenti) **restano invariati** per costruzione e sono visualizzati distintamente.
- [ResonanceEconomicsPanel.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/ResonanceEconomicsPanel.tsx): il pannello «Rischi» usa i nuovi aggregati del modello scelto e mostra gli esempi con Δ esito, esito di commissione, capacità di coprire la perdita e differenze rispetto alla qualità. Anche il «Prossima mossa suggerita» del Difficulty Analyzer mostra la **variazione economica attiva**, anziché il premio storico.
- [check-resonance-playground.mjs](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-resonance-playground.mjs): test di assenza reset al cambio modello, analisi dei rischi per gli stessi campioni con le tre economie, invarianti di qualità, perdite e vincoli di liquidità. [Workflow CI/Pages](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46452206670), verificarne il risultato conclusivo.

**Interpretazione:** alcuni numeri cambiano passando fra i modelli (per esempio quante risposte presentate produrrebbero un addebito); altri devono rimanere uguali (numero di piazzamenti che peggiorano la qualità). I campioni restano euristici: non sono tutte le mosse possibili. Nessuna modifica al generatore artistico, ai pesi di risonanza, a Dance, al saldo intrinseco dei Polytroni o a RC01.

### Aggiornamento interfaccia — 27 novembre 2026

**Implementato** nel ramo [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), commit [`33bf47b7759f954d910d3551b7f3da7f29fb0d73`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/33bf47b7759f954d910d3551b7f3da7f29fb0d73): il Difficulty Analyzer è stato spostato dalla stretta colonna laterale a una sezione a larghezza piena; scenari, frontiera e rischi sono disposti orizzontalmente sui display larghi. I comandi per confermare/annullare piazzamenti, spostamenti e richiami sono sotto il Mutatron, accanto all'editor di Polytroni; l'anteprima viene fissata con un clic sul target prima della conferma. Lo header espone saldo attuale, energia impegnata, premio teorico e proiezioni dopo la mossa; **il premio previsto non è energia già incassata**. [GitHub Actions 45982915422](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/45982915422) passata, incluso il deploy. Nessuna regola economica cambiata; verifica visiva manuale ancora utile.

**Correzione del layout Analyzer (27 novembre 2026):** l'autore ha segnalato che il pannello a larghezza piena scorreva sotto il Mutatron sticky. Sul ramo `experiment/kaleidoscope-radius`, commit [`5a0357090a18ae3cd08a45966ab04e6826884027`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/5a0357090a18ae3cd08a45966ab04e6826884027), l'Analyzer è stato **riportato dentro la sidebar originale** e diviso in quattro schede autonome: **Sintesi**, **Strategie**, **Frontiera energetica**, **Rischi e mosse sfavorevoli**. Evitare di trasformarlo nuovamente in un elemento full-width di `kaleido-layout`. Le altre funzionalità della plancia (editor e conferma sotto Mutatron, forecast header) restano immutate; contabilità e regole punitive **non modificate**. Test di regressione dedicati al posizionamento nella sidebar; per il risultato CI vedere [workflow di deploy](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/45986342882). Verifica visuale nel browser consigliata.

**Affinamento header e reflow (27 novembre 2026):** nel ramo [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), commit [`2c5dfcf29c5ccedcbca871372dcb10f64a921063`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/2c5dfcf29c5ccedcbca871372dcb10f64a921063), eliminato il pannello «Regole di risonanza»: la **portata di risonanza** è controllata nello header del Mutatron. Quattro indicatori ENERGY di pari rango: saldo, **impegnata**, **libera**, ricompensa prevista; impegnata e libera hanno entrambe forecast prima/dopo. La sidebar abbandona la Grid con coordinate/righe forzate e usa CSS multicolonna con **reflow verticale**, prevenendo i vuoti fra pannelli di altezze diverse. Conferma/spostamento/editor restano sotto la plancia; le quattro sezioni Difficulty Analyzer restano nella sidebar. [CI e Pages](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/45989493627) completati con successo. **Nessuna variazione al punteggio, alla Dance o alla contabilità; verifica visiva sul proprio display ancora raccomandata.**

**Affinamento header/azioni (27 novembre 2026):** nel ramo [`experiment/kaleidoscope-radius`](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), commit [`bad3580b777ccaf5f51768a03282ad245cc92f47`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/bad3580b777ccaf5f51768a03282ad245cc92f47): lo header del Mutatron usa una colonna a larghezza effettiva piena, con quattro card ENERGY adattive per evitare la grande area vuota sulla destra segnalata nello screenshot. **Solo la conferma/annullamento dello spostamento** è stata riportata nella scheda laterale «Spostamento di un Polytrone» (con conferma disabilitata fino a destinazione fissata); **piazzamento/richiamo** restano confermabili sotto la plancia e la modifica della manifestazione resta nell'editor sotto plancia. Nessuna variazione al calcolo di risonanza, Dance o ENERGY. [GitHub Actions](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/45991142330) per i test e il deploy; verifica visuale su viewport reali ancora richiesta.

### Biblioteca di calibrazione delle richieste — implementata il 27 novembre 2026

**Decisione dell'autore:** aggiungere al *solo Resonance Playground* preset fissi per studiare la percezione della richiesta, la densità degli indizi e, in futuro, le regole domanda-risposta; **non modificare il generatore artistico attuale** né ribilanciare ora Difficulty Analyzer, punteggi, Polytron Dance o economia.

**Codice:** [`src/polytron/resonanceCalibration.ts`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceCalibration.ts) contiene sei ricette e un lettore diagnostico puro. Il Playground offre **due pannelli compatti** nella sidebar: «Laboratorio preset» per scegliere/caricare, «Densità della richiesta attuale» per leggere i conteggi. [`KaleidoscopeLab.tsx`](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/KaleidoscopeLab.tsx) applica una ricetta tramite **`generateKaleidoscope` invariato**, resettando la sessione del giocatore anche quando ricarica lo stesso preset; Evolve continua a usare la normale evoluzione ereditata. Versione testata [`515620b18c418a872f0f8e15ae5684827ff2b969`](https://github.com/BabeleDunnit/MindeleevBolt01/commit/515620b18c418a872f0f8e15ae5684827ff2b969).

| Preset | Raggio/famiglia/simmetria/seed | Indizi/celle giocabili alla generazione 0 |
| --- | --- | --- |
| A · Compatto meno denso | 2 / Metatron / D6 / 7 | 12 / 18 |
| B · Compatto pieno | 2 / Metatron / D6 / 0 | 18 / 18 |
| C · Intermedio aperto | 3 / Cristalli / D6 / 5 | 18 / 36 |
| D · Intermedio pieno | 3 / Cristalli / D6 / 1 | 36 / 36 |
| E · Ampio aperto | 5 / Rosette / D6 / 55 | 36 / 90 |
| F · Ampio pieno | 5 / Rosette / D6 / 17 | 90 / 90 |

**Distinzioni diagnosticabili:** numero/percentuale di *tile-indizio*, celle prive di indizi, **celle effettivamente libere per il giocatore** (tolti solo i Polytroni presenti, non gli indizi), orbite con indizi su orbite possibili, palette, gruppi e distribuzione per anello. Un'indicazione su una cella **non la rende indisponibile**: due strati distinti, richiesta e risposta. Le configurazioni dense non introducono automaticamente interferenza negativa con il valutatore vigente. I preset non sono livelli «facili»/«difficili» già dimostrati, ma **strumenti di confronto**.

**Verifica:** [GitHub Actions del commit di riferimento](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46032800449); [test dedicati](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-resonance-playground.mjs) confrontano i sei conteggi contro il generatore reale, il determinismo, il normale Evolve e la possibilità di collocare un Polytrone sopra un indizio. Il generatore `src/polytron/kaleidoscopeGenerator.ts` e `src/polytron/resonanceField.ts` **non sono stati cambiati**. Da fare: playtest di leggibilità e risposte campione (concentrata, distribuita, simmetrica ma incompatibile) prima di variare i pesi.

### Valutazione umana delle risposte — 27 novembre 2026

**Decisione dell'autore:** rendere valutabili esempi *preconfigurati* di domande e risposte, assegnando due voti separati: **gradevolezza estetica** e **appropriatezza rispetto alla richiesta**. I voti restano nel browser senza DB (localStorage) e si possono esportare/importare in JSON; i giudizi devono essere raccolti **prima** di vedere lo scoring del motore. Solo dopo si potrà valutare un modello di scoring alternativo, anche una **piccola rete neurale**, senza assumere che 36 esempi siano sufficienti a generalizzare.

**Implementato** nel ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius):
- [src/polytron/resonanceCalibration.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceCalibration.ts) ora conserva A–F e aggiunge G, H, I per isolare **C6, C3 e C2** rispetto al caso **C (D6)**: stesso Cristalli/raggio 3/seed 5, rispettivamente **24/36**, **24/36**, **26/36** indizi (D6 C = 18/36). **NON** è stato cambiato il generatore artistico.
- [src/polytron/resonanceReviewCases.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceReviewCases.ts) produce **4 risposte standard per ciascuna delle 9 domande**: 1) tre Polytroni distribuiti a 120°; 2) uno spostato di anello; 3) tre Polytroni raggruppati; 4) stesse posizioni del primo caso, palette diversa. Identico numero di individui, numero polytronico e impegno energetico in ogni confronto; rappresentazioni vere flat-Z della domanda e solide della risposta.
- [src/experiments/ResonanceReviewLab.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/ResonanceReviewLab.tsx) è una **terza vista** del Kaleidoscope Lab, «Valutazione umana»: due plance affiancate, richiesta già compiuta e risposta con Polytroni preposizionati; voto 0–10 per gradevolezza, voto 0–10 o «non so giudicare» per appropriatezza, note libere. Metodo e qualità del motore sono nascosti sino al salvataggio.
- [src/polytron/resonanceReviewStorage.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceReviewStorage.ts) definisce un archivio JSON versionato, con validazione rigorosa degli ID **A-1 … I-4**; i voti sono locali per origin/browser e possono andare persi se si cancellano i dati del sito. Importa/esporta JSON per backup, senza server.
- [GitHub Actions del commit di integrazione](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46041518213): TypeScript, regressioni dei nove preset e 36 risposte, build e deploy. **Verificare il risultato del workflow** prima di dichiarare l'ultima versione pubblicata. Sono ancora necessari controlli visuali e un vero playtest.

**Importante per ricerca ML:** questi 36 confronti (9 domande × 4 risposte) sono un *campione pilota*, **non** sufficiente a concludere che una rete neurale sia un valutatore affidabile. Nessun training o ribilanciamento in questo intervento. Per un eventuale modello prevedere due output distinti e validazione su richieste/seed/simmetrie **mai viste in addestramento**, preferibilmente con confronto a un modello interpretabile e verifiche del PATTO. Le domande sono sempre tile-indizio e i Polytroni appartengono solo alla risposta.

### Nuovo esperimento: Esplora e confronta composizioni — 27 novembre 2026

**Motivazione esplicita dell'autore:** le prime **15 valutazioni** del laboratorio v1 (su 36 risposte previste) erano prevalentemente 0–4/10. Le quattro risposte per domanda reiteravano disposizioni di **tre** Polytroni quasi identici (triangolo, spostamento, cluster, altra palette); mancavano complessità, configurazioni reali, molte palette/manifestazioni e fenomeni emergenti. **Non chiedere di completare i vecchi voti** e non interpretare quel campione come validazione di Eco, Continuità o Interferenza. Nessuno scoring revisionato e nessuna rete neurale approvata.

**Implementazione** sul ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), separata dalle viste esistenti:

- [src/polytron/resonanceCompositionExplorer.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceCompositionExplorer.ts): campionatore **indipendente dallo scoring** con sette morfologie euristiche di posizionamento (costellazione, filamenti, arcipelago, anelli, radici, frattura, mosaico); individui con numeri polytronici e palette varie, 5–15 per risposta nella UI; generazione riproducibile, copertura di C2/C3/C6/D6. Le coppie iniziali tengono identico l'inventario energetico, cambiando la distribuzione spaziale; si possono poi produrre variazioni controllate **solo geometriche**, **solo cromatiche** e variazioni libere. Questi stili **non sono categorie di bellezza o correttezza**: servono a esplorare lo spazio delle configurazioni.
- [src/experiments/ResonanceCompositionExplorer.tsx](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/experiments/ResonanceCompositionExplorer.tsx): nuova scheda **«Esplora e confronta»** con **tre plance**: domanda del Mutatron già compiuta e risposte A/B. Il giocatore seleziona famiglia/raggio/simmetria/seed o un preset, genera nuove coppie, sposta/aggiunge/rimuove Polytroni, modifica numeri e palette, salva composizioni interessanti, le riapre e ne genera variazioni. I pezzi sono renderizzati con le vere viste flat-Z/solid della Tavola; nessuna selezione dei campioni per qualità calcolata dal motore.
- La votazione avviene **per preferenza**, non 0–10: per ognuna delle due dimensioni indipendenti **Gradevolezza** e **Appropriatezza**, scelta fra «Preferisco A», «Preferisco B», «Equivalenti», «Nessuna», «Non so»; note facoltative. Il punteggio corrente rimane nascosto **fino al salvataggio**.
- [src/polytron/resonanceExplorerArchive.ts](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/src/polytron/resonanceExplorerArchive.ts): archivio **v2 distinto** da mindeleev.resonance-review.v1, senza DB e senza invio al server. Ogni confronto salva ricetta della domanda, entrambe le configurazioni complete e preferenze; le composizioni favorite sono salvate separatamente. Persistenza localStorage del browser, export/import JSON versionato e validato; avvisare che non è backup sicuro.
- La vista **«Archivio voti v1»** conserva l'accessibilità dei primi voti e la possibilità di esportarli; non cancellare e non migrare implicitamente le risposte storiche.
- [Regressioni](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/scripts/check-resonance-playground.mjs): generazioni deterministiche, posizioni valide, pari inventario/energia nelle coppie geometriche, validità degli archivi, import rifiutato per dati corrotti e separazione della ricerca dallo scoring. Verificare [pipeline](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46047137695) prima di dichiarare la pubblicazione dell'ultima versione. Da verificare visivamente e da sottoporre a test d'uso.

**Metodo per le prossime sessioni:** raccogliere *preferenze su risposte reali e loro variazioni*, includendo esempi in cui entrambe le alternative sono interessanti o nessuna convince. Successivamente esaminare quali relazioni (Eco, Continuità, Interferenza, equilibrio, Pathos, ecc.) siano effettivamente riconoscibili; solo allora confrontare modello esplicito, eventuale piccolo valutatore appreso e modello ibrido su richieste/seme mai visti. Conservare generatore artistico, valutatore corrente, Difficulty Analyzer, bilancio ENERGY, Dance e RC01 **senza variazioni** in questa fase.

### Leggibilità: rotazione dei Polytroni nell'Explorer — 27 novembre 2026

**Segnalazione dell'autore:** quando un Polytrone solido si sovrappone a un tile-indizio con la stessa palette, la distinzione visiva è difficile.

**Soluzione sperimentale** nel ramo [experiment/kaleidoscope-radius](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius), commit [0bfd5a3](https://github.com/BabeleDunnit/MindeleevBolt01/commit/0bfd5a3ae3e1afbd283a3073c71a122306dbfd0d): **abilitare soltanto nella modalità «Esplora e confronta» la rotazione 3D già prevista dal renderer condiviso** per i Polytroni delle risposte. I tile-indizio del Mutatron restano in proiezione flat-Z, fermi e con la **palette originale invariata**. Opzione «Ruota i Polytroni» per fermare/riattivare l'animazione; al primo avvio viene rispettata la preferenza di sistema per movimento ridotto. La rotazione viene disattivata automaticamente fuori dall'Explorer. Nessun aggiornamento al generatore artistico, ai punteggi, al Difficulty Analyzer, alla Dance o alla logica ENERGY. [Workflow di verifica](https://github.com/BabeleDunnit/MindeleevBolt01/actions/runs/46048261225); verifica visiva sul proprio device consigliata.

**Design review delle regole punitive — NON approvata, NON implementata.** La funzione `resonanceReward` tronca attualmente il premio a valori `>=0`; una presentazione non può perdere ENERGY. Il Difficulty Analyzer non può trovare payoff negativi con questo modello. Tre direzioni da confrontare: **(A)** ricompense con segno e soglia calibrata alla difficoltà; **(B)** penalità per interferenza/frustrazione delle relazioni locali; **(C)** memoria/potenziale energetico limitato che impedisca il farming degli stessi stati. Un semplice premio con segno (A) o una penalità locale (B) **non garantiscono** da soli che due movimenti dopo Dance non riportino al profitto. La prossima decisione richiede un confronto del Design Team e simulazioni di cicli, conservando l'attuale assenza di costi di acquisto ed evoluzione fino a nuova decisione esplicita.

## 5. Archivio storico esistente — link, non duplicazioni

- [**Protocollo del Design Team**](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/research/DESIGN_TEAM_PROTOCOLLO.md): metodologia, ruoli e obbligo di esplicitare dissensi. Il Team è composto da **prospettive critiche simulate da ChatGPT**, non da consulenti umani/agenti indipendenti. Nominare per esteso: Architetto del Puzzle, Progettista di Sistemi Emergenti, Genetista, Psicologo del Giocatore, Fisico-Matematico, Ludologo, Compositore di Sistemi Musicali.
- [**Sessione 16 — Caleidoscopio**](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/research/SESSIONE_16_DESIGN_TEAM_CALEIDOSCOPIO.md): causalità, Shape-DNA, estetica e obiettivi ludici.
- [**Sessione 22 — Isole, affinità, Polytron Dance**](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/research/SESSIONE_22_ISOLE_AFFINITA_POLYTRON_DANCE.md): audit della Dance Unity originale. **Non** coincide con l'attuale algoritmo del Playground.
- [**Sessione 12 — Algebra energetica**](https://github.com/BabeleDunnit/MindeleevBolt01/blob/experiment/kaleidoscope-radius/research/SESSIONE_12_ALGEBRA_ENERGETICA_FORMALE.md): invarianti e modelli possibili; non tutti sono regole adottate.
- [**Cartella research**](https://github.com/BabeleDunnit/MindeleevBolt01/tree/experiment/kaleidoscope-radius/research): sessioni numerate e report degli sprint.

La presenza di un'ipotesi in una sessione storica **non** implica che sia approvata o attiva nell'ultima versione.

## 6. Manutenzione e registro

**Questo è l'unico stato canonico**, conservato su `main`; README e altri rami possono **linkarlo**, ma non crearne copie concorrenti.

A fine sessione significativa aggiornare il documento (tramite PR, rispettando le protezioni di `main`) con: data, branch e commit effettivo, cambiamenti realizzati, test e simulazioni eseguiti, decisioni dell'autore, limiti aperti e prossimo esperimento. Non trasformarlo in una trascrizione completa: per la storia usare gli altri documenti.

### Changelog

- **2026-12-01 (Evolve visibile e Undo)** — Raggio, grammatica e simmetria non producono più evoluzioni invisibili: passaggi macro con una modifica visibile, preferendo orbite piccole e evitando la copia di palette/numero; Evolve stabile sotto la plancia del Generatore artistico e Undo basato su snapshot. Test di simmetria, distanza macro, raggio e diversità al raggio 2.



- **2026-11-30 (mutazioni atomiche)** — Introdotto un secondo Evolve del Kaleidoscope: esattamente un'operazione strutturale per generazione su raggio/palette/numero/gruppo/periodo/occupazione/simmetria/grammatica, con validatore di distanza 1 e storia dei passi, Genesis artistico originale e sessione Resonance preservata. La modalità artistica classica resta disponibile.



- **2026-11-30 (crash dopo piazzamento)** — Evitato crash della vista Rischi quando gli input React aggiornati si sovrappongono a un vecchio report del worker; firmati i risultati di analisi e filtrati i campioni non più collocabili. Nessuna modifica alle regole energetiche o al valutatore.



- **2026-11-30 (confronto economie senza reset)** — Cambiare Attuale/Soglia/Miglioramento conserva la risposta e il saldo; gli esempi/counters del Difficulty Analyzer Rischi mostrano i risultati del modello attivo, distinguendo gli indicatori di qualità invarianti. Ricalcolo locale dei campioni, senza rifare il solver.



- **2026-11-29 (allineamento mobile WebGL/SVG)** — Corrette dimensioni e coordinate del WebGL condiviso rispetto al canvas CSS misurato e non a window.innerHeight; clipping separato da viewport; test contro drift da scroll e browser chrome iOS. Nessun cambiamento a contenuti o regole.



- **2026-11-27 (tre economie)** — Nel Resonance Playground aggiunti modelli selezionabili Attuale, Soglia al 50% e Miglioramento post-Dance: esiti con segno, confronto simultaneo, ledger e protezione dell'energia impegnata. Scoring, generatore artistico, Dance, costi e RC01 invariati. In prova; non ancora bilanciato.



- **2026-11-27 (leggibilità Explorer)** — Polytroni delle risposte in lenta rotazione solo nella modalità Explorer, con toggle e rispetto del movimento ridotto; indizi flat-Z fermi, palette invariata. Nessuna modifica alle regole.



- **2026-11-27 (nuovo Explorer)** — Dopo 15 votazioni v1 insufficientemente informative, introdotta una modalità «Esplora e confronta» con composizioni complesse modificabili, sette morfologie non selezionate dallo scoring, preferenze A/B, raccolta delle favorite e archivio locale v2 separato. Generatore, scorer, Analyzer, Dance ed economia invariati.



- **2026-11-27 (valutazione umana e simmetrie)** — Aggiunta vista con 36 esempi domanda-risposta, giudizi separati estetica/appropriatezza salvati solo in localStorage e JSON, e 3 nuovi preset C6/C3/C2; rete neurale solo come ipotesi da testare con dati raccolti, generatore e scorer invariati.



- **2026-11-27 (preset di calibrazione)** — Introdotti sei casi A–F e diagnostica della densità degli indizi/effettiva disponibilità delle celle, senza modificare generazione, Analyzer o ENERGY. Restano da testare risposte campione e leggibilità.



- **2026-11-27 (header e comandi di spostamento)** — Header energetico esteso a tutta larghezza con card responsive; spostamento confermato/annullato nel pannello omonimo, placement/recall ancora sotto la plancia. Solo UI.


- **2026-11-27 (reflow pannelli e header)** — Portata di risonanza nello header; ENERGY libera e impegnata equiparate; CSS multicolonna al posto di righe esplicite per eliminare i vuoti laterali. Solo UI, test e deploy verificati.


- **2026-11-27 (ripristino Analyzer)** — Annullato il posizionamento full-width: quattro schede compatte dentro la sidebar, evitando lo scroll sotto il Mutatron; test sul layout aggiunti. Nessuna modifica alle regole energetiche.

- **2026-11-27 (revisione UI e bilancio)** — Layout orizzontale, comandi sotto plancia, forecast energetico nello header; review di tre possibili modelli punitivi registrata come aperta, senza modifiche alla contabilità.


- **2026-11-27 (correzione)** — Segnalazione dell'autore: Dance spesso senza spostamenti, editor difficile da individuare. Corretta ricerca della Dance (per 1–2 Polytroni ricerca esaustiva su raggio piccolo, simmetria visiva, fallback dichiarato) e spostato l'editor immediatamente sotto la plancia. Ampliate le regressioni per verificare spostamenti reali e visibilità dei controlli. Ramo `experiment/kaleidoscope-radius`; verificare lo stato della CI e il deployment prima di dichiarare la modifica pubblicata.


- **2026-11-27** — Creazione del registro centrale e dei puntatori alla ricerca; fotografia del Resonance Playground con Dance/editor, affinità per solo gruppo del tile e problema aperto di bilancio ENERGY. **Nessuna nuova regola di gameplay in questo intervento documentale.**
