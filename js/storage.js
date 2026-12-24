const STORAGE_KEY = "weather-app";

// сохраняем список городов и id открытого города
function saveData(cities, activeId) {
  const data = { cities: cities, activeId: activeId };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Не получилось сохранить данные", error);
  }
}

// достаем данные, если их нетвозвращаем пустой список
function loadData() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (data && Array.isArray(data.cities)) {
      return data;
    }
  } catch (error) {
    console.error("Не получилось прочитать данные", error);
  }

  return { cities: [], activeId: null };
}