/**
 * Clima: controla a busca, a tela de resultado, o tema e conecta
 * a API (js/api.js) com o globo (js/globe.js) e os efeitos (js/effects.js).
 */
(() => {
    'use strict';

    const $ = (selector) => document.querySelector(selector);

    const els = {
        form: $('.busca'),
        input: $('#searchInput'),
        geoBtn: $('#geoBtn'),
        empty: $('#vazio'),
        card: $('#resultado'),
        warning: $('#aviso'),
        city: $('#cidade'),
        localDate: $('#dataLocal'),
        clock: $('#relogio'),
        period: $('#periodo'),
        periodIcon: $('#periodoIcone'),
        periodText: $('#periodoTexto'),
        icon: $('#icone'),
        temp: $('#temp'),
        description: $('#descricao'),
        range: $('#faixa'),
        humidity: $('#umidade'),
        humidityBar: $('#umidadeBarra'),
        wind: $('#vento'),
        windArrow: $('#ventoSeta'),
        windDir: $('#ventoDir'),
        clouds: $('#nuvens'),
        cloudsBar: $('#nuvensBarra'),
        visibility: $('#visibilidade'),
        pressure: $('#pressao'),
        sunrise: $('#nascer'),
        sunset: $('#por'),
    };

    const STORAGE_KEYS = { city: 'clima:ultimaCidade', unit: 'clima:unidade' };

    // localStorage pode falhar (aba anônima, bloqueio de cookies), então sempre com try/catch
    const storage = {
        get(key) { try { return localStorage.getItem(key); } catch { return null; } },
        set(key, value) { try { localStorage.setItem(key, value); } catch { /* sem problema */ } },
    };

    const state = {
        unit: storage.get(STORAGE_KEYS.unit) === 'F' ? 'F' : 'C',
        data: null,
        period: null,
        requestId: 0,
    };

    // Ícones (SVG fixos) e nomes de cada período do dia
    const PERIODS = {
        dia: {
            label: 'Dia',
            icon: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
        },
        noite: {
            label: 'Noite',
            icon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
        },
        amanhecer: {
            label: 'Amanhecer',
            icon: '<path d="M7 17a5 5 0 0 1 10 0M3 17h18M12 3v5M9 6l3-3 3 3M5.2 11.2l1.4 1.4M18.8 11.2l-1.4 1.4M4 21h16"/>',
        },
        entardecer: {
            label: 'Entardecer',
            icon: '<path d="M7 17a5 5 0 0 1 10 0M3 17h18M12 3v5M9 5l3 3 3-3M5.2 11.2l1.4 1.4M18.8 11.2l-1.4 1.4M4 21h16"/>',
        },
    };

    // Atualiza relógio e período da cidade a cada 15 segundos
    setInterval(() => { if (state.data) updateClock(state.data); }, 15000);

    // Se o ícone do OpenWeather não carregar, esconde em vez de mostrar imagem quebrada
    els.icon.addEventListener('error', () => { els.icon.style.visibility = 'hidden'; });
    els.icon.addEventListener('load', () => { els.icon.style.visibility = 'visible'; });

    Globe.init($('#globe'));
    WeatherFX.init($('#fx'));
    updateUnitButtons();

    // ---------- Eventos ----------

    els.form.addEventListener('submit', (event) => {
        event.preventDefault();
        const city = els.input.value.trim();
        if (!city) {
            showWarning('Digite o nome de uma cidade.', true);
            els.input.focus();
            return;
        }
        search(() => WeatherAPI.byCity(city));
    });

    document.querySelectorAll('[data-cidade]').forEach((button) => {
        button.addEventListener('click', () => {
            els.input.value = button.dataset.cidade;
            search(() => WeatherAPI.byCity(button.dataset.cidade));
        });
    });

    els.geoBtn.addEventListener('click', () => {
        if (!navigator.geolocation) {
            showWarning('Seu navegador não permite usar a localização.', true);
            return;
        }
        showWarning('Pegando sua localização...');
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => search(() => WeatherAPI.byCoords(coords.latitude, coords.longitude)),
            () => showWarning('Não conseguimos acessar sua localização. Verifique a permissão do navegador.', true),
            { timeout: 10000 }
        );
    });

    document.querySelectorAll('[data-unit]').forEach((button) => {
        button.addEventListener('click', () => {
            state.unit = button.dataset.unit;
            storage.set(STORAGE_KEYS.unit, state.unit);
            updateUnitButtons();
            if (state.data) render(state.data, { animateGlobe: false });
        });
    });

    // Abre já com a última cidade pesquisada
    const lastCity = storage.get(STORAGE_KEYS.city);
    if (lastCity) {
        els.input.value = lastCity;
        search(() => WeatherAPI.byCity(lastCity));
    }

    // ---------- Busca ----------

    async function search(fetcher) {
        // Se a pessoa buscar duas cidades rápido, só a última resposta vale
        const id = ++state.requestId;
        setLoading(true);
        showWarning('Buscando o clima...');

        try {
            const data = await fetcher();
            if (id !== state.requestId) return;

            console.log('Resposta da API:', data);

            state.data = data;
            render(data, { animateGlobe: true });
            storage.set(STORAGE_KEYS.city, data.name);
            showWarning('');
        } catch (error) {
            if (id !== state.requestId) return;
            console.error(error);
            showWarning(errorMessage(error), true);
        } finally {
            if (id === state.requestId) setLoading(false);
        }
    }

    function errorMessage(error) {
        switch (error.status) {
            case 404: return 'Não encontramos essa cidade. Confira o nome e tente de novo.';
            case 401: return 'Chave da API inválida ou ausente. Veja o README para configurar.';
            case 429: return 'Muitas buscas em pouco tempo. Espere um instante e tente de novo.';
            case 0: return 'Sem conexão com o serviço de clima. Verifique sua internet.';
            default: return 'Não foi possível buscar o clima agora. Tente novamente.';
        }
    }

    // ---------- Tela ----------

    function render(data, { animateGlobe }) {
        const weather = data.weather[0];

        if (animateGlobe) {
            Globe.flyTo(data.coord.lon, data.coord.lat, `${data.name}, ${data.sys.country}`);
        }

        state.period = null; // força aplicar tema e efeitos de novo
        updateClock(data);

        // textContent em vez de innerHTML: o texto da API nunca vira HTML
        els.city.textContent = `${data.name}, ${data.sys.country}`;
        els.icon.src = `https://openweathermap.org/img/wn/${weather.icon}@4x.png`;
        els.icon.alt = weather.description;
        els.temp.textContent = formatTemp(data.main.temp);
        els.description.textContent = weather.description;
        els.range.textContent =
            `Sensação ${formatTemp(data.main.feels_like)} · Mín ${formatTemp(data.main.temp_min)} · Máx ${formatTemp(data.main.temp_max)}`;

        els.humidity.textContent = `${data.main.humidity}%`;
        els.humidityBar.style.width = `${data.main.humidity}%`;

        // A API manda o vento em m/s; multiplicamos por 3,6 para km/h
        const windKmh = Math.round(data.wind.speed * 3.6);
        els.wind.textContent = `${windKmh} km/h`;
        // "deg" é de onde o vento vem; a seta aponta para onde ele vai
        els.windArrow.style.transform = `rotate(${(data.wind.deg || 0) + 180}deg)`;
        els.windDir.textContent = `de ${compass(data.wind.deg || 0)}`;

        els.clouds.textContent = `${data.clouds.all}%`;
        els.cloudsBar.style.width = `${data.clouds.all}%`;
        els.visibility.textContent = data.visibility != null ? `${(data.visibility / 1000).toFixed(1).replace('.0', '')} km` : '--';
        els.pressure.textContent = `${data.main.pressure} hPa`;
        els.sunrise.textContent = formatTime(data.sys.sunrise, data.timezone);
        els.sunset.textContent = formatTime(data.sys.sunset, data.timezone);

        els.empty.hidden = true;
        els.card.hidden = false;
    }

    /** Relógio, data e período (dia/noite...) no fuso da cidade */
    function updateClock(data) {
        const nowSec = Date.now() / 1000;
        els.clock.textContent = formatTime(nowSec, data.timezone);
        els.localDate.textContent = formatDate(nowSec, data.timezone);

        const period = getPeriod(data, nowSec);
        if (period === state.period) return;
        state.period = period;

        const info = PERIODS[period];
        els.periodIcon.innerHTML = info.icon;
        els.periodText.textContent = info.label;
        els.period.dataset.periodo = period;

        // tema do fundo e efeitos sobre o globo acompanham o período
        const condition = WeatherFX.set(data, period === 'noite');
        document.body.dataset.theme = condition.key;
        document.body.dataset.periodo = period;
    }

    /**
     * Compara a hora atual com o nascer e o pôr do sol da cidade.
     * Até 45 minutos antes/depois deles conta como amanhecer/entardecer.
     */
    function getPeriod(data, nowSec) {
        const { sunrise, sunset } = data.sys;
        if (!sunrise || !sunset) {
            return data.weather[0].icon.endsWith('n') ? 'noite' : 'dia';
        }
        // nascer/pôr do sol podem ser de "ontem" ou "amanhã": compara só a hora do dia
        const daySeconds = (t) => (((t + data.timezone) % 86400) + 86400) % 86400;
        const distance = (a, b) => Math.min(Math.abs(a - b), 86400 - Math.abs(a - b));
        const now = daySeconds(nowSec);
        const rise = daySeconds(sunrise);
        const set = daySeconds(sunset);
        const margin = 45 * 60;

        if (distance(now, rise) <= margin) return 'amanhecer';
        if (distance(now, set) <= margin) return 'entardecer';
        const isDay = rise < set ? now > rise && now < set : now > rise || now < set;
        return isDay ? 'dia' : 'noite';
    }

    function formatDate(seconds, timezone) {
        const date = new Date((seconds + timezone) * 1000);
        const text = new Intl.DateTimeFormat('pt-BR', {
            weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
        }).format(date);
        return text.charAt(0).toUpperCase() + text.slice(1);
    }

    function formatTemp(celsius) {
        const value = state.unit === 'F' ? celsius * 9 / 5 + 32 : celsius;
        return `${Math.round(value)}°`;
    }

    // Converte um horário da API (segundos UTC) para a hora local da cidade
    function formatTime(seconds, timezone) {
        const date = new Date((seconds + timezone) * 1000);
        const h = String(date.getUTCHours()).padStart(2, '0');
        const m = String(date.getUTCMinutes()).padStart(2, '0');
        return `${h}:${m}`;
    }

    function compass(deg) {
        const points = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
        return points[Math.round(deg / 45) % 8];
    }

    function updateUnitButtons() {
        document.querySelectorAll('[data-unit]').forEach((button) => {
            const active = button.dataset.unit === state.unit;
            button.classList.toggle('ativo', active);
            button.setAttribute('aria-pressed', String(active));
        });
    }

    function setLoading(loading) {
        els.form.classList.toggle('carregando', loading);
        els.form.querySelector('.btn-buscar').disabled = loading;
    }

    function showWarning(message, isError = false) {
        els.warning.textContent = message;
        els.warning.classList.toggle('erro', isError);
    }
})();
