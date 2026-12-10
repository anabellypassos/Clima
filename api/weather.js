/**
 * Função serverless (Vercel) que funciona como "proxy" para a API do OpenWeather.
 *
 * Por que existe?
 * Em um site só com HTML/CSS/JS, qualquer chave colocada no código fica visível
 * para quem abrir o DevTools. Aqui a chave fica guardada numa variável de ambiente
 * do servidor (OPENWEATHER_API_KEY) e o navegador nunca a vê.
 *
 * Uso: GET /api/weather?q=São Paulo   ou   GET /api/weather?lat=-23.5&lon=-46.6
 */
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

module.exports = async (req, res) => {
    const key = process.env.OPENWEATHER_API_KEY;
    if (!key) {
        return res.status(500).json({ cod: 500, message: 'OPENWEATHER_API_KEY não configurada no servidor.' });
    }

    const { q, lat, lon } = req.query || {};
    const params = new URLSearchParams({ units: 'metric', lang: 'pt_br', appid: key });

    if (typeof q === 'string' && q.trim() && q.trim().length <= 100) {
        params.set('q', q.trim());
    } else if (isValidCoord(lat, 90) && isValidCoord(lon, 180)) {
        params.set('lat', String(lat));
        params.set('lon', String(lon));
    } else {
        return res.status(400).json({ cod: 400, message: 'Informe ?q=cidade ou ?lat=..&lon=..' });
    }

    try {
        const response = await fetch(`${BASE_URL}?${params}`);
        const data = await response.json();
        // Guarda a resposta em cache por 5 minutos na CDN para economizar chamadas
        res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
        return res.status(response.status).json(data);
    } catch (error) {
        return res.status(502).json({ cod: 502, message: 'Falha ao consultar o OpenWeather.' });
    }
};

function isValidCoord(value, limit) {
    const n = Number(value);
    return value !== undefined && value !== '' && Number.isFinite(n) && Math.abs(n) <= limit;
}
