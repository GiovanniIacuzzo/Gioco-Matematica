# Regole di sviluppo — Ruscello

- Conservare la separazione fra core C++, bindings e applicazione.
- Non presentare stub o animazioni decorative come simulazioni fisiche.
- Documentare ipotesi, unità, discretizzazione e condizioni al contorno prima dei solutori.
- Ogni algoritmo numerico deve avere verifiche significative e criteri motivati.
- Non cambiare tolleranze o modello per far superare artificialmente un livello.
- Il core non dipende da browser, rendering, JSON o regole del gioco.
- Nomi di codice in inglese; documentazione iniziale in italiano.
- Evitare dipendenze globali, allocazioni inutili nei cicli e ottimizzazioni non misurate.
- Non abilitare fast-math nel profilo scientifico di riferimento.
- Mantenere STATUS e ROADMAP aderenti a ciò che è realmente implementato.
- Non aggiungere asset privi di provenienza/licenza documentata.
