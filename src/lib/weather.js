/**
 * Weather, when it is actually available.
 *
 * Open-Meteo is a free, keyless forecast service. Nothing is cached as if it
 * were current: the response records when it was fetched, and a failed request
 * returns `unavailable` rather than a made-up forecast. A forecast is never a
 * guarantee, and the UI says so.
 */
const ENDPOINT = "https://api.open-meteo.com/v1/forecast";

const WMO = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Rain showers",
  82: "Violent showers",
  95: "Thunderstorm",
  96: "Thunderstorm",
  99: "Thunderstorm",
};

export const weatherLabel = (code) => WMO[code] || "Forecast available";

export const isWetCode = (code) =>
  [51, 53, 55, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(Number(code));

/**
 * Fetch a short daily forecast. Returns a status object, never throws.
 * `days` is capped at 7 by the provider's free tier.
 */
export async function fetchForecast(lat, lng, { days = 7, signal } = {}) {
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    return { status: "unavailable", reason: "No coordinates for this destination." };
  }
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "auto",
    forecast_days: String(Math.min(7, Math.max(1, days))),
  });

  try {
    const response = await fetch(`${ENDPOINT}?${params.toString()}`, { signal });
    if (!response.ok) {
      return { status: "unavailable", reason: `Forecast service returned ${response.status}.` };
    }
    const data = await response.json();
    const daily = data?.daily;
    if (!daily?.time?.length) {
      return { status: "unavailable", reason: "No daily forecast in the response." };
    }
    return {
      status: "ready",
      source: "Open-Meteo",
      fetchedAt: new Date().toISOString(),
      timezone: data.timezone || null,
      days: daily.time.map((date, index) => ({
        date,
        code: daily.weather_code?.[index] ?? null,
        label: weatherLabel(daily.weather_code?.[index]),
        max: daily.temperature_2m_max?.[index] ?? null,
        min: daily.temperature_2m_min?.[index] ?? null,
        rainChance: daily.precipitation_probability_max?.[index] ?? null,
      })),
    };
  } catch (error) {
    if (error?.name === "AbortError") return { status: "aborted" };
    return {
      status: "unavailable",
      reason: "The forecast service could not be reached from this browser.",
    };
  }
}

export function forecastFor(forecast, isoDate) {
  if (!forecast || forecast.status !== "ready" || !isoDate) return null;
  return forecast.days.find((day) => day.date === isoDate) || null;
}

/** A cautious, non-guaranteed planning hint. */
export function weatherAdvisory(day) {
  if (!day) return null;
  const rain = Number(day.rainChance);
  if (Number.isFinite(rain) && rain >= 60) {
    return {
      tone: "rain",
      text: `${rain}% chance of rain — keep an indoor option for the afternoon.`,
    };
  }
  if (Number.isFinite(rain) && rain >= 35) {
    return { tone: "maybe", text: `${rain}% chance of rain — a light jacket is sensible.` };
  }
  if (Number.isFinite(day.max) && day.max >= 34) {
    return { tone: "heat", text: `Around ${Math.round(day.max)}°C — plan the walk for the morning.` };
  }
  return null;
}
