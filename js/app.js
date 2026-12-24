const refreshBtn = document.getElementById("refreshBtn");
const cityModal = document.getElementById("cityModal");
const cityForm = document.getElementById("cityForm");
const cityInput = document.getElementById("cityInput");
const cityError = document.getElementById("cityError");

// достаем сохраненные города
const savedData = loadData();
let cities = savedData.cities;
let activeId = savedData.activeId;

let selectedCity = null; // город выбранный в списке
let searchTimer = null;
let searchNumber = 0; // номера запросов нужны шоб не показать устаревший ответ
let weatherNumber = 0; 

// погода 

async function loadWeather() {
  weatherNumber++;
  const number = weatherNumber;

  const city = cities.find(function (item) {
    return item.id === activeId;
  });

  if (!city) {
    refreshBtn.disabled = true;
    showBlock(emptyBox);
    return;
  }

  refreshBtn.disabled = true;
  showBlock(loader);

  try {
    const data = await getWeather(city.lat, city.lon);

    // пока ждали ответ, могли открыть другой город
    if (number !== weatherNumber) return;

    renderWeather(city, data);
  } catch (error) {
    if (number !== weatherNumber) return;

    console.error(error);
    showError("Не удалось загрузить погоду. Проверьте интернет и попробуйте снова.");
  }

  refreshBtn.disabled = false;
}

// города

// сохраняем города, обновляем вкладки и погоду
function updateApp() {
  saveData(cities, activeId);
  renderTabs(cities, activeId, selectCity, deleteCity);
  loadWeather();
}

function selectCity(id) {
  activeId = id;
  updateApp();
}

function deleteCity(id) {
  cities = cities.filter(function (city) {
    return city.id !== id;
  });

  // если удалили открытый город, открываем первый
  if (activeId === id) {
    activeId = cities.length > 0 ? cities[0].id : null;
  }

  updateApp();
}

function addCity(city) {
  const isAdded = cities.some(function (item) {
    return item.id === city.id;
  });

  if (isAdded) {
    showCityError("Этот город уже добавлен");
    return;
  }

  cities.push(city);
  activeId = city.id;
  closeModal();
  updateApp();
}

// гео

function askLocation() {
  refreshBtn.disabled = true;
  showBlock(loader);

  if (!navigator.geolocation) {
    onLocationError();
    return;
  }

  navigator.geolocation.getCurrentPosition(onLocationSuccess, onLocationError, {
    timeout: 10000
  });
}

function onLocationSuccess(position) {
  cities.unshift({
    id: "geo",
    name: "Текущее местоположение",
    region: "",
    lat: position.coords.latitude,
    lon: position.coords.longitude,
    isGeo: true
  });

  // если город уже успели добавить вручную его не переключаем
  if (!activeId) {
    activeId = "geo";
  }

  updateApp();
}

function onLocationError() {
  // город уже добавили вручную форма не нужна
  if (cities.length > 0) return;

  showBlock(emptyBox);

  if (cityModal.hidden) {
    openModal("Выберите город", "Не удалось определить местоположение. Введите город вручную.");
  }
}

// окно с формой 

function openModal(title, hint) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalHint").textContent = hint;

  cityInput.value = "";
  selectedCity = null;
  clearCityError();
  renderCityList([], pickCity);

  cityModal.hidden = false;
  cityInput.focus();
}

function closeModal() {
  stopSearch();
  cityModal.hidden = true;
}

function openAddModal() {
  openModal("Добавить город", "Начните вводить название и выберите город из списка.");
}

function showCityError(text) {
  cityError.textContent = text;
  cityInput.classList.add("field__input--error");
}

function clearCityError() {
  cityError.textContent = "";
  cityInput.classList.remove("field__input--error");
}

// отменяем таймер и делаем старые запросы неактуальными
function stopSearch() {
  clearTimeout(searchTimer);
  searchNumber++;
}

function pickCity(city) {
  stopSearch();
  selectedCity = city;
  cityInput.value = city.name;
  clearCityError();
  renderCityList([], pickCity);
}

// ищем города для выпадающего списка
async function showSuggestions(text) {
  const number = searchNumber;

  try {
    const found = await searchCities(text);
    if (number !== searchNumber) return;

    renderCityList(found, pickCity);

    if (found.length === 0) {
      showCityError("Такой город не найден");
    }
  } catch (error) {
    if (number !== searchNumber) return;

    console.error(error);
    showCityError("Не удалось загрузить список городов");
  }
}

// проверяем город если его ввели но не выбрали в списке
async function checkCity(text) {
  const number = searchNumber;

  try {
    const found = await searchCities(text);
    if (number !== searchNumber) return;

    const same = found.filter(function (city) {
      return city.name.toLowerCase() === text.toLowerCase();
    });

    if (same.length === 1) {
      addCity(same[0]);
    } else if (found.length > 0) {
      renderCityList(found, pickCity);
      showCityError("Выберите город из списка");
    } else {
      renderCityList([], pickCity);
      showCityError("Такой город не найден");
    }
  } catch (error) {
    if (number !== searchNumber) return;

    console.error(error);
    showCityError("Не удалось проверить город. Попробуйте еще раз.");
  }
}

// события 

cityInput.addEventListener("input", function () {
  stopSearch();
  selectedCity = null;
  clearCityError();

  const text = cityInput.value.trim();

  if (text.length < 2) {
    renderCityList([], pickCity);
    return;
  }

  // ждем пока пользователь перестанет печатать
  searchTimer = setTimeout(function () {
    showSuggestions(text);
  }, 300);
});

cityForm.addEventListener("submit", function (event) {
  event.preventDefault();
  stopSearch();
  clearCityError();

  const text = cityInput.value.trim();

  if (text === "") {
    showCityError("Введите название города");
  } else if (selectedCity) {
    addCity(selectedCity);
  } else {
    checkCity(text);
  }
});

refreshBtn.addEventListener("click", loadWeather);
document.getElementById("retryBtn").addEventListener("click", loadWeather);
document.getElementById("addCityBtn").addEventListener("click", openAddModal);
document.getElementById("emptyAddBtn").addEventListener("click", openAddModal);
document.getElementById("closeModalBtn").addEventListener("click", closeModal);

// закрытие по клику на фон и по эскейпу
cityModal.addEventListener("click", function (event) {
  if (event.target === cityModal) closeModal();
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && !cityModal.hidden) closeModal();
});

// запуск 

if (cities.length > 0) {
  updateApp();
} else {
  askLocation();
}