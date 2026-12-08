# Il primo ruscello

La riserva è in cima a una griglia di 36 × 64 celle (4,5 × 8 m).
Il terrapieno tra diga e bacino è quasi interamente scavabile. Le
rocce grigie, le pareti e la separazione fra le due cavità sono fisse.
Il fondo sinistro può trattenere acqua lontano dal castoro. La
paratia centrale devia il getto nei due lati se manca un canale.

Prima dell'apertura si scava con una pala da 0,42 m di raggio.
Un gesto rimuove le celle editabili i cui centri ricadono entro il
raggio del segmento. I bordi illustrati rispettano la stessa maschera
che il core usa per le collisioni. Dopo l'apertura il terreno resta fisso.

Un percorso di esempio parte dal centro della diga, piega verso la
ghianda e aggira a destra la roccia centrale. Passa per foglia e pigna
e poi raggiunge il laghetto. Si può passare più a destra e rientrare
nella parte bassa. I percorsi di test sono in
`tests/fixtures/vertical-routes.mjs`.

Le regioni dei tre oggetti sono rettangoli semiaperti. Un oggetto è
raccolto quando entra nella sua regione almeno un marcatore.
Si vince raccogliendoli tutti e portando almeno 1 m² di area pesata
nel laghetto entro sei secondi fisici.
