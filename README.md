# Clima 🌍

Aplicação de previsão do tempo com **globo interativo**: ao buscar uma cidade, o planeta gira até ela, marca a localização e mostra o clima de agora com efeitos animados (sol, lua e estrelas, nuvens, chuva, neve, neblina, raios e vento forte).

Desenvolvido por [Anabelly Passos](https://anabellypassos.com.br).

## Funcionalidades

- Busca por cidade, por sugestões rápidas ou pela **localização do navegador**
- **Globo 3D** (projeção ortográfica com d3-geo) que gira até a cidade, com marcador e nome
- Sombra de **dia e noite** no globo calculada pela posição real do Sol
- **Hora local ao vivo** e selo de período (dia, noite, amanhecer, entardecer) no fuso da cidade
- **Efeitos de clima** em canvas, escolhidos pelo código da condição do OpenWeather
- Céu de fundo no estilo dos apps de previsão do tempo, com cores que mudam conforme o clima e o período, estrelas à noite e transição suave
- Temperatura, sensação térmica, mínima e máxima, umidade, vento com direção, nuvens, visibilidade, pressão, nascer e pôr do sol na hora local da cidade
- Alternância **°C / °F** e última cidade lembradas no navegador
- Mensagens de erro claras (cidade não encontrada, chave inválida, sem internet, limite de buscas)
- Responsivo, acessível (foco visível, `aria-live`, `prefers-reduced-motion`) e sem `innerHTML` com dados da API

## Tecnologias

HTML, CSS e JavaScript puros · [d3-geo](https://d3js.org/d3-geo) e [world-atlas](https://github.com/topojson/world-atlas) para o globo · Canvas API para os efeitos · [OpenWeather API](https://openweathermap.org/current) · Função serverless da Vercel para proteger a chave

## Estrutura

```
├── index.html
├── style.css
├── script.js          # tela, busca, tema e estado
├── js/
│   ├── api.js         # acesso à API (direto em dev, via /api/weather em produção)
│   ├── globe.js       # globo interativo
│   ├── effects.js     # efeitos de clima
│   ├── config.example.js
│   └── config.js      # sua chave local (ignorado pelo Git)
├── api/
│   └── weather.js     # função serverless que guarda a chave no servidor
├── .env.example
└── .gitignore
```

## Como rodar localmente

1. Crie uma conta grátis no [OpenWeather](https://home.openweathermap.org/api_keys) e copie sua chave.
2. Copie `js/config.example.js` para `js/config.js` e coloque a chave nele.
3. Abra o `index.html` no navegador (ou use a extensão Live Server do VS Code).

## Segurança da chave da API

Em um site só de front-end, qualquer chave escrita no JavaScript fica visível no DevTools. Por isso:

- **Desenvolvimento:** a chave fica em `js/config.js`, que está no `.gitignore` e nunca vai para o GitHub.
- **Produção:** o site chama `/api/weather`, uma função serverless que lê a chave da variável de ambiente `OPENWEATHER_API_KEY`. O navegador nunca recebe a chave, e as respostas ficam em cache por 5 minutos para economizar chamadas.

## Deploy na Vercel

1. Suba o projeto para o GitHub (o `js/config.js` fica de fora automaticamente).
2. Importe o repositório na [Vercel](https://vercel.com/new).
3. Em **Settings › Environment Variables**, crie `OPENWEATHER_API_KEY` com a sua chave.
4. Faça o deploy. Sem o `config.js`, o site usa a função `/api/weather` sozinho.
