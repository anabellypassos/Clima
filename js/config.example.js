/**
 * Configuração para rodar o projeto localmente.
 *
 * 1. Copie este arquivo e renomeie a cópia para: js/config.js
 * 2. Coloque sua chave do OpenWeather (https://home.openweathermap.org/api_keys)
 *
 * O js/config.js está no .gitignore, então sua chave não vai para o GitHub.
 * Em produção (Vercel) não use este arquivo: configure a variável de ambiente
 * OPENWEATHER_API_KEY e o site passa a usar a função /api/weather.
 */
window.APP_CONFIG = {
    OPENWEATHER_KEY: 'COLOQUE_SUA_CHAVE_AQUI',
};
