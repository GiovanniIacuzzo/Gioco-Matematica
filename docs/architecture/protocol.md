# Contratti e protocollo

API C v1: creazione, distruzione, reset, avanzamento e stato di capacità.
Il proprietario distrugge ogni handle una sola volta. NULL è accettato da destroy.
Un handle non è thread-safe. Nessun puntatore attraversa il confine del Worker.

Messaggi Worker v0: inspect(id, moduleUrl), status(id, ...), error(id, message).
Il controllo corrente crea e distrugge il modulo; non è il ciclo di simulazione futuro.
Quando esisterà il solutore, aggiungere sessionId, sequenceNumber, backpressure,
buffer trasferibili e scarto delle risposte appartenenti a una partita precedente.

Il tempo fisico avanza solo dopo un passo riuscito. advance dello scaffold restituisce
NOT_IMPLEMENTED e mantiene tempo e contatori invariati. Le misure indisponibili non
devono essere serializzate come zeri scientifici.
