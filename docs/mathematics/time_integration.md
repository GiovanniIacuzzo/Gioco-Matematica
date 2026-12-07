# Integrazione temporale

Per sottopasso: ricostruire occupazione, trasferire velocità, applicare gravità,
proiettare, aggiornare i marcatori e advettare con la velocità PIC proiettata.
Advezione sequenziale per asse con collisione sulla prima parete incontrata.
Il passo richiesto deve essere positivo e al massimo quello configurato.
Si rifiuta un passo se lo spostamento proiettato supera 0,9 celle su un asse,
usando il massimo assoluto delle velocità delle facce come limite
dell'interpolazione. Questo vincolo limita il trasporto, senza dimostrare
stabilità o convergenza del metodo nel suo insieme.
