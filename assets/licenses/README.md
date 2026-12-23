# Provenienza delle risorse

Bosco a strati, terra, diga, castoro e icone sono disegni procedurali originali
realizzati in Canvas 2D per questo progetto. La tavola è provvisoria.
Sorgente: `games/ruscello/web/rendering/renderer.ts`, con coordinate su 1024 × 576,
scalate alla finestra. Il castoro è ancorato alla sponda destra; gli oggetti
sono centrati sopra le regioni di raccolta. Disegni statici, senza sprite
o esportazioni esterne. I font sono i caratteri di sistema.
Nessuna risorsa esterna incorporata. Vale la politica in `LICENSE_POLICY.md`.

Per la revisione scolastica la tavola Canvas è in
`games/ruscello/web/rendering/artwork.ts`, separata dal disegno delle maschere del core.
I PNG originali del manifest a 192 e 512 px sono rigenerabili con
`python3 assets/source/ui/stream_icon.py`. Le immagini ottimizzate sono
in `apps/web/public/icons`. L'audio dell'acqua è sintetizzato via Web Audio
in `games/ruscello/web/audio/audio.ts` e non incorpora registrazioni esterne.

La pala e i dettagli della scena verticale sono disegnati in Canvas
nei sorgenti del renderer. Non sono state introdotte risorse di terzi.

La versione 0.3 usa due texture periodiche generate in memoria e
brevi segnali Web Audio originali. Non carica campioni o soundtrack.
Il guadagno è smussato in funzione della velocità RMS. Le icone PNG
restano le sole risorse raster del manifest.
