// Spiegazioni del pannello, in parole semplici. Le mostra pannello.js.
// GUIDA: una «i» per voce. Chiave = percorso del dato, con * al posto dei numeri, oppure un nome scelto in pannello.js.
//   [titolo, spiegazione, [[caso particolare, risposta], …]]
// AIUTO: la pagina «Aiuto». Ogni domanda: [domanda, risposta, pagina da aprire, testo del collegamento]
window.GUIDA = {
  // ---- Ordine ----
  posizione: ["Spostare una voce", "Il numero nella casella è il posto che occupa. Scrivi quello che vuoi e premi Invio: 1 è il primo, le altre voci scalano da sole.", [
    ["Voglio metterla per prima", "Scrivi 1."],
    ["Voglio metterla per ultima", "Scrivi un numero alto, per esempio 99: va in fondo."],
    ["Posso trascinarla?", "Sì, dal computer: prendi i sei puntini a sinistra del numero e lasciala sopra la voce di cui vuole il posto. Dal telefono usa il numero o le frecce."],
    ["Che cosa fanno i pulsanti come «Dalla A alla Z»?", "Riordinano tutto l'elenco in un colpo. Poi puoi rifinire a mano. Se non ti piace, premi «Annulla» in basso."],
    ["L'ordine resta così per sempre?", "Sì, finché non lo cambi. Una voce nuova va in cima o in fondo: spostala tu dove preferisci."],
    ["Il sito cambia subito?", "No, come per tutto il resto: solo quando pubblichi."]]],
  ordine: ["Ordine nelle pagine", "Il sito mostra le stesse cose in pagine diverse, e ogni pagina può avere il suo ordine. Qui trovi tutti gli elenchi che si possono ordinare e dove si vedono.", [
    ["Da dove comincio?", "Da «Che cosa vedono prima le aziende» e dalla pagina iniziale: sono i posti più visti."],
    ["Se sposto un servizio qui, si sposta dappertutto?", "No. Ogni elenco è separato: cambia solo la pagina indicata accanto."],
    ["Un servizio nascosto conta?", "Resta nell'elenco con la scritta «nascosto», ma sul sito il suo posto lo prende il successivo."]]],
  "fila-enti": ["L'ordine per gli enti pubblici", "Quando un visitatore sceglie «Enti pubblici», il sito gli mostra prima questi servizi, in quest'ordine.", [
    ["Perché alcuni servizi non si possono aggiungere?", "Qui ci sono solo quelli segnati «È nel catalogo MePA». Per aggiungerne un altro, apri il servizio, scheda «Dove compare»."],
    ["Se tolgo un servizio da qui sparisce dal sito?", "No: per gli enti viene dopo quelli in elenco."]]],
  "fila-home": ["Servizi nella pagina iniziale", "È ciò che vede chi arriva e non ha ancora detto se è un'azienda o un ente. Si vedono i primi otto.", [
    ["La rilegatura delle delibere non compare fra gli otto", "È giusto: nella pagina iniziale c'è già, con la foto grande «Per gli enti pubblici»."],
    ["Voglio togliere un servizio da qui", "Premi la ✕: esce dalla pagina iniziale, ma resta nella pagina Servizi."]]],
  "fila-lavori": ["Lavori nella pagina iniziale", "Scegli quali fotografie si vedono sotto «Lavori usciti dalla bottega» e in che ordine.", [
    ["Quanti ne metto?", "Quattro riempiono bene una riga. Con otto ne fai due."],
    ["Un lavoro non c'è fra quelli da aggiungere", "Gli manca la foto. Aggiungila nella pagina del lavoro."],
    ["Li tolgo tutti: che cosa si vede?", "I primi quattro dell'elenco «Lavori eseguiti»."]]],
  "libri-extra.primi": ["In cima al catalogo", "I libri che vuoi far vedere per primi a chi apre il catalogo, nell'ordine che scegli tu. Per esempio un titolo da spingere o un'uscita importante.", [
    ["E i libri dei corsi?", "Vengono subito dopo questi. Se un libro è in tutti e due gli elenchi, conta questo."],
    ["Devo ordinare tutti i libri?", "No. Ne bastano pochi: gli altri si mettono da soli, dal più recente."],
    ["Chi visita può cambiare l'ordine?", "Sì: può scegliere per titolo, per anno o per prezzo. Il tuo ordine è quello di partenza."]]],
  "libri-extra.vetrina": ["Nella pagina iniziale", "Le copertine che si vedono nella pagina iniziale della casa editrice. Se non scegli niente, il sito mostra i sei libri più recenti.", [
    ["Quanti ne metto?", "Sei, come adesso."],
    ["Voglio tornare alle novità automatiche", "Togli tutti i libri dall'elenco: il sito ricomincia a mostrare gli ultimi usciti."],
    ["Un libro è esaurito", "Puoi lasciarlo, ma chi clicca non potrà ordinarlo: meglio sostituirlo."]]],
  "collane.*.ordine": ["Libri di una collana", "Nella pagina della collana questi vengono per primi. Utile quando i volumi sono numerati, o quando uno è il più importante.", [
    ["Non tocco niente", "Va bene: i libri restano dal più recente al più vecchio."],
    ["Un libro della collana non c'è", "Si possono scegliere solo quelli visibili sul sito e con l'ISBN."]]],
  "ordine-finiture": ["Ordine dei materiali", "Decide in che ordine si presentano Opaco, Lucido, Effetto pelle e gli altri. I colori dentro ogni materiale si ordinano a parte, nell'elenco qui sotto.", [
    ["I prezzi cambiano?", "No. Ogni materiale porta con sé il suo prezzo."]]],

  // ---- Campi aggiunti ----
  campi: ["Campi in più", "Per dire qualcosa che nel pannello non è previsto. Ogni campo ha un nome e un valore: per esempio «Formato» e «21 × 29,7 cm». Sul sito si leggono insieme agli altri dati della voce.", [
    ["Quanti ne posso aggiungere?", "Fino a quaranta, ma tre o quattro si leggono meglio."],
    ["Voglio lo stesso campo su più voci", "Usa sempre lo stesso nome. Quelli già usati compaiono come pulsanti qui sotto: basta un clic."],
    ["Lo voglio togliere", "Premi la ✕ accanto. Se ti serve solo nasconderlo per un po', cancella il valore: senza valore non si vede."],
    ["Che cosa non va scritto qui", "Numeri di telefono, email, dati riservati e nomi di clienti senza il loro permesso scritto. Quello che scrivi diventa pubblico."]]],
  "campi.nome": ["Nome del campo", "Una o due parole, con la maiuscola all'inizio. Per esempio: Carta, Tiratura, Garanzia, Pagine.", [
    ["Ho sbagliato a scriverlo", "Correggilo qui. Se lo stesso campo c'è anche in altre voci, va corretto in ognuna."],
    ["Lascio vuoto il nome", "Il pannello te lo segnala prima di pubblicare: un valore senza nome non si capirebbe."]]],
  "campi.valore": ["Che cosa si legge", "Il dato, breve. Se serve una frase intera, meglio usare la descrizione.", [
    ["Non so ancora che cosa scrivere", "Lascia vuoto: finché manca, sul sito il campo non compare."]]],
  "campo-a-tutti": ["Aggiungi anche a tutti gli altri", "Mette questo campo, ancora vuoto, in tutte le voci dello stesso elenco. Poi lo compili dove serve.", [
    ["Si riempie con lo stesso valore?", "No, resta vuoto: ogni voce ha il suo."],
    ["Quelle che lascio vuote?", "Sul sito non cambiano."],
    ["Ho cambiato idea", "Premi «Annulla» in basso, oppure annulla le modifiche in «Rivedi»."]]],

  // ---- Sezioni aggiunte ----
  sezioni: ["Sezioni aggiunte", "Un pezzo di pagina scritto da te: titolo, testo, foto e, se vuoi, un collegamento. Le parti che il sito ha già restano dove sono.", [
    ["Posso rovinare la pagina?", "No. Il sito dà lui alla sezione i caratteri e gli spazi giusti. Se non ti piace, la nascondi o la elimini."],
    ["È per le ferie?", "Per quelle c'è già l'avviso di chiusura, nella pagina Inizio: va online subito e sparisce da solo."],
    ["Voglio cambiare un testo che c'è già", "Quelli stanno in «Testi delle pagine». Qui si aggiungono solo parti nuove."],
    ["Ne ho più di una nella stessa pagina", "Se sono nello stesso punto, seguono l'ordine di questo elenco."]]],
  sezione: ["Una sezione", "Nasce nascosta: la scrivi con calma e la rendi visibile alla fine.", [
    ["«Duplica» a che cosa serve?", "A riusare la stessa sezione in un'altra pagina: fai la copia, cambi la pagina e la rendi visibile."],
    ["Mi serve ogni anno", "Non eliminarla: nascondila e riaccendila l'anno dopo."]]],
  "sezione.pagina": ["In quale pagina", "La pagina del sito in cui si legge questa sezione. Può stare in una pagina sola.", [
    ["La voglio in due pagine", "Premi «Duplica» in alto e nella copia scegli l'altra pagina."],
    ["Non trovo una pagina", "Nelle pagine legali e nei moduli non si aggiunge niente, per non creare confusione."]]],
  "sezione.prima": ["In quale punto", "La sezione si mette davanti alla parte che scegli, oppure in fondo alla pagina.", [
    ["Quella parte un giorno sparisce", "La sezione non si perde: va in fondo alla pagina."],
    ["La voglio proprio in cima", "Scegli la prima parte dell'elenco. Il titolo della pagina resta sempre sopra."]]],
  "sezione.visibile": ["Visibile sul sito", "Spenta: la vedi solo tu, qui. Accesa: va online quando pubblichi.", [
    ["Vale solo per qualche giorno", "Le sezioni non hanno una data di fine: quando non serve più, spegnila e pubblica."]]],
  "sezione.titolo": ["Titolo", "Poche parole che dicono subito di che cosa si parla. È obbligatorio per rendere visibile la sezione."],
  "sezione.testo": ["Testo", "Scrivi come parleresti a un cliente al banco. Per cominciare un nuovo paragrafo lascia una riga vuota.", [
    ["Posso usare il grassetto?", "No, il testo è semplice. Per mettere in evidenza un dato usa i campi in più: nome e valore."],
    ["Devo scriverlo per forza?", "No: bastano il titolo e una foto, oppure il titolo e un campo in più."]]],
  "sezione.vai": ["Collegamento", "Una scritta su cui cliccare, in fondo alla sezione, che porta a un'altra pagina del sito. Servono tutte e due: la scritta e la pagina.", [
    ["Non mi serve", "Lascia vuota la scritta e scegli «Nessuna»."],
    ["Voglio mandare a un altro sito", "Da qui si può collegare solo una pagina dello stesso sito."]]],
  "sezione.foto": ["Foto della sezione", "Facoltative. Con una si vede grande, con più di una si affiancano.", [
    ["Si riconosce una persona", "Prima chiedile il permesso scritto."]]],
  // ---- Pannello e pubblicazione ----
  prova: ["Pannello in prova", "Serve per prendere confidenza. Puoi cambiare, cancellare e premere «Pubblica»: il sito resta com'è.", [
    ["Le mie prove restano salvate?", "Sì, ma solo in questo browser. Per ripartire da zero apri «Versioni» e scegli «Cancella le mie modifiche»."],
    ["Come capisco quando è vero?", "Questo riquadro giallo sparisce e in «Versioni» compaiono le tue pubblicazioni."]]],
  inizio: ["Come funziona il pannello", "Cambi quello che vuoi, con calma. Il sito si aggiorna solo quando premi «Pubblica». L'unica eccezione è l'avviso di chiusura, che va online subito.", [
    ["E se sbaglio?", "Prima di pubblicare annulli la singola modifica da «Rivedi». Dopo, torni a com'era prima da «Versioni»."],
    ["Devo salvare?", "No. Quello che scrivi si conserva da solo in questo browser, anche se chiudi la pagina."],
    ["Devo compilare tutto?", "No. Quello che manca il sito non lo mostra, oppure scrive «su preventivo»."]]],
  pubblica: ["Pubblicare", "Manda online tutte le modifiche in attesa. Il sito si aggiorna di solito in pochi minuti: intanto puoi chiudere questa pagina.", [
    ["Voglio pubblicarne solo una", "Apri «Rivedi» e premi «Annulla» accanto a quelle che non vuoi. Attenzione: quelle annullate andranno riscritte."],
    ["Il sito mostra ancora la versione vecchia", "Aspetta qualche minuto e ricarica la pagina del sito."],
    ["E se qualcosa va storto?", "Il sito resta com'era e il pannello te lo scrive in questa barra."]]],
  rivedi: ["Rivedere prima di pubblicare", "Qui trovi ogni modifica: in rosso com'era, in verde come diventa. Clicca sul titolo per tornare a quel punto.", [
    ["Compare un riquadro rosso", "Manca qualcosa di necessario, per esempio un nome. Clicca sulla riga: ti porta al punto da sistemare."],
    ["C'è una modifica che non ricordo", "Premi «Annulla» accanto: quella voce torna com'è oggi sul sito, le altre restano."]]],
  mancanti: ["Da completare", "È un promemoria, non un elenco di errori. Il sito funziona anche così: completa quando hai i dati.", [
    ["Per un servizio non voglio dare un prezzo", "Va bene: lascia vuoto, il sito scrive «su preventivo». La voce resta in questo elenco e puoi ignorarla."],
    ["«In scadenza» che cosa vuol dire?", "Che un documento con una data di scadenza sta per finire la sua validità, o l'ha già finita. Carica quello nuovo e cambia la data."]]],
  versioni: ["Tornare indietro", "Ogni volta che pubblichi, il pannello conserva una copia. «Torna a questa versione» rimette testi, prezzi e foto com'erano quel giorno.", [
    ["Perdo quello che ho fatto dopo?", "No: anche il ritorno indietro diventa una versione, quindi puoi tornare di nuovo avanti."],
    ["Ho modifiche non ancora pubblicate", "Pubblicale prima: tornando a una versione precedente si cancellano."],
    ["C'è scritto «Tesi»", "Il sito delle tesi ha le sue versioni: tornare indietro lì non tocca gli altri due siti, e viceversa."],
    ["Quante versioni vedo?", "Le ultime trenta del sito delle tesi e le ultime trenta degli altri due."]]],
  ricomincia: ["Ripartire dal sito attuale", "Butta via le modifiche in attesa e ricarica quello che si vede oggi sul sito. Il sito non cambia.", [
    ["Quando serve?", "Quando hai fatto delle prove e vuoi ripartire pulito, oppure quando il pannello avvisa che qualcun altro ha pubblicato nella stessa sezione."]]],

  // ---- Avviso di chiusura ----
  avviso: ["Avviso di chiusura", "Una striscia in cima a tutte le pagine di questo sito, per ferie, malattia o chiusure improvvise. Chi vuole può comunque chiederti un preventivo.", [
    ["Lo preparo prima delle ferie", "Scrivi le due date e accendilo oggi: compare e sparisce da solo nei giorni giusti."],
    ["Non so quando riapro", "Lascia vuota la data di fine e spegnilo quando torni."],
    ["Chiudo solo una mattina", "Metti la stessa data in «Dal» e «Al» e scrivi l'orario nel testo."],
    ["Compare anche negli altri siti?", "No, solo in questo per aziende ed enti."],
    ["Risponde anche alle email?", "Non ancora. Si potrà fare quando la posta sarà collegata al sito."]]],
  "avviso.dal": ["Primo giorno", "Il giorno in cui l'avviso comincia a vedersi. Vuoto: si vede appena lo accendi."],
  "avviso.al": ["Ultimo giorno", "L'ultimo giorno in cui si vede, compreso. Il giorno dopo sparisce da solo."],
  "avviso.testo": ["Testo dell'avviso", "Bastano due frasi: fino a quando chiudi e quando rispondi. Per esempio: «Chiusi fino al 25 agosto. Rispondiamo ai preventivi dal 26».", [
    ["Devo scrivere il motivo?", "No, non serve. Evita dettagli personali."]]],

  // ---- Servizi ----
  servizi: ["Servizi", "Ogni riga è una pagina del sito. Clicca sul nome per cambiarla; con il numero del posto, o con le frecce, decidi l'ordine in cui si vede.", [
    ["Per ora non lo faccio più", "Non eliminarlo: aprilo, vai in «Dove compare» e spegni «Visibile sul sito». Resta qui, pronto per quando serve."],
    ["Ne voglio uno simile a un altro", "Apri quello che c'è già e premi «Duplica»: cambi solo le differenze."],
    ["Differenza con «Quaderni, doni e aziende»?", "Un servizio ha la sua pagina, con prezzi, tempi e domande. Un prodotto è solo una foto con il nome, che porta al configuratore o al preventivo."]]],
  "nuovo-servizio": ["Un servizio nuovo", "Nasce nascosto: lo prepari con calma e lo rendi visibile alla fine, da «Dove compare».", [
    ["È anche sul MePA", "Dagli lo stesso nome che ha nel catalogo MePA: gli uffici lo cercano così."]]],
  servizio: ["La pagina di un servizio", "Le schede qui sotto dividono prezzi, foto, descrizione, dove compare e domande. Puoi compilarne una sola e tornare un altro giorno.", [
    ["«Duplica» che cosa copia?", "Tutto tranne il codice MePA, che è diverso per ogni articolo. La copia nasce nascosta."],
    ["«Elimina» è definitivo?", "Puoi premere «Annulla» subito, oppure annullare da «Rivedi» finché non pubblichi. Dopo, da «Versioni». Se hai dubbi, nascondilo e basta."],
    ["Che cosa succede ai suoi lavori eseguiti?", "Restano nella pagina dei lavori, solo senza il collegamento a questo servizio."]]],
  "prezzi.prodotti.*.da": ["Prezzo di partenza", "Il prezzo più basso a cui fai questo lavoro, a pezzo e senza IVA. Nel sito si legge «da 18 €».", [
    ["Dipende troppo dal lavoro", "Lascia vuoto: il sito scrive «su preventivo»."],
    ["È un prezzo che mi impegna?", "No: le condizioni di vendita dicono che i prezzi del sito sono indicativi. Vale il preventivo che mandi."],
    ["Lo offro gratis", "Non scrivere 0, si leggerebbe «da 0 €». Lascia vuoto e spiegalo nella descrizione."],
    ["Come scrivo i centesimi?", "Con la virgola: 12,50."]]],
  "prezzi.prodotti.*.codice": ["Codice MePA", "Il codice che questo articolo ha nel tuo catalogo sul MePA. Aiuta gli uffici pubblici a trovarlo senza sbagliare.", [
    ["Dove lo trovo?", "Nel tuo catalogo su acquistinretepa.it, accanto all'articolo."],
    ["Non ce l'ho ancora", "Lascia vuoto: nel sito il codice non compare."],
    ["L'ho cambiato sul MePA", "Cambialo anche qui: i due non sono collegati."]]],
  tempi: ["Tre tempi di consegna", "Lo stesso lavoro a tre velocità. Programmata: la data si decide molto prima e costa meno. Normale: una scadenza ordinaria. Urgente: data vicina, prezzo più alto.", [
    ["Come conto i giorni?", "In giorni lavorativi: sabato, domenica e feste non si contano. Se hai dubbi, scrivine qualcuno in più."],
    ["«Da» e «A»?", "Il prezzo più basso e il più alto per quella consegna. Se ne hai uno solo, scrivi «Da» e lascia vuoto «A»."],
    ["Un tempo non lo offro", "Lascia vuote le sue caselle: si legge «su preventivo». Per questo lavoro non ne offri nessuno? Spegni l'interruttore qui sotto."]]],
  "forniture.prodotti.*.senza_tempi": ["Mostrare i tre tempi", "Spegnilo per i lavori in cui i tre tempi non hanno senso. Spariscono dalla pagina, e con loro il pulsante «Chiedi un campione».", [
    ["Perdo i numeri già scritti?", "No, tornano se lo riaccendi."]]],
  "forniture.prodotti.*.foto": ["Foto del servizio", "La prima è quella che si vede negli elenchi. Meglio foto orizzontali, con luce naturale e uno sfondo semplice. Con il numero del posto, o con le frecce, cambi l'ordine.", [
    ["Non ho una foto di questo lavoro", "Lascia vuoto: se c'è un lavoro eseguito collegato, il sito usa la foto di quello."],
    ["Nella foto si legge un nome o un documento", "Non caricarla, oppure copri la parte che si legge. Vale anche per i volti di chi non ti ha dato il permesso."],
    ["La foto è pesante", "Non importa: il pannello la rimpicciolisce e toglie i dati nascosti, come il luogo dello scatto. L'originale resta a te."],
    ["Il pannello non la legge", "Alcune foto dell'iPhone hanno un formato particolare. Salvala come JPG e riprova."]]],
  "foto.testo": ["Che cosa si vede", "Una frase che descrive la foto. La ascolta chi non vede e la legge Google. Per esempio: «Dorsi in tela blu con titolo in oro».", [
    ["È obbligatorio?", "No, ma bastano poche parole e rende il sito accessibile a tutti."]]],
  "forniture.prodotti.*.nome": ["Nome del servizio", "È il titolo negli elenchi, nel menu del preventivo e nella pagina.", [
    ["È sul MePA", "Usa lo stesso nome del catalogo, così l'ufficio acquisti lo riconosce."],
    ["Se lo cambio, i vecchi collegamenti funzionano?", "Sì, l'indirizzo della pagina resta lo stesso."]]],
  "forniture.prodotti.*.breve": ["Descrizione breve", "Una frase sotto il titolo, in cima alla pagina del servizio. Di' che cosa riceve il cliente, non come lavori."],
  "forniture.prodotti.*.risposta": ["Presentazione", "Una o due frasi per chi non è ancora sul sito: si leggono nei risultati di Google e nell'email che il cliente inoltra al suo ufficio acquisti.", [
    ["Nella pagina non la vedo", "È giusto così: nella pagina si legge la descrizione breve."],
    ["Google mostra ancora il testo vecchio", "Decide Google quando aggiornarsi: possono volerci giorni o settimane."]]],
  "forniture.prodotti.*.voci": ["Che cosa comprende", "Un elenco puntato: materiali, finiture, quello che è incluso nel prezzo. Il cliente lo apre nei dettagli della pagina.", [
    ["Una cosa è a parte", "Scrivilo: «Spedizione esclusa» evita malintesi."]]],
  "forniture.prodotti.*.titolo": ["Titolo diverso dal nome", "Serve se il nome del MePA è troppo tecnico. Negli elenchi resta il nome, in cima alla pagina si legge questo.", [
    ["Non mi serve", "Lascia vuoto."]]],
  "forniture.prodotti.*.nascosto": ["Visibile sul sito", "Spento, il servizio sparisce dal sito ma resta qui con tutti i dati. È il modo più sicuro per toglierlo.", [
    ["È un lavoro solo di stagione", "Spegnilo quando finisce e riaccendilo l'anno dopo."],
    ["Chi aveva salvato il collegamento?", "Trova una pagina che dice che l'indirizzo non c'è più, con il modo per proseguire."]]],
  "forniture.prodotti.*.mepa": ["È nel catalogo MePA", "Accendilo se un ente può ordinarlo sul MePA. La pagina lo dice e aggiunge le spiegazioni per chi compra.", [
    ["L'ho tolto dal MePA", "Spegnilo anche qui: un ufficio potrebbe cercarlo e non trovarlo."],
    ["È ancora in approvazione", "Aspetta ad accenderlo."]]],
  "forniture.prodotti.*.aziende": ["Nella pagina per le aziende", "Accendilo per i lavori che interessano alle aziende. Uno stesso servizio può stare sia lì sia nelle pagine per gli enti.", [
    ["Voglio che sia tra i primi", "L'ordine si decide in «Ordine nelle pagine», scheda «Aziende»."]]],
  "forniture.prodotti.*.configura": ["Collegato al configuratore", "Aggiunge alla pagina il collegamento per comporre quaderni e album. Accendilo solo per quel tipo di lavori."],
  in_evidenza: ["Pagina iniziale", "Mette il servizio tra quelli della pagina iniziale. Se ne vedono otto, nell'ordine che scegli tu.", [
    ["Ne ho scelti più di otto", "Si vedono i primi otto. Per far salire un servizio apri «Ordine nelle pagine» e poi «Servizi nella pagina iniziale»."],
    ["Le delibere non compaiono lì", "Hanno già il riquadro grande per gli enti pubblici."],
    ["Un'azienda vede altro", "Se il visitatore sceglie «Aziende», compaiono i primi otto che hai messo in fila per le aziende."]]],
  "forniture.prodotti.*.enti": ["Pagine per tipo di ente", "Il sito ha una pagina per biblioteche, archivi, comuni, università e musei. Scegli in quali mostrare questo servizio: anche più di una, o nessuna."],
  "forniture.prodotti.*.domande": ["Domande nel preventivo", "Quello che ti serve sapere per fare il prezzo. Il cliente risponde nel modulo e tu eviti un giro di email.", [
    ["Quante ne metto?", "Due o tre. Con troppe domande si rinuncia."],
    ["Il cliente non sa rispondere", "Aggiungi tra le risposte «Non so ancora» oppure «Mi consigliate voi»."]]],
  faq: ["Domande frequenti", "Le domande che ti fanno sempre al telefono, con la tua risposta. Si aprono con un clic in fondo alla pagina.", [
    ["Non ne ho", "Lascia vuoto: il blocco non compare."],
    ["Ci sono parole fra graffe", "Per esempio {ordine_minimo}: il sito ci mette il dato aggiornato. Lasciale come sono."]]],
  anteprima: ["Anteprima", "Il riquadro come si vede negli elenchi del sito. Cambia mentre scrivi, ma il sito vero cambia solo quando pubblichi."],

  // ---- Listino ----
  listino: ["Il listino", "Tutti i prezzi in una tabella sola. Sono gli stessi che trovi dentro ogni servizio: cambiarli qui o là è uguale.", [
    ["Posso lasciare dei vuoti?", "Sì, diventano «su preventivo»."],
    ["Devo scrivere il simbolo dell'euro?", "No, bastano i numeri. Per i centesimi usa la virgola."],
    ["Sono con o senza IVA?", "Senza. Il sito lo scrive accanto al prezzo."]]],
  "listino-tempi": ["Giorni, da e a", "Per ogni consegna: quanti giorni lavorativi servono e tra quale prezzo e quale prezzo si sta. Se il prezzo è uno solo, compila «da» e lascia vuoto «a»."],
  aumenta: ["Cambiare tutti i prezzi insieme", "Per un aumento generale: scrivi 5 per aumentare del 5%, -3 per ridurre del 3%. Cambia solo i prezzi già scritti; le caselle vuote restano vuote.", [
    ["Ho sbagliato percentuale", "Premi «Annulla» nel messaggio che compare. Non togliere il 5% per rimediare a un aumento del 5%: i conti non tornano uguali."],
    ["L'ho premuto due volte", "L'aumento si è sommato. Annulla la seconda, oppure annulla le modifiche ai prezzi da «Rivedi»."],
    ["Cambiano anche sul MePA?", "No, là vanno aggiornati a parte. Ricordati di tenerli uguali."]]],
  arrotonda: ["Arrotondare", "Dopo l'aumento un prezzo può diventare 18,37 €. Con «50 centesimi» diventa 18,50 €, con «1 euro» 18 €."],
  "giorni-insieme": ["Giorni uguali per tutti", "Scrive lo stesso numero di giorni in tutti i servizi. Con «Solo dove mancano» quelli che hai già scritto non si toccano."],

  // ---- Prodotti per aziende ----
  prodotti: ["Quaderni, doni e prodotti", "Pezzi della legatoria mostrati con una foto e una frase. Chi clicca li compone nel configuratore oppure chiede il preventivo.", [
    ["«Da confermare» che cosa vuol dire?", "Che nel sito pubblico non c'è ancora. Aprilo e accendi «Va nel sito pubblico» quando sei d'accordo."],
    ["Dove metto il prezzo?", "Qui non c'è: chi è interessato riceve un preventivo."],
    ["Ne ho uno solo, è un pezzo unico", "Meglio tra i «Lavori eseguiti»: qui vanno le cose che puoi rifare."]]],
  "prodotti.prodotti.*.foto": ["Foto del prodotto", "Ne basta una bella: il sito mostra la prima. Senza foto il prodotto compare solo per nome, nell'elenco «Anche». Con la prima foto passa fra gli altri.", [
    ["C'è il logo di un cliente", "Serve il suo permesso scritto. Altrimenti fotografa un pezzo senza logo."]]],
  "prodotti.prodotti.*.nome": ["Nome del prodotto", "Come lo chiamerebbe un cliente: «Agende con il tuo logo» è meglio di «Agenda modello 3»."],
  "prodotti.prodotti.*.testo": ["Una frase", "Che cos'è o che cosa si può personalizzare, in meno di dieci parole."],
  "prodotti.prodotti.*.configura": ["Quando si clicca", "Scegli il configuratore se il cliente può comporlo da solo, con materiale, colore e scritta. Altrimenti scegli il preventivo.", [
    ["È una busta, una scatola o altro", "Scegli il preventivo: il configuratore conosce solo quaderni, agende, diari e album."]]],
  "prodotti.prodotti.*.servizio": ["Servizio collegato", "Serve al modulo di preventivo, per partire già con il servizio giusto. Se nessuno va bene scegli «Altro lavoro»."],
  "prodotti.prodotti.*.confermato": ["Va nel sito pubblico", "È il tuo sì. Finché è spento il prodotto si vede solo nel sito di prova.", [
    ["Quando lo accendo?", "Quando sei d'accordo su foto e testo e sai di poterlo rifare per chi lo chiede."]]],
  "prodotti.prodotti.*.nascosto": ["Visibile", "Spento, sparisce ovunque, anche dalla prova, ma resta qui con foto e testi."],
  "in-prima-fila": ["In prima fila", "Lo mette tra le cose che un'azienda vede per prime. L'ordine lo decidi nella scheda «Che cosa vedono prima le aziende»."],
  fila: ["L'ordine per le aziende", "Quando qualcuno dice di essere un'azienda, il sito gli mostra prima queste cose, in quest'ordine. Gli altri visitatori non notano differenze.", [
    ["Che cosa metto in cima?", "Quello che vendi volentieri e che un'azienda capisce al volo da una foto."],
    ["Togliere con la ✕ cancella il prodotto?", "No, lo toglie solo dalla fila. Lo rimetti dal riquadro «Aggiungi in fila»."],
    ["Uno è segnato «nascosto»", "Sul sito non si vede, anche se è in fila. Per mostrarlo aprilo e rendilo visibile."]]],

  // ---- Configuratore ----
  configuratore: ["Il configuratore", "È la pagina in cui il cliente sceglie formato, materiale, colore e scritta e vede il suo quaderno. Poi ti chiede il preventivo: non è un ordine.", [
    ["Un materiale è finito", "Togli quel colore con la ✕. Se torna, lo rimetti con la sua foto."],
    ["Quello che vede è identico al vero?", "Il materiale è la foto del campione, la forma è simulata. La pagina lo dice."],
    ["Il cliente vuole qualcosa che non c'è", "Può scriverlo nelle indicazioni del modulo."]]],
  "configuratore.materiali.*.nome": ["Nome del materiale", "Come lo legge il cliente: tela, pelle, carta decorata. Due materiali non possono avere lo stesso nome."],
  "configuratore.materiali.*.superficie": ["Superficie", "Decide quanto riflette la luce nell'anteprima. Opaca per tele e carte, satinata per molte pelli, lucida per i materiali che brillano.", [
    ["Non so quale scegliere", "Prova, apri il configuratore e guarda. Non cambia nulla nel materiale vero."]]],
  "configuratore.materiali.*.cm": ["Larghezza vera nella foto", "Quanti centimetri di materiale si vedono da sinistra a destra. Serve a disegnare la grana alla misura giusta.", [
    ["Come la misuro?", "Appoggia un righello accanto al campione prima di scattare. Il sito tiene il quadrato al centro: misura quello."],
    ["Nell'anteprima la trama è enorme", "Il numero è troppo alto: abbassalo. Se è troppo fitta, alzalo."]]],
  colori: ["I colori", "Ogni colore è una foto del campione. Clicca sulla foto per cambiarla.", [
    ["Come fotografo il campione?", "Dritto, dall'alto, vicino a una finestra e senza flash. Il materiale deve riempire tutta la foto."],
    ["Il colore sullo schermo è diverso", "Ogni schermo lo mostra a modo suo. Per i lavori importanti manda un campione vero."]]],
  "configuratore.formati": ["I formati", "Le misure tra cui il cliente sceglie, separate per quaderni e per album. Il disegno cambia proporzioni con la larghezza e l'altezza.", [
    ["«Misure da leggere» e «Larghezza»?", "Le prime sono il testo che legge il cliente, le seconde i numeri per il disegno. Devono dire la stessa cosa."],
    ["Un formato fuori misura", "Non serve aggiungerlo: il cliente può chiederlo nelle indicazioni."],
    ["Posso toglierli tutti?", "Ne serve almeno uno per i quaderni e uno per gli album."]]],

  // ---- Lavori ----
  lavori: ["Lavori eseguiti", "Le cose che hai già fatto: sono la prova migliore per chi non ti conosce. Bastano una foto e un titolo.", [
    ["Dove si vedono?", "Tutti nella pagina «Lavori eseguiti», e anche nel servizio e nell'ente a cui li colleghi. La pagina iniziale ne mostra quattro, dal quarto al settimo: i primi tre fanno già da foto ad altri riquadri."],
    ["Serve il permesso del cliente?", "Per il nome sì, scritto. Per la foto controlla che non si leggano nomi, stemmi o dati riservati."],
    ["Un cliente mi chiede di toglierlo", "Eliminalo e pubblica: sparisce dal sito in pochi minuti."]]],
  "lavori.lavori.*.foto": ["Foto del lavoro", "La prima si vede nell'elenco, le altre quando si apre in grande. Con due o tre si mostrano anche dorso e dettagli.", [
    ["Si leggono nomi o dati", "Coprili o scatta di nuovo, soprattutto con delibere, registri e documenti di persone."]]],
  "lavori.lavori.*.titolo": ["Che cos'è", "Il titolo, l'unica cosa obbligatoria. Di' l'oggetto e il materiale, senza il nome del cliente."],
  "lavori.lavori.*.testo": ["Descrizione", "Facoltativa. Una frase su un dettaglio che la foto non dice."],
  "lavori.lavori.*.quantita": ["Quantità", "Facoltativa. Aiuta il cliente a capire se il suo ordine è alla tua portata.", [
    ["Non me la ricordo", "Lascia vuoto: è meglio di un numero a caso."]]],
  "lavori.lavori.*.tempi": ["Tempi", "Facoltativi. Quanto ci è voluto davvero, dalla conferma alla consegna."],
  "lavori.lavori.*.prodotto": ["Servizio collegato", "Il lavoro compare anche nella pagina di quel servizio. Se il servizio non ha una sua foto, usa questa."],
  "lavori.lavori.*.ente": ["Tipo di cliente", "Se scegli un tipo di ente, il lavoro compare anche nella sua pagina. Se non vuoi dirlo lascia «Nessuno in particolare»."],
  "lavori.lavori.*.per": ["Senza dire il nome", "Una descrizione che non fa riconoscere il cliente: «un comune della provincia», «uno studio professionale».", [
    ["Ce n'è solo uno così in zona", "Allora si capisce chi è. Resta più generico."]]],
  "lavori.lavori.*.autorizzato": ["Autorizzazione al nome", "Accendilo solo se il cliente ha detto sì per iscritto. Anche un'email va bene: conservala.", [
    ["Me l'ha detto a voce", "Non basta. Mandagli il modulo «Autorizzazione» che trovi nel sito, in fondo alla pagina dei lavori."],
    ["Non mi ha mai risposto", "Il silenzio non vale come un sì: lascia spento."],
    ["Ha cambiato idea", "Spegnilo e pubblica: il nome si cancella e resta la descrizione."]]],
  "lavori.lavori.*.nome": ["Nome del cliente", "Come vuole essere chiamato, preso dalla sua autorizzazione."],

  // ---- Documenti ----
  documenti: ["Documenti per gli uffici", "I fogli che un ente chiede prima di comprare. Sul sito l'ufficio trova l'elenco: scarica quelli pubblici e ti chiede gli altri per email.", [
    ["Quali rendo pubblici?", "Nel dubbio nessuno. Un documento privato si può sempre mandare dopo, uno pubblico può essere già stato copiato."],
    ["«Si aggiorna da solo»?", "Quel foglio lo prepara il sito con i tuoi prezzi e i tuoi dati. Non devi fare niente."],
    ["Un ente mi chiede un documento che non è qui", "Mandaglielo per email. Aggiungilo qui solo se te lo chiedono spesso."]]],
  "doc-foglio-mepa": ["Come acquistarci sul MePA", "Un foglio per chi compra: categorie, passaggi e dati della bottega. Lo prepara il sito."],
  "doc-scheda-fornitore": ["Scheda fornitore", "I dati che un ufficio copia per registrarti: ragione sociale, partita IVA, sede e fatturazione. Lo prepara il sito.", [
    ["C'è un dato sbagliato", "I dati fiscali non si cambiano dal pannello. Finché non è corretto, manda all'ufficio i dati giusti per email."]]],
  "doc-listino": ["Listino in PDF", "Il tuo listino, sempre uguale ai prezzi del sito. Quando pubblichi un prezzo nuovo si rifà da solo."],
  "doc-conto-dedicato": ["Conto corrente dedicato", "La dichiarazione con cui dici all'ente su quale conto pagarti e chi può usarlo. La legge la chiede per i lavori pubblici.", [
    ["Lo rendo pubblico?", "No: contiene IBAN e codice fiscale. Mandalo solo all'ente che lo chiede."],
    ["Ho cambiato banca", "Carica la dichiarazione nuova e avvisa gli enti con un ordine aperto."]]],
  "doc-dichiarazioni": ["Dichiarazioni per gli affidamenti", "Il foglio in cui dichiari di avere i requisiti per lavorare con un ente. Va firmato, di solito con la firma digitale.", [
    ["Lo rendo pubblico?", "Meglio di no: contiene dati personali e la tua firma."],
    ["L'ente mi manda il suo modulo", "Compila quello: molti enti accettano solo il proprio."]]],
  "doc-durc": ["DURC", "Il certificato che dice che i contributi sono in regola. Vale 120 giorni: scrivi la scadenza che trovi sul foglio.", [
    ["È scaduto", "Chiedine uno nuovo dal sito dell'INPS o al consulente, caricalo e cambia la data."],
    ["Devo mandarlo ogni volta?", "Spesso no: gli enti pubblici possono controllarlo da soli."]]],
  "doc-visura": ["Visura camerale", "Il foglio della Camera di commercio con i dati dell'impresa e i codici ATECO, cioè le attività che svolgi.", [
    ["È di qualche anno fa", "Gli enti ne chiedono spesso una recente: scaricane una nuova."],
    ["Lo rendo pubblico?", "Meglio di no: ci sono dati personali del titolare."]]],
  "documenti.documenti.*.nome": ["Nome del documento", "Quello che legge l'ufficio acquisti. Usa il nome che conoscono, per esempio «DURC»."],
  "documenti.documenti.*.testo": ["A che cosa serve", "Un promemoria per te, che ti aiuta a riconoscerlo in questo pannello. Nella pagina del sito si legge solo il nome."],
  "documenti.documenti.*.scadenza": ["Scadenza", "La data scritta sul documento. Un mese prima lo trovi tra le cose da completare, in «Inizio».", [
    ["Non scade", "Lascia vuoto."],
    ["Passata la data sparisce da solo?", "Sparisce la prima volta che il sito si aggiorna dopo quella data. Se vuoi toglierlo subito, premi «Togli il file» e pubblica."]]],
  "documenti.documenti.*.pubblico": ["Scaricabile dal sito", "Acceso: chiunque può scaricarlo. Spento: il sito mostra solo il nome e il pulsante per chiedertelo.", [
    ["Quali tengo privati?", "Tutti quelli con IBAN, codice fiscale, firma o documento di identità."],
    ["L'ho pubblicato per errore", "Spegnilo e pubblica subito. Tieni presente che qualcuno potrebbe averlo già scaricato."],
    ["Il pannello rifiuta un PDF privato", "L'archivio del sito è ancora visibile a tutti e il pannello ti protegge. Va reso privato una volta sola, poi il pannello accetta anche i PDF privati."]]],
  pdf: ["Il file", "Solo PDF, fino a 8 MB. Se ne carichi uno nuovo prende il posto del vecchio.", [
    ["Ho un foglio di carta", "Fotografalo con la funzione «scansiona documento» del telefono: crea un PDF."],
    ["Ha la firma digitale e finisce in .p7m", "Qui non si può caricare. Mandalo all'ente per email così com'è, senza trasformarlo."]]],

  // ---- Testi ----
  testi: ["I testi delle pagine", "Le parole principali del sito, divise per pagina. Frasi brevi: chi compra legge in fretta.", [
    ["Ci sono parole fra graffe", "{ordine_minimo}, {risposta}, {dal}, {mepa} e {piva} diventano il dato vero. Se lo cambi in «Condizioni», si aggiorna dappertutto."],
    ["Ho cancellato una graffa per sbaglio", "Annulla la modifica da «Rivedi», oppure riscrivila uguale."],
    ["Un testo non lo trovo qui", "Alcuni sono fissi, come le pagine legali e le spiegazioni sul MePA."]]],
  "testi.home.titolo": ["Titolo della pagina iniziale", "La prima cosa che si legge. Di' che cosa fai, in meno di dieci parole."],
  "testi.home.sotto": ["Sottotitolo", "Per chi lavori e dove. Una frase."],
  "testi.home.aziende": ["Riquadro per le aziende", "Sotto la foto che porta alla pagina delle aziende. Nomina due o tre cose che comprano da te."],
  "testi.home.enti": ["Riquadro per gli enti", "Sotto la foto che porta agli acquisti della pubblica amministrazione."],
  "testi.home.rapidi": ["Rapidi e flessibili", "Quattro frasi brevi che si vedono in tre pagine: iniziale, servizi e aziende. Scrivi solo quello che puoi mantenere.", [
    ["In questo periodo non riesco a fare urgenze", "Togli o cambia quella frase, e rimettila quando il lavoro cala."]]],
  "testi.aziende.intro": ["Introduzione", "Sotto il titolo della pagina «Per le aziende»."],
  "testi.servizi.frase": ["Frase di presentazione", "Si legge in cima alla pagina «Servizi». Una riga, con parole tue."],
  "testi.servizi.intro": ["Introduzione della pagina Servizi", "Dice in una frase quanto è largo quello che sai fare: da un lavoro piccolo a uno grande."],
  "testi.servizi.lavorazioni": ["Lavorazioni", "L'elenco di quello che sai fare, nella pagina «Servizi». Una lavorazione per riga, due o tre parole.", [
    ["Una macchina è ferma", "Togli la voce e rimettila quando riparte."],
    ["Una fase la fa un altro laboratorio", "Puoi lasciarla, se il lavoro lo segui e lo consegni tu."]]],
  "testi.servizi.materiali": ["Materiali", "I materiali che usi di solito. Quelli dell'anteprima di quaderni e album si cambiano in «Configuratore».", [
    ["Un materiale è finito", "Se torna presto, lascialo. Se non lo trovi più, toglilo."]]],
  "testi.servizi.misure": ["Misure", "Fin dove arrivi con stampa e rilegatura. Se la lasci vuota, la riga sparisce."],
  "testi.servizi.insoliti": ["Le richieste più insolite", "Tre o quattro lavori fuori dal comune: fanno capire che si può chiedere anche altro.", [
    ["Posso scrivere per chi era?", "Solo se il cliente ha detto sì per iscritto. Altrimenti racconta il lavoro senza il nome."]]],
  "fine-anno": ["Lavori di fine anno", "Gli enti devono spendere e ricevere la fattura entro dicembre. Queste tre date dicono fino a quando possono scriverti.", [
    ["Come le scelgo?", "Parti dall'ultima consegna che riesci a fare e torna indietro del tempo che ti serve per lavorare e per rispondere."],
    ["Ne so solo una", "Il sito aspetta di averle tutte e tre."],
    ["L'anno è finito", "Svuotale: a settembre metti quelle nuove."]]],
  "testi.chi_siamo.titolo": ["Titolo di «Chi siamo»", "Una frase che dice chi siete."],
  "testi.chi_siamo.intro": ["Introduzione di «Chi siamo»", "Che cosa fate e dove, in una o due frasi."],
  "testi.chi_siamo.foto": ["Foto della bottega", "La prima diventa anche la foto grande della pagina iniziale: scegli la più bella, orizzontale.", [
    ["Si vedono delle persone", "Va bene se sono d'accordo. Per i clienti chiedi il permesso scritto."],
    ["Che cosa fotografo?", "Mani al lavoro, il banco, la cucitura, la facciata. Di giorno, senza flash."]]],
  "testi.chi_siamo.punti": ["Punti di forza", "Tre o quattro fatti concreti. Meglio «Tela, pelle e carte senza acidi» di «Massima qualità»."],
  "testi-enti": ["Pagine per tipo di ente", "Una pagina per ogni tipo di ente. Non sono nel menu: servono a chi cerca su Google, per esempio, «legatoria per biblioteche».", [
    ["Come cambio i servizi mostrati?", "Dal servizio, scheda «Dove compare»."]]],
  "enti.enti.*.titolo": ["Titolo", "In cima alla pagina e su Google. Tieni dentro le parole che l'ente cercherebbe."],
  "enti.enti.*.risposta": ["Testo per Google", "Le due righe sotto il titolo nei risultati di Google. Nella pagina non si vede."],
  "enti.enti.*.consiglio": ["Consiglio", "Un suggerimento pratico per chiederti il preventivo. Si apre con un clic. Se lo lasci vuoto non compare."],
  "forniture.ordine_minimo": ["Ordine minimo", "L'importo sotto il quale di solito non accetti un lavoro. Cambiandolo si aggiorna in tutte le pagine e nei testi.", [
    ["Per un cliente faccio un'eccezione", "Certo: il sito dice «salvo casi particolari che valutiamo insieme»."],
    ["Non voglio un minimo", "Il sito lo scrive in più pagine, quindi un importo ci vuole. Puoi abbassarlo quanto vuoi."]]],
  "forniture.risposta": ["Tempo di risposta", "Entro quanto rispondi a chi chiede un preventivo. Completa la frase «Rispondiamo entro…».", [
    ["È un periodo pieno", "Scrivi un tempo più lungo: è meglio di una promessa mancata. Se sei via, usa l'avviso di chiusura."]]],

  // ---- Casa editrice ----
  libri: ["Il catalogo", "Tutti i libri della casa editrice. Clicca su un titolo per cambiare prezzo, collana o copertina.", [
    ["Un libro non si trova sul sito", "Guarda se è «nascosto» o «senza ISBN»: in questi due casi il sito non lo mostra."],
    ["In che ordine li vede chi visita il sito?", "Prima quelli che metti «In cima al catalogo», poi i libri dei corsi, poi tutti gli altri dal più recente."],
    ["È uscita una nuova edizione", "Crea un libro nuovo con il suo ISBN. La vecchia edizione segnala come esaurita o nascondila."]]],
  "libri.libri.*.titolo": ["Titolo", "Com'è scritto in copertina, con il sottotitolo. Entra anche nella citazione pronta da copiare."],
  "libri.libri.*.autori": ["Autori", "Nome e cognome, separati da virgole. Il sito li usa per la ricerca e per le citazioni.", [
    ["È una raccolta con un curatore", "Scrivi il curatore e alla fine (cur.). Per esempio: Anna Rossi (cur.)."],
    ["Il libro è di un'associazione", "Comincia con «Ass. » e poi il nome: così non viene diviso in nome e cognome."]]],
  "libri.libri.*.anno": ["Anno", "L'anno di pubblicazione, con quattro cifre."],
  "libri.libri.*.prezzo": ["Prezzo del libro", "Il prezzo di copertina.", [
    ["Lo lascio vuoto", "Il libro si vede, ma al posto di «Ordina» il sito invita a scrivervi."]]],
  "libri.libri.*.collana": ["Collana", "Il libro compare anche nella pagina della sua collana.", [
    ["Non ne ha una", "Scegli «Nessuna»."]]],
  "libri.libri.*.isbn": ["ISBN", "Le 13 cifre sotto il codice a barre. Trattini e spazi si tolgono da soli.", [
    ["Mi dice che non è giusto", "Una cifra è sbagliata: l'ultima serve proprio a controllare le altre. Ricontrolla sul libro."],
    ["Dopo non posso più cambiarlo", "È voluto: dall'ISBN dipende l'indirizzo della pagina. Se l'hai pubblicato sbagliato, elimina il libro e ricrealo."]]],
  "libro-sito": ["Sul sito", "Decide se e come si vede il libro.", [
    ["È finito, ma lo ristampiamo", "Segnalo «Esaurito»: la pagina resta, sparisce solo il pulsante per ordinarlo. Poi togli la spunta."],
    ["Non lo vendiamo più", "Spegni «Visibile sul sito». I dati restano qui."]]],
  copertina: ["Copertina", "La foto o l'immagine della copertina, dritta e intera.", [
    ["Ho solo il PDF della copertina", "Aprilo a tutto schermo, salvane un'immagine e carica quella."],
    ["Non ce l'ho", "Il sito ne disegna una semplice con titolo e autori."],
    ["Voglio tornare a quella di prima", "Prima di pubblicare annulla da «Rivedi». Dopo, carica di nuovo l'immagine vecchia: «Versioni» non riporta indietro le copertine."]]],
  adottati: ["Libri dei corsi", "I libri adottati dai docenti sono anche i più richiesti. Nel catalogo vengono subito dopo quelli «In cima al catalogo».", [
    ["Comincia un nuovo anno accademico", "Premi «Anno nuovo: svuota l'elenco» e aggiungi quelli dell'anno. I libri restano nel catalogo."],
    ["Non ho ancora l'elenco", "Puoi lasciare quello dell'anno prima, o svuotarlo: il catalogo parte dai più recenti."],
    ["Un libro non compare nella scelta", "È già nell'elenco, è nascosto o non ha l'ISBN."]]],
  collane: ["Collane", "Direzione e descrizione si leggono nella pagina della collana.", [
    ["Serve una collana nuova", "Qui non si crea ancora: va aggiunta la sua pagina sul sito. Nel frattempo metti il libro in «Fuori collana»."]]],
  "spedizione-libri": ["Spedizione dei libri", "Quanto paga chi ordina: un importo per un libro solo, l'altro da due libri in su.", [
    ["Il costo è sempre lo stesso", "Scrivi il primo e lascia vuoto il secondo."],
    ["Non lo so ancora", "Lascia vuoti tutti e due: il sito scrive «costo da confermare»."],
    ["Chiedono fuori dall'Unione europea", "Il sito non propone queste spedizioni: rispondi per email. Dazi e tasse sono a carico di chi riceve."]]],
  "ordini.pubblicare.prezzo_base": ["Prezzo di partenza", "La cifra più bassa per pubblicare un libro. Il sito scrive «da …»."],
  "ordini.pubblicare.libro_ricerca_completo": ["Libro di ricerca completo", "La cifra per il libro di ricerca con cento copie, accesso aperto e DOI."],
  "ordini.pubblicare.risposta_giorni": ["Tempo di risposta agli autori", "Entro quanti giorni rispondi a chi propone un libro. Scrivi solo quello che riesci a mantenere."],

  // ---- Tesi ----
  "tesi-prezzi": ["Prezzi delle tesi", "Il sito somma copertina, stampa e aggiunte, poi moltiplica per le copie. Tu cambi le singole cifre.", [
    ["E gli ordini già fatti?", "Restano al prezzo di quando sono stati fatti."],
    ["Voglio fare uno sconto per poco tempo", "Abbassa il prezzo e pubblica. Alla fine riscrivi quello di prima, oppure tornaci da «Versioni»."]]],
  "tesi.finiture": ["Prezzo della copertina", "Una cifra per ogni materiale, uguale per tutti i suoi colori. Comprende la rilegatura, non la stampa."],
  "tesi.stampa": ["Prezzo della stampa", "Dipende da quante facciate ha la tesi. Vale per una copia, a colori o in bianco e nero.", [
    ["La tesi è più lunga dell'ultima fascia", "Il sito chiede di scrivervi per un preventivo."],
    ["Voglio cambiare le fasce", "Qui si cambiano solo i prezzi: le fasce sono fisse, così nessuna tesi resta senza prezzo."]]],
  "tesi.senza_pdf.prezzo": ["Stampa, se il PDF arriva dopo", "Chi ordina senza avere ancora il file paga questa cifra a copia per la stampa, perché le pagine non si possono contare. La copertina si aggiunge a parte."],
  "tesi.decoro.prezzo": ["Cornice decorativa", "Quanto si aggiunge a copia per il decoro in oro, oro rosa, argento o bronzo."],
  "tesi.abbinamento.prezzo_hex": ["Colore esatto del vestito", "Quanto si aggiunge a copia per stampare la copertina o la scritta nel colore esatto. Trovare i colori simili resta gratis."],
  "tesi.spedizione.prezzo": ["Spedizione delle tesi", "Si paga una volta per ordine, anche con più copie. Il ritiro in bottega resta gratuito.", [
    ["La voglio regalare", "Scrivi 0."]]],
  copertine: ["Materiali e colori delle tesi", "Ogni materiale ha un prezzo e i suoi colori. Puoi aggiungerne, rinominarli, nasconderli o toglierli. Anche una copertina leggera o a fiori è un materiale.", [
    ["Un colore è finito, ma ne arriva altro", "Spegni «Disponibile» ora e riaccendilo quando arriva. Non serve eliminarlo."],
    ["È finito tutto un materiale", "Spegni «Sul sito»: spariscono il materiale e i suoi colori, ma qui resta tutto pronto."],
    ["Qualcuno l'aveva già ordinato", "Gli ordini fatti restano: scrivi al cliente per proporre un colore simile."]]],
  "nuovo-materiale": ["Nuovo materiale", "Scrivi il nome e premi «Aggiungi». Nasce nascosto: nessuno lo vede finché non accendi «Sul sito».", [
    ["Che cosa serve per metterlo sul sito", "Il prezzo e almeno un colore disponibile. Se manca qualcosa, il pannello te lo dice prima di pubblicare."],
    ["Leggera e Floreale", "Ci sono due pulsanti pronti. Prezzo e colori li metti tu."],
    ["È un colore nuovo o un materiale nuovo?", "Se cambia il prezzo o la carta, è un materiale. Se cambia solo la tinta, è un colore."]]],
  "tesi.finiture.*.nascosta": ["Sul sito", "Acceso: chi ordina può scegliere il materiale. Spento: non si vede più, con tutti i suoi colori.", [
    ["Nascondere o eliminare?", "Se può tornare, nascondi. Elimina solo quello che non userai più."]]],
  "tesi.finiture.*.nome": ["Nome del materiale", "È quello che legge chi ordina. Se lo cambi, i colori seguono da soli.", [
    ["I nomi dei colori", "Non cambiano: «Opaco Bianco» resta così finché non lo riscrivi."],
    ["Il nome c'è già", "Due materiali non possono chiamarsi allo stesso modo: il pannello rimette quello di prima."]]],
  "tesi.finiture.*.prezzo": ["Prezzo della copertina", "Quanto costa la copertina di una copia, uguale per tutti i colori di questo materiale. La stampa si aggiunge a parte."],
  "tesi.finiture.*.tipo": ["Tipo di copertina", "Rigida è il cartone rivestito. Leggera è quella che si piega. Serve al sito per descriverla bene.", [
    ["Quella a fiori", "Se sotto c'è il cartone, scegli «Rigida»: i fiori sono solo il rivestimento."]]],
  "tesi.finiture.*.testo": ["Una frase che lo descrive", "Per esempio com'è al tatto o per chi è adatto. Se la lasci vuota non si vede niente."],
  "tesi.copertine.*.disponibile": ["Disponibile", "Spento, il colore sparisce dal sito e nessuno può più sceglierlo. Riaccendilo quando torna.", [
    ["Voglio toglierlo per sempre", "Premi la ✕. Se è un errore, premi «Annulla» oppure vai in «Rivedi» prima di pubblicare."]]],
  "tesi.copertine.*.nome": ["Nome del colore", "Quello che legge chi ordina. Di solito comincia con il materiale: «Opaco Bianco»."],
  "tesi.copertine.*.famiglia": ["Gruppo di colore", "Serve a chi cerca, per esempio, «tutti i verdi». Scegli il più vicino.", [
    ["Fiori e disegni con tanti colori", "Scegli «Fantasie»."]]],
  "tesi.copertine.*.colore": ["Tinta", "Si vede mentre la foto si carica e serve a trovare i colori vicini a quello del vestito. Scegline una simile alla carta vera.", [
    ["La carta ha più colori", "Prendi quello che si nota di più."]]],
  "foto-copertina-tesi": ["Foto del colore", "Fotografa la carta dritta, da vicino e con luce di giorno. Deve riempire tutta la foto: è quella che riveste il libro sullo schermo.", [
    ["Che forma deve avere", "In piedi, come un foglio. Se è diversa, il pannello tiene la parte al centro."],
    ["Non ho ancora la foto", "Puoi aspettare: si vede la tinta. Per le carte a fiori mettila prima di andare sul sito."],
    ["Si vedono mani o riflessi", "Rifalla: comparirebbero sulla copertina."]]],
  "tesi.copertine.*.piu_scelto": ["Tra i più scelti", "Mette un'etichetta accanto al colore e lo fa vedere per primo. Segnane pochi, e solo se è vero."],
  "tesi-tempi": ["Tempi e chiusure", "Da qui il sito calcola la data che promette a chi ordina. Se manca una chiusura, promette un giorno in cui non lavori.", [
    ["Chiudo all'improvviso", "Aggiungi subito la chiusura e pubblica. Poi scrivi a chi ha già ordinato."]]],
  "tesi.chiusure": ["Giorni di chiusura", "Ferie, ponti, giorni in cui la bottega non lavora. Il sito salta questi giorni nel calcolo.", [
    ["Chiudo un giorno solo", "Metti la stessa data in «Dal» e «Al»."],
    ["Le chiusure passate", "Non danno fastidio. Puoi toglierle con la ✕."],
    ["Si accende anche l'avviso?", "No: l'avviso di chiusura è a parte, in «Inizio», e vale per il sito di aziende ed enti."]]],
  "tesi.ordini.ora_limite": ["Ora limite", "Chi ordina prima di quest'ora può veder partire la tesi il giorno stesso. Un numero intero: 12 vuol dire mezzogiorno."],
  "tesi.ordini.giorni_massimi_lavorazione": ["Giorni di lavorazione", "Il ritardo massimo che il sito promette, in giorni lavorativi.", [
    ["Sessione di laurea, troppi ordini", "Alzalo per quel periodo: meglio una data più lontana e rispettata."]]],
  "tesi.bottega.orari": ["Orari di ritiro", "Gli orari scritti nel sito delle tesi. Se cambi quelli della bottega, cambia anche questi."],

  // ---- Orari ----
  orari: ["Orari di apertura", "Gli orari normali della settimana. Si aggiornano nei contatti e in fondo a ogni pagina, anche nei siti della casa editrice e della bottega.", [
    ["Chiudo a pranzo", "Usa «+ Orario» per avere due fasce: mattina e pomeriggio."],
    ["Un giorno sono sempre chiuso", "Togli i suoi orari con la ✕: si legge «Chiuso» qui e il giorno non compare nel sito."],
    ["Chiudo solo per qualche giorno", "Non toccare gli orari: usa l'avviso di chiusura in «Inizio»."],
    ["Ricevo solo su appuntamento", "Togli tutti gli orari: il sito scrive «su appuntamento»."],
    ["Cambia anche su Google Maps?", "No, là va cambiato a parte."]]],
};

