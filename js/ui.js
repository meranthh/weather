// находим все нужные элементы страницы
const tabs = document.getElementById("tabs");
const loader = document.getElementById("loader");
const errorBox = document.getElementById("errorBox");
const errorText = document.getElementById("errorText");
const emptyBox = document.getElementById("emptyBox");
const weatherBox = document.getElementById("weather");
const forecast = document.getElementById("forecast");
const cityList = document.getElementById("cityList");

// показываем один блок остальные прячем
function showBlock(block) {
  loader.hidden = block !== loader;
  errorBox.hidden = block !== errorBox;
  emptyBox.hidden = block !== emptyBox;
  weatherBox.hidden = block !== weatherBox;
}

function showError(text) {
  errorText.textContent = text;
  showBlock(errorBox);
}

// создаем элемент с классом и текстом
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// по коду погоды получаем описание и иконку
function getWeatherInfo(code, isDay) {
  if (code === 0) return { text: "Ясно", icon: isDay ? "☀️" : "🌙" };
  if (code === 1) return { text: "Малооблачно", icon: isDay ? "🌤️" : "🌙" };
  if (code === 2) return { text: "Переменная облачность", icon: "⛅" };
  if (code === 3) return { text: "Пасмурно", icon: "☁️" };
  if (code === 45 || code === 48) return { text: "Туман", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { text: "Морось", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { text: "Дождь", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { text: "Снег", icon: "❄️" };
  if (code >= 80 && code <= 82) return { text: "Ливень", icon: "🌧️" };
  if (code === 85 || code === 86) return { text: "Снегопад", icon: "🌨️" };
  if (code >= 95) return { text: "Гроза", icon: "⛈️" };
  return { text: "Нет данных", icon: "❔" };
}

// округляем температуру и добавляем плюс
function formatTemp(temp) {
  const number = Math.round(temp);
  return (number > 0 ? "+" : "") + number + "°";
}

function getDayName(date, index) {
  if (index === 0) return "Сегодня";
  if (index === 1) return "Завтра";

  const name = date.toLocaleDateString("ru-RU", { weekday: "long" });
  return name[0].toUpperCase() + name.slice(1);
}

// выводим погоду на страницу
function renderWeather(city, data) {
  const current = data.current;
  const daily = data.daily;
  const info = getWeatherInfo(current.weather_code, current.is_day === 1);

  const place = city.region ? city.name + ", " + city.region : city.name;

  document.getElementById("placeName").textContent = place;
  document.getElementById("currentIcon").textContent = info.icon;
  document.getElementById("currentTemp").textContent = formatTemp(current.temperature_2m);
  document.getElementById("currentText").textContent = info.text;
  document.getElementById("feelsLike").textContent = formatTemp(current.apparent_temperature);
  document.getElementById("humidity").textContent = current.relative_humidity_2m + "%";
  document.getElementById("wind").textContent = Math.round(current.wind_speed_10m) + " м/с";

  // убираем старые карточки и рисуем новые
  forecast.innerHTML = "";

  daily.time.forEach(function (day, index) {
    const date = new Date(day + "T00:00");
    const dayInfo = getWeatherInfo(daily.weather_code[index], true);
    const dateText = date.toLocaleDateString("ru-RU", { day: "numeric", month: "long" });

    const temp = createElement("p", "day__temp", "");
    temp.append(
      createElement("span", "day__max", formatTemp(daily.temperature_2m_max[index])),
      " / ",
      createElement("span", "day__min", formatTemp(daily.temperature_2m_min[index]))
    );

    const card = createElement("article", "day", "");
    card.append(
      createElement("p", "day__name", getDayName(date, index)),
      createElement("p", "day__date", dateText),
      createElement("span", "day__icon", dayInfo.icon),
      createElement("p", "day__text", dayInfo.text),
      temp
    );

    forecast.append(card);
  });

  const time = new Date().toLocaleTimeString("ru-RU");
  document.getElementById("updatedAt").textContent = "Обновлено в " + time;

  showBlock(weatherBox);
}

// рисуем вкладки с городами
function renderTabs(cities, activeId, onSelect, onDelete) {
  tabs.innerHTML = "";

  cities.forEach(function (city) {
    const tab = createElement("div", "tab", "");

    if (city.id === activeId) {
      tab.classList.add("tab--active");
    }

    const nameBtn = createElement("button", "tab__name", city.name);
    nameBtn.type = "button";
    nameBtn.addEventListener("click", function () {
      onSelect(city.id);
    });
    tab.append(nameBtn);

    // текущее местоположение удалить нельзя
    if (!city.isGeo) {
      const deleteBtn = createElement("button", "tab__delete", "×");
      deleteBtn.type = "button";
      deleteBtn.setAttribute("aria-label", "Удалить город " + city.name);
      deleteBtn.addEventListener("click", function () {
        onDelete(city.id);
      });
      tab.append(deleteBtn);
    }

    tabs.append(tab);
  });
}

// выпадающий список с городами
function renderCityList(cities, onPick) {
  cityList.innerHTML = "";

  cities.forEach(function (city) {
    const text = city.region ? city.name + ", " + city.region : city.name;
    const item = createElement("li", "field__item", text);
    item.addEventListener("click", function () {
      onPick(city);
    });
    cityList.append(item);
  });

  cityList.hidden = cities.length === 0;
}