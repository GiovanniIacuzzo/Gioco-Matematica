export function failure(level, reading, timedDrain) {
  if (level.limit != null && reading.height > level.limit) return "La piena ha superato la riva.";
  if (reading.time < level.duration) return null;
  for (const goal of level.objectives) {
    switch (goal.kind) {
      case "delivered":
        if (Math.max(...reading.water) < goal.minimumM3) return "Non è arrivata abbastanza acqua.";
        break;
      case "reserve":
        if (reading.reserve < goal.minimumM3) return "La paratoia ha lasciato entrare troppo poca acqua.";
        break;
      case "mill":
        if (reading.water[0] < goal.minimumM3) return "La ruota ha ricevuto troppo poca acqua.";
        break;
      case "finalLevel":
        if (reading.height > goal.maximumM) return "Alla fine il livello è rimasto troppo alto.";
        break;
      case "timedDrain":
        if (!timedDrain) return "Lo scarico non ha seguito il picco.";
        break;
    }
  }
  return null;
}
