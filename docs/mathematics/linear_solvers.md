# Proiezione e pressione

u* = u + dt g. Risolvere A q = −D u*/dt con A = −DG, quindi
u = u* − dt Gq. Una faccia liquido-liquido contribuisce peso 1/h²
alla diagonale e −1/h² al vicino. La faccia verso aria aggiunge solo alla
diagonale. Una parete esclude entrambi i termini.

Si usa CG a partire da zero. Sulle componenti con aria la forma è definita
positiva. Sulle sole Neumann le costanti formano il nucleo e il membro destro
è compatibile per cancellazione dei flussi interni con pareti a flusso zero.
La soluzione a partire da zero seleziona il rappresentante ortogonale al
nucleo in aritmetica esatta. Arresto su residuo L2 effettivo ≤
max(1e−8 s⁻², 1e−8 × norma del membro destro), massimo 600 iterazioni.
Un passo che non converge restituisce errore senza avanzare i marcatori o il tempo.
Riferimento MAC: [Harlow e Welch, 1965](https://doi.org/10.1063/1.1761178).
