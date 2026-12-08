# Scavo durante l'evoluzione

Prima della semina si marcano le sole celle di terra rimovibile. Il
core valida l'intero lotto prima di rimuovere materia solida. Le rocce,
i limiti e la diga usano un contratto di configurazione distinto. La
lamina resta una condizione sulle facce orizzontali.

La transizione è monotona: da solido scavabile ad aria. I marcatori e
i loro pesi e velocità restano invariati al confine del passo. Le nuove
celle sono vuote, con occupazione e pressione inizialmente nulle. Il
passo seguente riclassifica le facce, trasferisce nuovamente dai
marcatori, azzera le incognite di pressione e risolve la proiezione
con la nuova geometria. Le facce inattive o senza contributi iniziano
da zero prima delle forze. Non si introduce massa, una sorgente o un
impulso artificiale. Il cambio di vincolo può modificare energia e
traiettorie al passo successivo.
