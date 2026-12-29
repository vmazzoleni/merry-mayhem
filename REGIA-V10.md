# Grand Hotel Midnight · Regia V10

La TV mostra lo spazio comune. Il telefono guarda verso il basso. La stanza nasce sul telefono che fa da host. La TV non occupa un posto fra i giocatori.

## Copione e materiali

| Passaggio | TV | Telefono | Movimento |
| --- | --- | --- | --- |
| Ingresso | tv.html, immagine lounge.webp e codice di quattro lettere | Home sul parquet | Accesso senza Firebase fino all'invio del codice sulla TV |
| Check-in | salotto.mp4, QR generato localmente, ospiti e programma | Scrivania, nome e ritratto | Il codice sparisce a partita iniziata |
| Camera 407 | landing.webp | Busta da aprire | Battenti in prospettiva, campanella se attivata |
| In servizio | registro.png, ritratti con punti e avanzamento | Missioni, posta, note, sospetti, punti | L'host seleziona Ritratti in Regia |
| Registro | registro.png e valori dettagliati | Scrivania | Cambio di luce |
| Salotto | Solo salotto.mp4, jazz se attivato | Missioni disponibili | Passaggio morbido, immagine di riserva se il video non parte |
| Regole | Ambiente del minigioco | Velluto | Porte e titolo. Inizia round attiva il tempo |
| Quiz | Domanda, tempo residuo e presenti | Risposte sul velluto | Attenuazione della luce. Gli altri voti aggiornano il contatore senza riavviare l'animazione |
| Rivelazione | Stessa sala, risposta, nomi, punti e movimento | Esito personale | Rotazione prospettica e campana |
| Curiosità | Scheda quando esiste per la domanda | Scheda e fonte | Passaggio dopo otto secondi se attivo |
| Intervallo | Pausa e torna in Hotel, poi Salotto o Registro | Riprendi quiz | Tempo residuo e voti conservati se si è partiti dall'Hotel |
| Sospetti e segreti | Archivio, porta 407, dossier a turno | Conferma e rivelazioni | Controllo manuale della regia |
| Finale | Cabaret, vincitori e punti | Registro | Applausi se attivati |

### Mappa dei file

- salotto.mp4 è il filmato fornito, senza audio, 910 × 512, circa 10 secondi. lounge.webp è la riserva. Il loop ripete il video così com'è. Con movimento ridotto resta la foto.
- telefono.png è un'unica tavola di tre strisce uguali. Da sinistra parquet, noce e velluto. Le tre superfici si ritagliano nel browser.
- staff.webp contiene 12 ritratti disposti per mestiere. Le parole sovrapposte alla foto di DaVinci sono state escluse. Doppioni di mestiere riassegnati durante il check-in.
- registro.png e quiz.png sono le due immagini sostituibili. Per ottimizzarle usa DaVinci-V10.txt. Sostituisci i file con vere immagini PNG orizzontali. Evita di cambiare solo l'estensione di un JPEG o WebP.
- Cultura generale usa quiz.png, Plot Twist usa stage.webp, Read My Mind usa archive.webp, Al contrario e il bonus usano billiards.webp, Quanto sarà? usa sky.webp. landing.webp serve anche per l'apertura delle porte.
- Luci e movimento in regia.js. I battenti durano 1,52 s, la luce cambia in 850 ms o in 220 ms durante una domanda. La prospettiva è un effetto grafico su immagini. Non c'è un modello 3D navigabile. La sala non richiede un secondo video.
- Le prove TV includono 19 scene dimostrative. Il codice DEMO è illustrativo. La prova telefono è separata. Solo una stanza reale sincronizza i dispositivi.
- Il browser può rifiutare schermo intero o Wake Lock. Le protezioni del pannello della TV restano attive. Non è garantita la compatibilità di ogni browser Samsung.

## Consegna a Claude, solo quando serve

Per un intervento visivo allega soltanto cinema.css, un'immagine di riferimento e uno screenshot della stessa scena. Esempio di richiesta breve da adattare alla scena.

«Modifica solo la griglia .portraits della TV in cinema.css. Replica la composizione dello screenshot di riferimento. Mantieni 2–12 persone, testi IT/EN, contrasto, animazioni delle porte, focus e prefers-reduced-motion. Nessun cambiamento ai dati o al telefono. Restituisci il solo file cinema.css completo scaricabile, senza anteprime né spiegazioni.»

Per intervenire sul movimento usa regia.js e lo stesso criterio, una scena alla volta. Dopo un intervento JS ricostruire i file di avvio. Il CSS e gli sfondi funzionano subito, senza build.
