# Modello della prima versione

Si usa il modello di Eulero incomprimibile 2D a densità costante:
`Dₜu = −∇q + g`, `∇·u = 0`, `q = p/ρ`.
Origine in basso a sinistra, metri, secondi, densità di riferimento 1000 kg/m³,
pressione cinematica in m²/s², gravità (0, −9,81) m/s². Il liquido inizia fermo
in un rettangolo di celle con quattro campioni uniformemente distribuiti per cella.
Il gioco congela il liquido prima dell'apertura. Dopo l'apertura il dominio
cambia ai confini dei passi per [scavo](excavation.md) e per moto della
[lamina](sliding-screen.md) nel terzo livello.

Si adotta il limite inviscido come prima approssimazione per il moto a scala
macroscopica. Viscosità, strato limite, capillarità e aria dinamica sono omessi.
La diffusione PIC è numerica e non rappresenta una viscosità calibrata.
Il liquido è rappresentato mediante un'area in m². Non si presume uno spessore.
