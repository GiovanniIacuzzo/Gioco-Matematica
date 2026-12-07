# Condizioni al contorno

Pareti ferme a gradini e bordi del dominio impermeabili, con scorrimento
tangenziale libero. Si annulla la velocità normale sulle facce bloccate.
La superficie mobile segue i marcatori. Si assume pressione atmosferica uniforme,
quindi q=0 relativa nell'aria, senza trazioni viscose o salto capillare.
La frontiera discreta usa il centro della prima cella d'aria, con risoluzione di
una cella. Nessuna uscita dal dominio. L'apertura rimuove celle solide prima del
primo passo, senza impulso di una diga mobile.
