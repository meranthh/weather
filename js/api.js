const WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const CITY_URL = "https://geocoding-api.open-meteo.com/v1/search";

// общая функция для запросов
async function getJson(url) {
  // no-store - чтобы данные не брались из кэша браузера
  // через 10 секунд без ответа запрос отменится
  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000)
  });

  if (!response.ok) {
    throw new Error("Ошибка сервера: " + response.status);
  }

  return response.json();
}

// погода по координатам
function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    wind_speed_unit: "ms",
    timezone: "auto",
    forecast_days: 5
  });

  return getJson(WEATHER_URL + "?" + params);
}

// поиск городов для выпадающего списка
async function searchCities(text) {
  const params = new URLSearchParams({
    name: text,
    count: 6,
    language: "ru",
    format: "json"
  });

  const data = await getJson(CITY_URL + "?" + params);

  // если ничего не нашлось, поля results в ответе нет
  const results = data.results || [];

  return results.map(function (city) {
    return {
      id: String(city.id),
      name: city.name,
      region: [city.admin1, city.country].filter(Boolean).join(", "),
      lat: city.latitude,
      lon: city.longitude
    };
  });
}