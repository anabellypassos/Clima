/**
 * Efeitos de clima desenhados por cima do globo:
 * sol, lua e estrelas, nuvens, chuva, neve, neblina, raios e vento forte.
 *
 * O tipo de efeito vem do código "weather[0].id" da API do OpenWeather:
 * https://openweathermap.org/weather-conditions
 */
const WeatherFX = (() => {
    const STRONG_WIND = 8; // m/s (≈ 29 km/h)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let canvas, ctx;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let cfg = null;
    let drops = [], flakes = [], clouds = [], streaks = [], stars = [], fog = [];
    let flash = 0;
    let bolt = null;
    let nextFlash = 0;
    let last = 0;

    const rand = (min, max) => min + Math.random() * (max - min);

    /** Traduz a resposta da API em uma "condição" usada pelo visual */
    function classify(data, isNight) {
        const weather = data.weather[0];
        const id = weather.id;
        const night = typeof isNight === 'boolean' ? isNight : weather.icon.endsWith('n');
        let key;
        if (id >= 200 && id < 300) key = 'storm';
        else if (id >= 300 && id < 400) key = 'drizzle';
        else if (id >= 500 && id < 600) key = 'rain';
        else if (id >= 600 && id < 700) key = 'snow';
        else if (id >= 700 && id < 800) key = 'fog';
        else if (id === 800) key = 'clear';
        else key = 'clouds';

        return {
            id,
            key,
            night,
            windSpeed: (data.wind && data.wind.speed) || 0,
            windDeg: (data.wind && data.wind.deg) || 0,
        };
    }

    function init(element) {
        canvas = element;
        ctx = canvas.getContext('2d');
        resize();
        new ResizeObserver(resize).observe(canvas.parentElement);
        requestAnimationFrame(loop);
    }

    function resize() {
        const box = canvas.parentElement.getBoundingClientRect();
        W = box.width;
        H = box.height;
        dpr = window.devicePixelRatio || 1;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        if (cfg) build();
    }

    function geo() {
        if (window.Globe) return Globe.geometry();
        return { cx: W / 2, cy: H / 2 + W * 0.06, r: W * 0.34 };
    }

    function set(data, isNight) {
        cfg = classify(data, isNight);
        // direção para onde o vento sopra no eixo X (-1 esquerda, 1 direita)
        const dirX = -Math.sin((cfg.windDeg * Math.PI) / 180);
        cfg.dirX = Math.abs(dirX) < 0.15 ? 1 : Math.sign(dirX);
        cfg.windFactor = Math.min(1, cfg.windSpeed / 14);
        build();
        return cfg;
    }

    function amounts(c) {
        const id = c.id;
        let rain = 0, snow = 0, cloudCount = 0, cloudTone = 'light';
        let sun = false, moon = false, starsOn = false, fogOn = false, storm = false;

        if (c.key === 'storm') { rain = id === 210 || id === 211 ? 90 : 200; cloudCount = 5; cloudTone = 'dark'; storm = true; }
        if (c.key === 'drizzle') { rain = 55; cloudCount = 4; cloudTone = 'gray'; }
        if (c.key === 'rain') {
            rain = id === 500 ? 90 : id === 501 ? 140 : 210;
            if (id === 511) snow = 50;
            cloudCount = 4;
            cloudTone = 'gray';
        }
        if (c.key === 'snow') {
            snow = id === 600 ? 60 : id === 602 ? 180 : 110;
            if (id >= 611 && id <= 616) rain = 50;
            cloudCount = 4;
        }
        if (c.key === 'fog') { fogOn = true; cloudCount = 1; }
        if (c.key === 'clear') { sun = !c.night; moon = c.night; starsOn = c.night; }
        if (c.key === 'clouds') {
            cloudCount = { 801: 1, 802: 3, 803: 4, 804: 5 }[id] || 3;
            if (id <= 802) { sun = !c.night; moon = c.night; starsOn = c.night; }
            if (id === 804) cloudTone = 'gray';
        }

        let windStreaks = 0;
        if (c.windSpeed >= STRONG_WIND) windStreaks = Math.min(14, 5 + Math.round((c.windSpeed - STRONG_WIND) * 1.2));
        else if (c.windSpeed >= 5) windStreaks = 2;

        const scale = reduceMotion ? 0.4 : 1;
        return {
            rain: Math.round(rain * scale),
            snow: Math.round(snow * scale),
            cloudCount, cloudTone, sun, moon, starsOn, fogOn, storm,
            windStreaks: Math.round(windStreaks * scale),
        };
    }

    function build() {
        const { cx, cy, r } = geo();
        const a = amounts(cfg);
        cfg.a = a;

        const left = cx - r * 1.15;
        const right = cx + r * 1.15;
        const top = cy - r * 0.95;

        drops = Array.from({ length: a.rain }, () => ({
            x: rand(left, right), y: rand(top, H), len: rand(10, 18), speed: rand(7, 11),
        }));
        flakes = Array.from({ length: a.snow }, () => ({
            x: rand(left, right), y: rand(top, H), size: rand(1.5, 3.6), speed: rand(0.6, 1.4), phase: rand(0, 6.28),
        }));
        clouds = Array.from({ length: a.cloudCount }, (_, i) => makeCloud(i, a.cloudCount, cx, cy, r, a.cloudTone));
        streaks = Array.from({ length: a.windStreaks }, () => makeStreak(cx, cy, r, true));
        stars = a.starsOn
            ? Array.from({ length: 70 }, () => ({ x: rand(0, W), y: rand(0, H), size: rand(0.5, 1.6), phase: rand(0, 6.28) }))
                .filter((s) => Math.hypot(s.x - cx, s.y - cy) > r * 1.15)
            : [];
        fog = a.fogOn
            ? Array.from({ length: 5 }, (_, i) => ({ y: cy - r * 0.7 + i * r * 0.38, x: rand(-W, W), speed: rand(0.15, 0.35) }))
            : [];
        nextFlash = performance.now() + 1200;
    }

    function makeCloud(i, total, cx, cy, r, tone) {
        const spread = r * 3;
        const s = rand(0.75, 1.15) * r * 0.2;
        const puffs = [];
        const n = 5;
        for (let p = 0; p < n; p++) {
            puffs.push({ dx: (p - (n - 1) / 2) * s * 0.75, dy: -Math.sin((p / (n - 1)) * Math.PI) * s * 0.55, r: s * rand(0.55, 0.85) });
        }
        return {
            x: cx - spread / 2 + (spread / total) * (i + 0.5) + rand(-r * 0.15, r * 0.15),
            y: cy - r * rand(0.88, 1.05),
            puffs,
            width: s * 4,
            speed: rand(0.12, 0.25),
            tone,
        };
    }

    function makeStreak(cx, cy, r, anywhere) {
        const dir = cfg.dirX;
        return {
            x: anywhere ? rand(0, W) : dir > 0 ? -rand(20, 200) : W + rand(20, 200),
            y: rand(cy - r * 1.05, cy + r * 1.05),
            len: rand(60, 130),
            speed: rand(4, 7) * (0.7 + cfg.windFactor),
            amp: rand(4, 10),
            phase: rand(0, 100),
        };
    }

    function loop(now) {
        const dt = Math.min(3, (now - last) / 16.67 || 1) * (reduceMotion ? 0.3 : 1);
        last = now;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);

        if (cfg && cfg.a) {
            const g = geo();
            const a = cfg.a;
            if (a.starsOn) drawStars(now);
            if (a.sun) drawSun(now, g);
            if (a.moon) drawMoon(g);
            drawClouds(dt, g);
            if (a.storm) drawLightning(now, g);
            drawRain(dt, g);
            drawSnow(dt, now, g);
            if (a.fogOn) drawFog(dt, g);
            drawWind(dt, g);
        }
        requestAnimationFrame(loop);
    }

    function drawStars(now) {
        for (const s of stars) {
            const alpha = 0.4 + 0.6 * Math.abs(Math.sin(now / 900 + s.phase));
            ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawSun(now, { cx, cy, r }) {
        const x = cx + r * 0.98;
        const y = cy - r * 0.98;
        const R = r * 0.19;

        const glow = ctx.createRadialGradient(x, y, R * 0.5, x, y, R * 1.9);
        glow.addColorStop(0, 'rgba(255, 214, 90, 0.5)');
        glow.addColorStop(1, 'rgba(255, 214, 90, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, R * 1.9, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(reduceMotion ? 0 : now / 6000);
        ctx.strokeStyle = 'rgba(255, 210, 80, 0.85)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * R * 1.3, Math.sin(ang) * R * 1.3);
            ctx.lineTo(Math.cos(ang) * R * 1.65, Math.sin(ang) * R * 1.65);
            ctx.stroke();
        }
        ctx.restore();

        const core = ctx.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R);
        core.addColorStop(0, '#fff3b0');
        core.addColorStop(1, '#ffb703');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(x, y, R, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawMoon({ cx, cy, r }) {
        const x = cx + r * 0.98;
        const y = cy - r * 0.98;
        const R = r * 0.16;

        const glow = ctx.createRadialGradient(x, y, R, x, y, R * 2.1);
        glow.addColorStop(0, 'rgba(220, 230, 255, 0.35)');
        glow.addColorStop(1, 'rgba(220, 230, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, R * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, R, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#eef2ff';
        ctx.fillRect(x - R, y - R, R * 2, R * 2);
        ctx.fillStyle = 'rgba(15, 23, 60, 0.85)';
        ctx.beginPath();
        ctx.arc(x + R * 0.55, y - R * 0.25, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawClouds(dt, { cx, r }) {
        const colors = {
            light: ['rgba(255, 255, 255, 0.95)', 'rgba(220, 228, 240, 0.95)'],
            gray: ['rgba(200, 208, 222, 0.95)', 'rgba(150, 162, 182, 0.95)'],
            dark: ['rgba(110, 118, 140, 0.97)', 'rgba(62, 68, 90, 0.97)'],
        };
        const limit = r * 1.25;
        const fade = r * 0.4;
        const speedBoost = 1 + cfg.windFactor * 4;

        for (const c of clouds) {
            c.x += c.speed * speedBoost * cfg.dirX * dt;
            if (c.x > cx + limit) c.x = cx - limit;
            if (c.x < cx - limit) c.x = cx + limit;

            // nuvem aparece e some suavemente nas bordas, sem ser "cortada"
            ctx.globalAlpha = Math.max(0, Math.min(1, (limit - Math.abs(c.x - cx)) / fade));

            const [top, bottom] = colors[c.tone];
            const grad = ctx.createLinearGradient(0, c.y - c.width * 0.4, 0, c.y + c.width * 0.2);
            grad.addColorStop(0, top);
            grad.addColorStop(1, bottom);
            ctx.fillStyle = grad;
            ctx.beginPath();
            for (const p of c.puffs) {
                ctx.moveTo(c.x + p.dx + p.r, c.y + p.dy);
                ctx.arc(c.x + p.dx, c.y + p.dy, p.r, 0, Math.PI * 2);
            }
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }

    function drawRain(dt, { cx, cy, r }) {
        if (!drops.length) return;
        const slant = cfg.dirX * (1 + cfg.windFactor * 4);
        const top = cy - r * 0.95;
        ctx.strokeStyle = 'rgba(175, 210, 255, 0.7)';
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (const d of drops) {
            d.y += d.speed * dt;
            d.x += slant * dt * 0.6;
            if (d.y > H) {
                d.y = top + rand(0, 20);
                d.x = rand(cx - r * 1.15, cx + r * 1.15);
            }
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - slant * 1.5, d.y - d.len);
        }
        ctx.stroke();
    }

    function drawSnow(dt, now, { cx, cy, r }) {
        if (!flakes.length) return;
        const drift = cfg.dirX * cfg.windFactor * 1.5;
        const top = cy - r * 0.95;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        for (const f of flakes) {
            f.y += f.speed * dt;
            f.x += (Math.sin(now / 900 + f.phase) * 0.4 + drift) * dt;
            if (f.y > H) {
                f.y = top + rand(0, 20);
                f.x = rand(cx - r * 1.15, cx + r * 1.15);
            }
            ctx.moveTo(f.x + f.size, f.y);
            ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        }
        ctx.fill();
    }

    function drawFog(dt, { r }) {
        for (const band of fog) {
            band.x += band.speed * dt;
            if (band.x > W) band.x = -W;
            const grad = ctx.createLinearGradient(band.x, 0, band.x + W, 0);
            grad.addColorStop(0, 'rgba(230, 235, 245, 0)');
            grad.addColorStop(0.5, 'rgba(230, 235, 245, 0.28)');
            grad.addColorStop(1, 'rgba(230, 235, 245, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(band.x + W / 2, band.y, W * 0.6, r * 0.12, 0, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawWind(dt, g) {
        if (!streaks.length) return;
        const dir = cfg.dirX;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        streaks.forEach((s, i) => {
            s.x += s.speed * dir * dt;
            s.phase += dt * 2;
            const gone = dir > 0 ? s.x - s.len > W : s.x + s.len < 0;
            if (gone) streaks[i] = makeStreak(g.cx, g.cy, g.r, false);

            const tailX = s.x - dir * s.len;
            const grad = ctx.createLinearGradient(tailX, 0, s.x, 0);
            grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            grad.addColorStop(1, 'rgba(255, 255, 255, 0.75)');
            ctx.strokeStyle = grad;
            ctx.beginPath();
            for (let t = 0; t <= s.len; t += 6) {
                const px = tailX + dir * t;
                const py = s.y + Math.sin((t + s.phase) * 0.05) * s.amp;
                if (t === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            // pequena curva na ponta, como nos ícones de vento
            const endY = s.y + Math.sin((s.len + s.phase) * 0.05) * s.amp;
            ctx.quadraticCurveTo(s.x + dir * 12, endY - 2, s.x + dir * 6, endY - 10);
            ctx.stroke();
        });
    }

    function drawLightning(now, { cx, cy, r }) {
        if (now > nextFlash && !reduceMotion) {
            flash = 1;
            nextFlash = now + rand(2200, 5500);
            const pts = [];
            let x = cx + rand(-r * 0.6, r * 0.6);
            let y = cy - r * 0.88;
            pts.push([x, y]);
            while (y < cy - r * 0.05) {
                x += rand(-r * 0.09, r * 0.09);
                y += rand(r * 0.08, r * 0.15);
                pts.push([x, y]);
            }
            bolt = pts;
        }
        if (flash <= 0.02) return;

        ctx.fillStyle = `rgba(255, 255, 255, ${flash * 0.22})`;
        ctx.fillRect(0, 0, W, H);

        if (bolt && flash > 0.45) {
            ctx.strokeStyle = `rgba(255, 250, 200, ${flash})`;
            ctx.lineWidth = 2.5;
            ctx.shadowColor = '#fff7a8';
            ctx.shadowBlur = 14;
            ctx.beginPath();
            bolt.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
        flash *= 0.9;
    }

    return { init, set, classify };
})();
