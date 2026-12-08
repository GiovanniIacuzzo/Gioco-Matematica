# Paratia orizzontale scorrevole

Paratia ideale, rigida, a spessore nullo, lungo una riga di facce
orizzontali MAC. La traiettoria prescritta trasla il segmento lungo x,
con corsa triangolare ripetuta. La velocità tangenziale nominale tra i
punti di inversione è ±hx/periodo. Le facce intere cambiano stato ai
tempi di campionamento. Il periodo deve essere almeno il sottopasso
massimo, così si attiva al più una nuova faccia per passo.

La normale della lamina è verticale. Si impone (u − u_parete)·n = 0,
quindi v=0 sulle facce coperte, e si lascia libero lo scorrimento. Le
facce non contribuiscono alle coppie di pressione. Nessuna cella viene
coperta, svuotata o rimappata. I marcatori conservano posizione quando
cambia la copertura. Durante il trasporto non possono attraversare
facce bloccate e la componente normale viene annullata alla collisione.
Il trasferimento bilineare esclude i collegamenti attraverso la lamina.

L'approssimazione a facce intere non risolve la punta in moto subcella né
lo spessore. La pressione vincolare non compie lavoro normale, perché il
moto imposto è tangenziale. Dissipazione PIC e collisioni numeriche
restano presenti. La lamina è un contorno prescritto, non un corpo libero.
