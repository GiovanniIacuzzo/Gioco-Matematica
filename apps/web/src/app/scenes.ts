const star =
  '<path d="M0 -23 L7 -8 L24 -6 L12 6 L15 23 L0 15 L-15 23 L-12 6 L-24 -6 L-7 -8Z" stroke-linejoin="round" stroke-width="4" fill="#ffca37" stroke="#ffe494"/><path fill="#fff1b0" d="M0 -19L0 0L-19 -5L-6 -6Z"/>';
const stars = (points: number[][]) =>
  points
    .map(
      ([x, y]) =>
        '<g transform="translate(' + x + ' ' + y + ')"><circle r="39" fill="#ffda5918"/>' + star + '</g>',
    )
    .join('');
const paths = ['M-35 45 C120 40 127 252 300 236 S457 28 685 80', 'M-25 210 Q158 -73 302 133 T665 90'];
export function scene(i: number, hero = false) {
  const id = 'art' + i;
  const track = paths[i] || paths[0];
  const ribbon =
    i === 2
      ? '<path fill="#995139" d="M0 50H640V320H0Z"/><path fill="#cb8350" d="M0 25H640V260H0Z"/><path fill="#87c971" d="M0 17H640V35H0Z"/><path d="M280 -60V90Q280 127 198 139T126 333 M280 83Q280 101 407 140T497 333" stroke="#124970" stroke-width="98" fill="none"/><path d="M280 -60V90Q280 127 198 139T126 333 M280 83Q280 101 407 140T497 333" stroke="#3bcbfa" stroke-width="80" fill="none"/><path class="streamline" d="M280 -60V90Q280 127 198 139T126 333 M280 83Q280 101 407 140T497 333" stroke="#bdffff" stroke-width="7" stroke-dasharray="17 36" stroke-linecap="round" fill="none"/><path fill="#27678b" d="M0 264Q70 232 152 269T321 256T488 251T670 253V330H0Z"/><path fill="#1b9eda" d="M0 278Q70 246 152 283T321 270T488 265T670 267V330H0Z"/>' +
        stars([
          [198, 140],
          [436, 151],
        ])
      : '<path d="' +
        track +
        '" transform="translate(0 11)" fill="none" stroke="#111d4766" stroke-width="20"/><path d="' +
        track +
        '" stroke="' +
        (i ? '#ff9b38' : '#41d8c6') +
        '" stroke-width="13" fill="none"/><path d="' +
        track +
        '" stroke="' +
        (i ? '#ffe0ab' : '#bafff4') +
        '" transform="translate(0 -5)" stroke-width="4" fill="none"/>' +
        (i
          ? '<g fill="#4a8afa" stroke="#fff" stroke-width="5"><circle cx="78" cy="89" r="13"/><circle cx="210" cy="59" r="13"/><circle cx="302" cy="133" r="13"/><circle cx="453" cy="239" r="13"/></g>' +
            stars([
              [136, 32],
              [361, 146],
              [525, 187],
            ])
          : stars([
              [176, 89],
              [311, 179],
              [477, 58],
            ])) +
        '<g transform="translate(0 -31)"><circle r="28" fill="url(#' +
        id +
        'ball)" stroke="#d3f3ff" stroke-width="2"><animateMotion dur="3.3s" begin="indefinite" fill="freeze" path="' +
        track +
        '" keyPoints=".09;.9" keyTimes="0;1" calcMode="linear"/></circle></g>';
  return (
    '<svg class="scene" preserveAspectRatio="xMidYMid meet" viewBox="0 0 640 310" aria-hidden="true"><defs><linearGradient id="' +
    id +
    '" x2="1" y2="1"><stop stop-color="' +
    (i ? '#262456' : '#152856') +
    '"/><stop offset="1" stop-color="' +
    (i ? '#8a52da' : '#395be1') +
    '"/></linearGradient><radialGradient id="' +
    id +
    'ball" cx=".28" cy=".2" r=".8"><stop stop-color="#fff"/><stop offset=".35" stop-color="#a1eaff"/><stop offset=".83" stop-color="#378aff"/><stop offset="1" stop-color="#2350c1"/></radialGradient><pattern id="' +
    id +
    'grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" stroke="#fff" opacity=".17" fill="none"/></pattern></defs><rect width="640" height="310" fill="url(#' +
    id +
    ')"/><rect width="640" height="310" fill="url(#' +
    id +
    'grid)"/>' +
    (i < 2
      ? '<path d="M68 276H615M68 276V23" stroke="#eaf4ff" opacity=".32" stroke-width="2"/><g fill="#fff" opacity=".75"><circle cx="131" cy="214" r="3"/><circle cx="248" cy="111" r="3"/><circle cx="578" cy="136" r="4"/><circle cx="369" cy="28" r="2"/></g>'
      : '') +
    ribbon +
    (hero
      ? '<g fill="#fff" font-size="17" font-weight="650"><text x="78" y="33">y</text><text x="599" y="265">x</text></g>'
      : '') +
    '</svg>'
  );
}
export function animateScene(el: Element) {
  const a = el.querySelector('animateMotion') as SVGAnimationElement | null;
  if (!a) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !a.beginElement) {
    a.parentElement!.setAttribute('cx', '270');
    a.parentElement!.setAttribute('cy', '224');
  } else a.beginElement();
}
export function medal() {
  return (
    '<svg class="medal" viewBox="-58 -58 116 116" aria-hidden="true"><circle r="56" fill="#ffffff1c"/><circle r="43" fill="#e38316" stroke="#ffda6c" stroke-width="5"/><circle cy="-3" r="37" fill="#f3a322" stroke="#fff0b0" stroke-width="2"/><g transform="translate(0 -5) scale(1.13)">' +
    star +
    '</g></svg>'
  );
}
