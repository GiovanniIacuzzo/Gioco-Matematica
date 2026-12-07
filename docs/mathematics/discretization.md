# Discretizzazione MAC e PIC/FLIP

Pressione al centro, u e v sulle facce ortogonali ai rispettivi assi. Celle
rettangolari hx × hy. Le facce sono interamente aperte o chiuse. D calcola la
somma delle differenze di flusso divise per hx e hy, G la differenza di
pressione fra centri divisa per la relativa distanza. Celle occupate da almeno
un marcatore sono liquide, le altre celle aperte sono aria.

Ogni marcatore rappresenta hx hy / 4 m². Trasferimento bilineare alle facce,
normalizzato dal peso totale, con velocità iniziale zero se il supporto è vuoto.
Il trasferimento inverso interpola facce incidenti al liquido e facce bloccate
con velocità normale zero, rinormalizzando i pesi. Si usa 90% FLIP (incremento
della velocità di griglia) e 10% PIC (velocità aggiornata). La miscela limita
l'accumulo di rumore di griglia, senza attribuirle un valore viscoso.

L'unione delle celle occupate approssima la superficie fisica per la proiezione.
L'area dei marcatori pesati e quella occupata sono quantità distinte. Per il
rendering si può interpolare l'occupazione senza modificare la fisica.
Riferimento primario: [Brackbill e Ruppel, 1986](https://doi.org/10.1016/0021-9991(86)90211-1).
