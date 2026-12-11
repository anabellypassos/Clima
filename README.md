<div align="center">

# 🌍 Clima

### Previsão do tempo com um globo 3D interativo

Busque qualquer cidade do mundo: o planeta gira até ela, marca o local e mostra o clima de agora com efeitos animados.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![D3.js](https://img.shields.io/badge/d3--geo-F9A03C?style=for-the-badge&logo=d3dotjs&logoColor=white)
![OpenWeather](https://img.shields.io/badge/OpenWeather_API-EB6E4B?style=for-the-badge&logo=openstreetmap&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## 🎬 Demonstração

https://github.com/user-attachments/assets/fb67219a-d445-4266-a847-2345d8964974

---

## ✨ Funcionalidades

| | |
|---|---|
| 🔎 **Busca inteligente** | Por nome da cidade, por sugestões rápidas ou pela **localização do navegador** |
| 🌐 **Globo 3D** | Projeção ortográfica com d3-geo: o planeta gira até a cidade, com marcador e nome. Dá para arrastar e girar com o mouse ou o dedo |
| 🌓 **Dia e noite reais** | A sombra no globo é calculada pela posição real do Sol |
| 🕒 **Hora local ao vivo** | Relógio e selo de período (dia, noite, amanhecer, entardecer) no fuso da cidade |
| 🌧️ **Efeitos de clima** | Sol, lua e estrelas, nuvens, chuva, neve, neblina, raios e vento forte, desenhados em canvas a partir do código da condição do OpenWeather |
| 🎨 **Céu dinâmico** | O fundo muda de cor conforme o clima e o período, com transição suave |
| 📊 **Dados completos** | Temperatura, sensação térmica, mínima e máxima, umidade, vento com direção, nuvens, visibilidade, pressão, nascer e pôr do sol |
| 🌡️ **°C / °F** | Alternância com um clique; a unidade e a última cidade ficam salvas no navegador |
| ⚠️ **Erros claros** | Cidade não encontrada, chave inválida, sem internet, limite de buscas |
| 📱 **Responsivo e acessível** | Layout para celular, foco visível, `aria-live`, `prefers-reduced-motion` e nada de `innerHTML` com dados da API |

---

## 🛠️ Tecnologias

- **HTML, CSS e JavaScript puros**, sem framework
- **[d3-geo](https://d3js.org/d3-geo)** + **[world-atlas](https://github.com/topojson/world-atlas)** para o globo
- **Canvas API** para os efeitos de clima
- **[OpenWeather API](https://openweathermap.org/current)** para os dados
- **Função serverless na Vercel** para proteger a chave da API

---

## 📁 Estrutura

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

---

## 🚀 Como rodar localmente

1. Crie uma conta grátis no [OpenWeather](https://home.openweathermap.org/api_keys) e copie sua chave.
2. Copie `js/config.example.js` para `js/config.js` e coloque a chave nele.
3. Abra o `index.html` no navegador (ou use a extensão **Live Server** do VS Code).

---

## 🔐 Segurança da chave da API

Em um site só de front-end, qualquer chave escrita no JavaScript fica visível no DevTools. Por isso:

- **Desenvolvimento:** a chave fica em `js/config.js`, que está no `.gitignore` e nunca vai para o GitHub.
- **Produção:** o site chama `/api/weather`, uma função serverless que lê a chave da variável de ambiente `OPENWEATHER_API_KEY`. O navegador nunca recebe a chave, e as respostas ficam em cache por 5 minutos para economizar chamadas.

---

## ☁️ Deploy na Vercel

1. Suba o projeto para o GitHub (o `js/config.js` fica de fora automaticamente).
2. Importe o repositório na [Vercel](https://vercel.com/new).
3. Em **Settings › Environment Variables**, crie `OPENWEATHER_API_KEY` com a sua chave.
4. Faça o deploy. Sem o `config.js`, o site usa a função `/api/weather` sozinho.

---

<div align="center">

### 👩‍💻 Desenvolvido por Anabelly Passos

[![Site](https://img.shields.io/badge/anabellypassos.com.br-0d1426?style=for-the-badge&logo=googlechrome&logoColor=7dd3fc)](https://anabellypassos.com.br)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/anabellypassos)

Dados de clima: [OpenWeather](https://openweathermap.org)

</div>
