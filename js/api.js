/**
 * Camada de acesso à API de clima.
 *
 * - Em desenvolvimento (abrindo o index.html no navegador), usa a chave do
 *   arquivo js/config.js, que NÃO vai para o GitHub (está no .gitignore).
 * - Em produção (Vercel), não existe config.js: as buscas vão para /api/weather,
 *   a função serverless que guarda a chave numa variável de ambiente.
 */
const WeatherAPI = (() => {
    const DIRECT_URL = 'https://api.openweathermap.org/data/2.5/weather';
    const PROXY_URL = '/api/weather';
    const TIMEOUT_MS = 10000;

    class WeatherError extends Error {
        constructor(message, status) {
            super(message);
            this.name = 'WeatherError';
            this.status = status;
        }
    }

    function buildUrl(params) {
        const key = window.APP_CONFIG && window.APP_CONFIG.OPENWEATHER_KEY;
        const query = new URLSearchParams(params);

        if (key) {
            query.set('appid', key);
            query.set('units', 'metric');
            query.set('lang', 'pt_br');
            return `${DIRECT_URL}?${query}`;
        }
        return `${PROXY_URL}?${query}`;
    }

    async function request(params) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

        let response;
        try {
            response = await fetch(buildUrl(params), { signal: controller.signal });
        } catch (error) {
            throw new WeatherError('Falha de rede', 0);
        } finally {
            clearTimeout(timer);
        }

        const data = await response.json().catch(() => ({}));
        const code = Number(data.cod);

        if (!response.ok || code !== 200) {
            throw new WeatherError(data.message || 'Erro na API', code || response.status);
        }
        return data;
    }

    return {
        WeatherError,
        byCity: (city) => request({ q: city }),
        byCoords: (lat, lon) => request({ lat, lon }),
    };
})();
