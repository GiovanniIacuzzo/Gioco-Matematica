import { number } from "../core/learning.mjs";
import { parseForecast } from "../core/forecast.mjs";
import { normalizeAngle } from "./input.mjs";

export function setupDialogs($, { angleContext, rotate, currentForecast, commit }) {
  $("angle-calculate").addEventListener("click", () => {
    const { log, span } = angleContext();
    if (!log) return;
    $("angle-goal").textContent = `L = ${number(log.length)} u, apertura verticale = ${number(span)} u. Calcola un angolo α tale che L·|sin α| copra l’apertura. Puoi usare arcsin(apertura ÷ L) per il minimo.`;
    $("angle-value").value = "";
    $("angle-feedback").textContent = "";
    $("angle-dialog").showModal();
  });
  $("angle-close").addEventListener("click", () => $("angle-dialog").close());
  $("angle-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const degrees = parseForecast($("angle-value").value, "score");
    const { log, span } = angleContext();
    if (degrees === null || Math.abs(degrees) > 360 || !log) {
      $("angle-feedback").textContent = "Inserisci un angolo tra −360° e 360°.";
      return;
    }
    const theta = degrees * Math.PI / 180;
    const projected = log.length * Math.abs(Math.sin(theta));
    const result = `${number(log.length)} × |sin ${number(degrees)}°| ≈ ${number(projected, 2)} u.`;
    if (projected < span - 0.1) {
      $("angle-feedback").textContent = `${result} L’apertura è ancora più larga.`;
      return;
    }
    if (rotate(normalizeAngle(theta))) {
      $("angle-dialog").close();
      $("status").textContent = result;
    } else $("angle-feedback").textContent = $("status").textContent;
  });

  $("cancel-forecast").addEventListener("click", () => $("forecast-dialog").close());
  $("forecast-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const prediction = parseForecast($("forecast-value").value, currentForecast().kind);
    if (prediction === null) {
      $("forecast-error").textContent = "Scrivi un numero valido per questa misura.";
      return;
    }
    $("forecast-dialog").close();
    commit(prediction);
  });

  return {
    forecast(isFree) {
      const forecast = currentForecast();
      const guide = isFree ? "Moltiplica il volume di ciascuna uscita per il suo peso e somma i contributi, negativi per le prese."
        : forecast.guide;
      $("forecast-question").textContent = forecast.question;
      $("forecast-unit").textContent = forecast.unit;
      $("forecast-help").textContent = `${guide} Stella entro ±${forecast.tolerance}% (margine minimo ${number(forecast.floor)} ${forecast.unit}).`;
      $("forecast-error").textContent = "";
      $("forecast-value").value = "";
      $("forecast-dialog").showModal();
      $("forecast-value").focus();
    }
  };
}
