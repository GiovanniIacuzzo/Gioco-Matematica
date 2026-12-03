export function variantFor(card, serial) {
  if (!serial) return card;
  const { definition: level } = card;
  const flipY = serial % 2 !== 0;
  const flipX = Math.floor(serial / 2) % 2 !== 0;
  const shift = [0, -20, 20, -10, 10][Math.floor(serial / 4) % 5];
  const transform = (p) => ({
    ...p, x: (flipX ? level.width - p.x : p.x) + shift,
    y: flipY ? level.height - p.y : p.y
  });
  const hazards = level.hazards?.flood ? { ...level.hazards, flood: transform(level.hazards.flood) } : level.hazards;
  return {
    ...card,
    variant: serial,
    marker: card.marker && transform(card.marker),
    definition: {
      ...level,
      hazards,
      bedTexture: level.bedTexture && { ...level.bedTexture, flipX, flipY, shift },
      source: transform(level.source),
      tributaries: level.tributaries?.map(transform),
      forbidden: level.forbidden?.map(transform),
      outlets: level.outlets.map(transform),
      terrain: level.terrain.map(({ from, to, radius }) => ({ from: transform(from), to: transform(to), radius })),
      log: { ...level.log, angle: Math.atan2((flipY ? -1 : 1) * Math.sin(level.log.angle),
        (flipX ? -1 : 1) * Math.cos(level.log.angle)) }
    }
  };
}
