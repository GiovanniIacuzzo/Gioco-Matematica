export const gameCatalog = [
  {
    id: 'marble-star-challenge',
    title: 'Marble Star Challenge',
    description: 'Disegna le superfici matematiche e accompagna una pallina fra le stelle.',
    image: 'marble',
    version: '1.0.0',
  },
  {
    id: 'curve-architect',
    title: 'Curve Architect',
    description: 'Posiziona i nodi, raccogli le stelle e raggiungi il portale con la pista più semplice.',
    image: 'curve',
    version: '1.0.0',
  },
  {
    id: 'chess',
    title: 'Scacco Tattico',
    description: 'Conquista materiale, combina gli attacchi e prevedi le risposte fino al matto.',
    image: 'chess',
    version: '2.0.0',
  },
] as const;
export type CatalogGameId = (typeof gameCatalog)[number]['id'];
