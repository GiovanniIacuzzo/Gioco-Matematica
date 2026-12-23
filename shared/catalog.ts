export const gameCatalog=[
 {id:'ruscello',title:'Ruscello',description:'Scava il terreno e guida l’acqua fino al laghetto del castoro.',image:'stream',version:'0.4.0'},
 {id:'marble-star-challenge',title:'Marble Star Challenge',description:'Disegna le superfici matematiche e accompagna una pallina fra le stelle.',image:'marble',version:'1.0.0'},
] as const;
export type CatalogGameId=typeof gameCatalog[number]['id'];
