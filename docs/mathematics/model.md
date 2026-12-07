# Modello candidato — da completare prima di S02

Fluido newtoniano incomprimibile 2D, densità costante, gravità; aria non risolta.

\[\nabla\cdot u=0,\qquad
\partial_t u+(u\cdot\nabla)u=-\rho^{-1}\nabla p+\nu\Delta u+g.\]

La superficie del liquido è materiale. Nel modello iniziale si intende trascurare
tensione superficiale ed erosione. Lo scavo cambia il dominio solido.
Non viene ancora risolta alcuna di queste equazioni nel codice.

Convenzioni: metri, secondi, chilogrammi; origine in basso a sinistra; y verso l'alto.
In 2D la misura primaria del liquido è l'area. Un eventuale volume equivalente richiede
uno spessore esplicito, non un fattore grafico implicito.

Decisioni aperte: condizioni viscose alle pareti/superficie, eventuale limite inviscido,
scala fisica e regime, rappresentazione geometrica vicino ai bordi e gestione delle uscite.
Non chiamare Navier–Stokes un'implementazione che ometta viscosità senza dichiararlo.
