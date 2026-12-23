export function illustration(marble: boolean,curve=false):string {
 if(curve)return illustration(true).replaceAll('night','curveNight').replaceAll('ball','curveBall').replaceAll('grid-true','grid-curve').replace('#364dc1','#196d83').replace('#7de8d1','#ffaf49').replace('</svg>','<g fill="#3983e8" stroke="#fff" stroke-width="4"><circle cx="60" cy="65" r="10"/><circle cx="245" cy="172" r="10"/><circle cx="401" cy="150" r="10"/><circle cx="543" cy="60" r="10"/></g></svg>');
  const stars = [
    [168, 126],
    [343, 162],
    [493, 74],
  ];
  return `<svg class="art" preserveAspectRatio="xMidYMid slice" viewBox="0 0 600 226" aria-hidden="true">
 <defs>
 <linearGradient id="night" x2="1" y2="1"><stop stop-color="#172952"/><stop offset="1" stop-color="#364dc1"/></linearGradient>
 <radialGradient id="ball" cx=".28" cy=".2" r=".75"><stop stop-color="white"/><stop offset=".5" stop-color="#b6e4ff"/><stop offset="1" stop-color="#5196fb"/></radialGradient>
 <pattern id="grid-${marble}" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M36 0H0V36" fill="none" stroke="#ffffff22"/></pattern></defs>
 <rect width="600" height="226" fill="${marble ? 'url(#night)' : '#164b57'}"/><rect width="600" height="226" fill="url(#grid-${marble})"/>
 ${
   marble
     ? `<path d="M-20 62 C105 42 160 209 324 186 S483 61 630 51" fill="none" stroke="#132866" stroke-width="16"/>
 <path d="M-20 54 C105 34 160 201 324 178 S483 53 630 43" fill="none" stroke="#7de8d1" stroke-width="7"/>
 <path d="M91 27 Q142 135 230 142 T429 93" fill="none" stroke="#fff9" stroke-width="2" stroke-dasharray="4 7"/>
 <circle cx="103" cy="65" r="21" fill="url(#ball)"/>
 ${stars.map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="27" fill="#ffde651c"/><path fill="#ffcd55" stroke="#ffe296" stroke-width="2" d="M0 -16L5 -5L17 -4L8 4L11 16L0 10L-11 16L-8 4L-17 -4L-5 -5Z"/></g>`).join('')}
 <g fill="#fff" opacity=".8"><circle cx="42" cy="160" r="3"/><circle cx="287" cy="60" r="3"/><circle cx="370" cy="86" r="2"/><circle cx="555" cy="145" r="3"/></g>`
     : `<path d="M0 82Q117 26 228 115T440 80T600 27V226H0" fill="#489f93"/><path d="M0 106Q117 50 228 139T440 104T600 51V226H0" fill="#60c5da"/><path d="M0 121Q117 65 228 154T440 119T600 66" fill="none" stroke="#d3fbfa" stroke-width="6"/><path d="M0 174Q117 118 228 207T440 172T600 119V230H0" fill="#226873"/>`
 }
 </svg>`;
}
