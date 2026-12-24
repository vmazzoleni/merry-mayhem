# Merry Mayhem 7.2 · Midnight Edition

## Prima di caricare
1. Conserva il vecchio ZIP. In Firebase apri il progetto merry-mayhem-60242, Realtime Database → Regole. Salva una copia delle regole attuali. Quelle incluse qui conservano le regole dello ZIP 7.1 e aggiungono v72. Se la console ha altre personalizzazioni, conserva anche quelle prima di pubblicare. Incolla il contenuto completo di database.rules.json e premi Pubblica. Mantieni attiva l’autenticazione anonima.
2. In GitHub apri https://github.com/vmazzoleni/merry-mayhem/upload/main e carica insieme tutti i file estratti nella radice. index.html deve stare accanto a player.html. Conferma con Commit changes. Non caricare lo ZIP chiuso. Non serve cancellare i vecchi file.
3. Dopo la pubblicazione Pages apri https://vmazzoleni.github.io/merry-mayhem/?v=72 e verifica la scritta V7.2. Se vedi ancora il vecchio sito chiudi la scheda e riaprila. Per una prova in solitaria scegli Prova con 6 amici virtuali. La prova non usa Firebase.

## Alla cena
- Dal telefono scegli Crea stanza e conferma nome e avatar. Chi crea la stanza controlla la partita anche se cambia nome. Il nome Vane è riservato. Usa sempre lo stesso browser, fuori dalle anteprime di WhatsApp. Apri il link della stanza nello stesso browser per rientrare.
- Condividi il link dal telefono con Invita amici. Sulla TV apri la home, inserisci le quattro lettere e scegli Modalità TV. Se lo schermo è collegato via HDMI selezionalo anche come uscita audio.
- Nella lobby TV premi Attiva audio TV e poi Fullscreen, se disponibile. Ogni volta che ricarichi la TV devi riattivare l’audio. Usa Jazz / MP3, volume musicale ed Effetti sotto Audio TV sul telefono host. Per il volume generale usa il telecomando. In partita i comandi TV spariscono.
- Il jazz originale di 92 secondi viene ripetuto. Se il browser TV consente la selezione di file, Scegli MP3 usa un tuo file presente sul dispositivo che visualizza la TV, anche su chiavetta se accessibile. Non lo carica online. Non trasferisce la musica dal telefono. Ricarica la TV per tornare al jazz. In alternativa, prima del caricamento su GitHub, puoi sostituire jazz.mp3 con un brano che puoi pubblicare. Su GitHub Pages il file sarà pubblico.
- Il ticchettio parte negli ultimi cinque secondi. La campanella accompagna ogni rivelazione e gli applausi il finale. Gli effetti richiedono Web Audio e la decodifica MP3. La demo riproduce l’audio sul dispositivo della prova.
- Aspetta tutti prima di iniziare. Seleziona i giochi nell’ordine desiderato, la quantità e i temi. In partita si entra come spettatori fino alla lobby. Lascia la pagina host in primo piano. L’host gestisce tempo e avanzamento. Se qualcuno chiude la pagina, attendi lo scadere o premi Rivela. Salta non assegna punti.
- Per cambiare nome o avatar torna alla lobby. Animale e due indizi facoltativi suggeriscono un ruolo narrativo. Le due scelte singole non vengono inviate. Plot Twist usa una scena personalizzata in apertura e poi a domande alterne finché ci sono temi nuovi.
- Il codice stanza serve per una serata tra amici. Chi conosce il codice può vedere nomi, ruoli, stato ed esiti. Non inserire dati sensibili. Le stanze restano nel database finché il proprietario non le elimina. Non è un sistema anti-cheat. Se abbandoni la serata, per un nuovo gruppo crea una nuova stanza.

## Punteggi
Plot Twist premia il voto di maggioranza, anche a pari merito. Read My Mind premia chi indovina la scelta del protagonista, che non prende punti per la propria risposta. Quanto sarà premia le stime più vicine. Cultura generale vale 100. Al contrario vale 100 per il numero di successi consecutivi. Un errore interrompe la serie.
Solo negli ultimi due giochi si applica la velocità, calcolata all’arrivo sul server. Casual senza modifiche. Classic +25 a chi indovina per primo, pari merito inclusi. Hardcore anche −25 all’ultima risposta giusta se ce ne sono almeno due e l’ultima non è in parità. La rete può incidere.
Midnight Bonus è facoltativo. Una volta per blocco di massimo 5 domande, dopo Continua, appare una carta sulla TV. Tocca lo stesso seme sul telefono entro 8 secondi per +50. Una sola scelta. Nella prova la prima carta appare dopo la prima domanda. Il bonus fa parte del totale della serata. Il vincitore del round si vede all’ultima domanda normale prima di eventuali bonus finali.
Il catalogo di base è in questions.js e questions-en.js. I ruoli e le scene aggiuntive sono in roles.js.
Per cambiare il look con Claude sostituisci solo noir.css, l’ultimo foglio caricato. Conserva style.css e theme.css.
