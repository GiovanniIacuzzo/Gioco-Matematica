# Condizioni al contorno

Pareti ferme a gradini e bordi del dominio impermeabili, con scorrimento
tangenziale libero. Si annulla la velocità normale sulle facce bloccate.
La superficie mobile segue i marcatori. Si assume pressione atmosferica uniforme,
quindi q=0 relativa nell'aria, senza trazioni viscose o salto capillare.
La frontiera discreta usa il centro della prima cella d'aria, con risoluzione di
una cella. Nessuna uscita dal dominio. L'apertura rimuove celle solide prima del
primo passo, senza impulso di una diga mobile.

Nel terzo livello i segmenti della [collezione di paratie](sliding-screen.md)
modificano nel tempo quali facce orizzontali sono impermeabili. La velocità
prescritta è tangenziale, quindi la componente normale della faccia coperta
resta nulla. L'aria mantiene pressione relativa zero e la proiezione esclude
le coppie di celle separate da ciascun segmento.
