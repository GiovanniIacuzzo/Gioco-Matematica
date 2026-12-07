# Integrazione temporale

Da specificare: ordine di trasferimenti, forze, diffusione, proiezione e advezione.
Un tick di gioco può contenere sottopassi fisici. Il dt deve rispettare i vincoli del
metodo scelto; CFL, forze e termini espliciti vanno considerati insieme.
Non aumentare dt per inseguire fotogrammi persi. Prevedere limite del lavoro e stato
esplicito di sovraccarico. Nessuna integrazione è attiva nello scaffold.
