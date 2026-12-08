export const marbleScoringVersion='stars-proportional-v1';
export function scoreStars(collected:number,total:number){if(!Number.isInteger(total)||total<=0||!Number.isInteger(collected)||collected<0||collected>total)throw new RangeError('Conteggio stelle non valido.');return Math.floor(100*collected/total);}
