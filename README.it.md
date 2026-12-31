# Simulatore di quadricottero

[English](README.md) | **Italiano**

Vola con droni reali dentro i tuoi rilievi 3D. Un simulatore di quadricottero che funziona nel browser, su computer e telefono, senza installare nulla.

**[Provalo subito](https://agespoom.github.io/quadcopter-simulator/)**

![Un drone in volo nella scena di prova](docs/flight.jpg)

- **I tuoi luoghi:** carichi la mesh di un rilievo fotogrammetrico (OBJ, GLB, PLY) e ci voli dentro, con urti contro la geometria vera.
- **Dodici droni:** dal professionale di 6,5 kg al micro di 27 g, tarati su specifiche pubblicate.
- **Fisica reale:** sei gradi di libertà, motori, eliche, batteria, vento ed effetto suolo, 1000 passi al secondo.
- **I tuoi comandi:** stick a video, tastiera o radiocomando USB.
- **Città intere:** 60 tra cui scegliere, come Helsinki, Siviglia, Granada, Lione e Amburgo, caricate mentre voli.
- **Riservato:** i tuoi file restano sul tuo dispositivo.

## Per iniziare

1. Scarica il progetto (**Code > Download ZIP**) ed estrailo.
2. Apri `index.html` con Chrome o Edge.

L'interfaccia è in italiano e in inglese: si cambia da **Menu > Lingua**. Il carattere viene scaricato da Google Fonts; senza connessione si usa quello di sistema.

Per averlo online, pubblica la cartella su un qualsiasi spazio web statico. Con GitHub Pages: **Settings > Pages > Deploy from a branch**. Sui telefoni è necessario, perché non possono aprire direttamente la cartella.

## Guida

### Volare

Parti già in aria, in modalità GPS. Dopo **Riparti** il drone è a terra: porta su lo stick sinistro per decollare.

| Comando | A video / radiocomando (modo 2) | Tastiera |
|---|---|---|
| Quota, o gas in Acro | Stick sinistro, su e giù | W, S |
| Rotazione | Stick sinistro, di lato | A, D |
| Avanti e indietro | Stick destro, su e giù | Frecce su e giù |
| Laterale | Stick destro, di lato | Frecce sinistra e destra |
| Riparti, audio | Pulsanti | R, M |

| Modalità | Che cosa fa |
|---|---|
| **GPS** | Lasci gli stick e il drone resta fermo sul punto |
| **Assetto** | Tiene quota e inclinazione, ma il vento lo porta via |
| **Acro** | Comandi velocità angolari e gas direttamente, senza aiuti |

Il pulsante **Vista** passa da dietro, a bordo, da terra e da vicino.

### Caricare un rilievo

![Scelta del punto di decollo](docs/takeoff.jpg)

![Volo dentro il modello](docs/survey.jpg)

*La casa in queste immagini è un modello di prova, non un rilievo vero.*

1. Premi **Carica** e seleziona tutti i file insieme: OBJ, MTL e immagini. Va bene anche uno ZIP, e così GLB, glTF e PLY con facce. Sul computer puoi anche trascinarli nella pagina.
2. Tocca il punto di decollo. Se il modello è coricato, premi **Raddrizza**.
3. Premi **Vola da qui**.

Da sapere:

- Le coordinate georeferenziate vanno bene così come sono.
- Le nuvole di punti (LAS, LAZ, E57) non funzionano: esporta una mesh.
- I GLB compressi con Draco o meshopt non funzionano: esportali senza compressione.
- Sul telefono inizia con meno di 1 milione di triangoli. Le texture vengono ridotte da sole.
- Quando carichi un rilievo il vento va a zero, perché i muri ti riparano solo in parte.
- L'unità di misura e l'asse verticale si cambiano da **Menu > Scena**.

### Sorvolare una città

In **Menu > Città da sorvolare** scegli una città e premi **Vai**. Scegli un luogo o tocca la mappa, poi premi **Vola da qui**. L'intera città arriva mentre voli: dettaglio massimo attorno al drone, pezzi più leggeri in lontananza. Non c'è nulla da scaricare, ma serve internet e il traffico è molto: evita la rete mobile.

| Paese | Città | Fonte e licenza |
| --- | --- | --- |
| Finlandia | Helsinki | City of Helsinki, CC BY 4.0 |
| Spagna | 31 centri di Andalusia, Estremadura e Murcia | IGN, PNOA 3D 2025, CC BY 4.0 |
| Germania | Amburgo | LGV Hamburg, dl-de/by-2-0 |
| Germania | 22 centri del Brandeburgo, tra cui Potsdam | GeoBasis-DE/LGB, dl-de/by-2-0 |
| Francia | Lione, Strasburgo, Lilla, Clermont-Ferrand | Enti locali e CRAIG, Licence Ouverte 2.0 |
| Lussemburgo | Lussemburgo | ACT, CC0 |

La dicitura di ogni città compare in basso sullo schermo: mantienila nelle immagini e nei video che condividi. Ogni città dipende dal proprio server pubblico, quindi può capitare che una non risponda per un po'. `tools/check-cities.html` le controlla tutte.

#### Città da scaricare

Alcune città pubblicano mesh 3D fotorealistiche come dati aperti. Helsinki, per esempio, si scarica dal suo [servizio di mappe](https://kartta.hel.fi): apri **Layers > 3D City Models > Triangle Mesh Model**, scegli la mesh OBJ e fai clic su una zona.

- Carica lo ZIP così com'è, oppure seleziona insieme più ZIP di zone vicine: vengono uniti in un'unica scena.
- I pacchetti con livelli di dettaglio sono supportati. Viene usato il livello più fine che sta in memoria.
- Inizia con poche zone vicine: ogni riquadro di Helsinki è largo circa 150 m e può contenere quasi un milione di triangoli.
- Usa un computer, perché sono file pesanti. Controlla la licenza dei dati prima di condividere immagini o video.

### Radiocomando USB

1. Collegalo con un cavo USB **dati**, accendilo e muovi uno stick.
2. Segui la calibrazione: riconosce da sola assi e versi e li ricorda.
3. Dal Menu puoi assegnare i tasti a modalità, vista e riavvio.

Funziona con i radiocomandi che il sistema vede come joystick o gamepad. In Acro togli la molla del gas, se il tuo la ha regolabile. Se il segnale si perde in volo, il drone passa in GPS e resta sul posto, poi ti restituisce comando e modalità appena il radiocomando torna. Il Menu mostra quante volte è successo e per quanto. Su Android dipende dal telefono; iPhone accetta solo i gamepad comuni, come Xbox o PlayStation.

### Registro di volo

Il simulatore tiene sempre in memoria gli ultimi 15 minuti (8 su telefono): letture grezze del radiocomando, comandi, ciò che il controllore di volo chiede e ciò che il drone fa. **Menu > Registro di volo** elenca le anomalie trovate, come un radiocomando sparito o un drone che non segue il comando. Quando qualcosa non va premi **L**, o il tasto del radiocomando assegnato a “Segna nel registro”, poi salva il registro in CSV prima di chiudere la pagina. Nulla viene inviato.

### Se va a scatti

Apri **Menu > Grafica**. Vedi i fotogrammi al secondo e quale scheda video è in uso. Se un portatile Windows usa quella integrata, imposta il browser su **Prestazioni elevate** nelle impostazioni grafiche di Windows. Altrimenti abbassa la qualità o la dimensione delle texture.

## Droni

![I dodici droni](docs/drones.jpg)

| Drone | Peso | Autonomia usata | Velocità massima | Specifiche |
|---|---|---|---|---|
| DJI Matrice 350 RTK | 6,47 kg | 50 min * | 23 m/s | [DJI](https://enterprise.dji.com/matrice-350-rtk/specs) |
| DJI Matrice 4E | 1,22 kg | 42 min | 21 m/s | [DJI](https://enterprise.dji.com/matrice-4-series/specs) |
| DJI Mavic 3 Enterprise | 915 g | 38 min | 21 m/s | [DJI](https://enterprise.dji.com/mavic-3-enterprise/specs) |
| DJI Phantom 4 RTK | 1,39 kg | 28 min * | 16 m/s | [DJI](https://enterprise.dji.com/phantom-4-rtk/specs) |
| DJI Mini 4 Pro | 249 g | 30 min | 16 m/s | [DJI](https://www.dji.com/mini-4-pro/specs) |
| DJI Neo | 135 g | 18 min | 16 m/s | [DJI](https://www.dji.com/neo/specs) |
| Ryze Tello | 80 g | 11,5 min * | 8 m/s | [Dr Drone](https://drdrone.ca/pages/tello-technical-specifications) |
| DJI Avata 2 | 377 g | 21 min | 27 m/s | [DJI](https://www.dji.com/avata-2/specs) |
| iFlight Nazgul Evoque F5 | 695 g | 8 min | 53 m/s | [iFlight](https://shop.iflight.com/Nazgul-Evoque-F5-V2-6S-Pro1954) |
| BETAFPV Meteor75 Pro | 45 g | 6,5 min | 15 m/s * | [BETAFPV](https://betafpv.com/collections/all/products/meteor75-pro-brushless-whoop-quadcopter) |
| BETAFPV Meteor65 Pro | 31 g * | 4,5 min | 12 m/s * | [Tiny Whoop](https://www.tinywhoop.com/products/meteor65-pro-2022) |
| Bitcraze Crazyflie 2.1 | 27 g | 7 min | 5 m/s * | [Bitcraze](https://www.bitcraze.io/products/crazyflie-2-1) |

\* Stimato. Il Menu elenca per ogni drone ciò che è stimato. Motori e resistenza dell'aria sono tarati perché il drone simulato rispetti questi valori: l'autonomia torna entro il 12%.

## Limiti

- L'errore di posizione è una deriva lenta casuale, non una simulazione dei satelliti.
- Gli ostacoli riparano dal vento in modo semplificato: l'aria non scorre attorno agli edifici.
- Gli oggetti sottili, come i cavi, spesso mancano nella fotogrammetria: nel simulatore ci passi attraverso.
- È un simulatore per divertirsi e fare pratica. Non usarlo per decidere se un volo reale è sicuro.

## Per chi sviluppa

JavaScript semplice, senza compilazione. Il motore fisico (`js/engine.js`) e il lettore di mesh con gli urti (`js/mesh.js`) non hanno dipendenze e girano anche in Node.

```
npm test             fisica, urti, lettura dei file, traduzioni
npm run build        impacchetta tutto in dist/QuadcopterSimulator.html
npm run calibrate    calcola i parametri dei droni dai dati pubblicati
```

Per aggiungere una lingua, aggiungi un blocco in `js/i18n.js` e una voce in `index.html`. Per aggiungere un drone, vedi `tools/calibrate.js`.

## Licenza

Copyright © 2026 Alessandro Puddinu. Distribuito con la [PolyForm Noncommercial License 1.0.0](LICENSE.md): puoi usarlo, studiarlo, modificarlo e condividerlo per qualsiasi scopo non commerciale, mantenendo licenza e nota di copyright. L'uso commerciale non è consentito senza il permesso dell'autore. Fa fede il testo inglese della licenza.

Include three.js, 3DTilesRendererJS e il decodificatore Draco, che mantengono le proprie licenze: vedi [codice di terzi](vendor/THIRD-PARTY.md).

Le forme 3D sono generiche per tipologia di drone, con le misure reali: non sono riproduzioni dei prodotti. Nomi e marchi appartengono ai rispettivi proprietari. Il progetto non è affiliato a loro né approvato da loro.