window.AIUTO = [
  ["Per stare tranquilli", [
    ["Posso rovinare il sito?", "No. Quello che scrivi resta qui finché non premi «Pubblica», e anche dopo puoi tornare alla versione di prima."],
    ["Ho cancellato una cosa per sbaglio", "Premi «Annulla» nel messaggio che compare in basso. Se è già sparito, apri «Rivedi» e premi «Annulla» accanto a quella voce.", "rivedi", "Apri Rivedi"],
    ["Ho pubblicato un errore", "Correggilo e pubblica di nuovo. Se non ricordi com'era, apri «Versioni» e torna a quella precedente.", "versioni", "Apri Versioni"],
    ["Ho chiuso la pagina senza pubblicare", "Riapri il pannello dallo stesso computer e dallo stesso browser: ritrovi tutto. In una finestra «in incognito» invece si perde."],
    ["È caduto internet", "Continua pure a scrivere. Le modifiche restano in questo browser e pubblichi quando torna la linea."],
  ]],
  ["Entrare e usare il pannello", [
    ["Posso usarlo dal telefono?", "Sì, e puoi caricare le foto appena scattate. Le modifiche non pubblicate però restano sul dispositivo dove le hai fatte."],
    ["Mi chiede di nuovo la password", "È normale: dopo dodici ore devi rientrare. Le modifiche in attesa non si perdono."],
    ["Ho dimenticato la password", "Dal pannello non si recupera: ne va impostata una nuova. I dati del sito e le modifiche in attesa non si perdono."],
    ["Uso un computer non mio", "Quando hai finito pubblica, poi apri «Versioni» e premi «Esci dal pannello»."],
    ["Lavoriamo in due", "Va bene, ma su sezioni diverse. Se pubblicate la stessa sezione, il pannello ferma il secondo e non cancella il lavoro del primo. Il secondo si segna le sue modifiche, sceglie «Riparti dal sito attuale» in «Versioni» e le riscrive."],
    ["Non trovo una voce", "Scrivi una parola in «Cerca nel pannello», in alto a sinistra. Dal telefono premi prima «Menu». Trova servizi, prodotti, lavori, libri, copertine, documenti e anche queste domande."],
  ]],
  ["I tre siti", [
    ["Come capisco quale sito sto cambiando?", "In alto scegli il sito: aziende ed enti, casa editrice o tesi. Quello aperto è sottolineato, e a lato trovi solo le sue voci."],
    ["Devo pubblicare tre volte?", "No, «Pubblica» manda tutto insieme. Ogni sito poi si aggiorna per conto suo, in pochi minuti."],
    ["Una modifica per le tesi tocca gli altri siti?", "No. Solo gli orari di apertura valgono per più siti."],
    ["È cominciato l'anno accademico", "Svuota l'elenco dei libri dei corsi e aggiungi quelli nuovi: apriranno il catalogo.", "adottati", "Apri i libri dei corsi"],
    ["Voglio aggiungere un materiale per le tesi", "In «Materiali e colori» scrivi il nome e premi «Aggiungi». Metti prezzo, colori e foto, poi accendi «Sul sito».", "copertine", "Apri materiali e colori"],
    ["Voglio togliere un materiale per le tesi", "Se può tornare, spegni «Sul sito». Se non lo usi più, premi «Elimina il materiale»: con lui vanno via i suoi colori. Con «Annulla» tornano tutti.", "copertine", "Apri materiali e colori"],
    ["Una carta per le copertine è finita", "Spegni il colore: dal sito delle tesi sparisce finché non lo riaccendi.", "copertine", "Apri le copertine"],
  ]],
  ["Ordine, campi e sezioni", [
    ["Come sposto una voce?", "Scrivi il numero del posto nella casella accanto, oppure usa le frecce. Dal computer puoi anche trascinarla dai sei puntini.", "ordine", "Apri l'ordine nelle pagine"],
    ["Voglio che un lavoro si veda nella pagina iniziale", "Aggiungilo in «Lavori nella pagina iniziale» e scegli il suo posto.", "fila-lavori", "Scegli i lavori"],
    ["Mi manca una casella per un dato", "In fondo a servizi, prodotti, lavori, libri e collane c'è «Campi in più»: dai un nome al campo e scrivi il valore. Per le copertine delle tesi è dentro ogni colore."],
    ["Voglio aggiungere un pezzo a una pagina", "Crea una sezione: scegli la pagina, il punto, il testo e le foto.", "sezioni", "Apri le sezioni"],
    ["Ho messo in disordine un elenco", "Premi «Annulla» nel messaggio in basso. Se è già sparito, apri «Rivedi» e annulla «Nuovo ordine»."],
  ]],
  ["Casi particolari", [
    ["Chiudo per ferie o per un imprevisto", "Accendi l'avviso di chiusura: basta un clic e va online subito.", "inizio", "Apri l'avviso"],
    ["Aumentano i costi dei materiali", "Nel listino apri «Cambia più prezzi o giorni insieme» e scrivi la percentuale. Poi aggiorna anche il catalogo MePA.", "listino", "Apri il listino"],
    ["Smetto per un po' di fare un lavoro", "Nascondi il servizio invece di eliminarlo: aprilo, scheda «Dove compare», e spegni «Visibile sul sito».", "servizi", "Apri i servizi"],
    ["Un cliente vuole che tolga il suo nome", "Apri il lavoro, spegni l'autorizzazione e pubblica. Il nome sparisce, il lavoro resta.", "lavori", "Apri i lavori"],
    ["Ho pubblicato un documento riservato", "Spegni «Scaricabile dal sito» e pubblica subito. Dal sito sparisce in pochi minuti, ma una copia può restare nell'archivio.", "documenti", "Apri i documenti"],
    ["Devo caricare molte foto", "Caricane una trentina, pubblica, poi continua: tutte insieme potrebbero essere troppo pesanti."],
  ]],
  ["Che cosa non si cambia da qui", [
    ["Telefono, email, indirizzo e partita IVA", "Non cambiano quasi mai e un errore creerebbe problemi con le fatture. Per questo non sono nel pannello."],
    ["Il catalogo sul MePA", "Il pannello non è collegato al MePA. Prezzi, codici e articoli vanno aggiornati anche là."],
    ["Ordini, richieste e preventivi", "Non arrivano nel pannello: le ricevi per email."],
    ["Pagine legali, colori e parti già presenti nelle pagine", "Restano fissi, così non si possono rompere. Puoi però aggiungere sezioni tue."],
  ]],
];
