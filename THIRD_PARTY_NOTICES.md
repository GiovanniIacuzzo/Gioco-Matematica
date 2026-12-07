# Componenti esterni

Lo ZIP non incorpora i sorgenti delle dipendenze né asset di terzi.
TypeScript e Vite sono strumenti scaricati tramite npm: versioni e dipendenze transitive
sono fissate in package-lock.json. Eigen, se attivato, è fornito dall'ambiente di build.
Prima della distribuzione pubblica produrre un inventario delle versioni e licenze
effettivamente incluse nel pacchetto. Nessuna licenza del progetto sostituisce quelle esterne.
