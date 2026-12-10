/**
 * Globo terrestre em canvas usando d3-geo (projeção ortográfica).
 *
 * - Gira sozinho enquanto nenhuma cidade foi buscada
 * - Faz uma animação até a cidade e marca o ponto com um "tracinho" e o nome
 * - Mostra o lado da Terra que está de noite agora (terminador dia/noite)
 * - Pode ser girado arrastando com o mouse ou o dedo
 */
const Globe = (() => {
    const LAND_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json';
    const SPHERE = { type: 'Sphere' };

    let canvas, ctx, projection, path, graticule;
    let land = null;
    let size = 0;
    let dpr = 1;
    let rotation = [40, -12];
    let marker = null;        // { lon, lat, label, shownAt }
    let animation = null;     // { from, to, start, duration }
    let autoSpin = true;
    let drag = null;

    function init(element) {
        canvas = element;
        if (typeof d3 === 'undefined') {
            canvas.closest('.stage').classList.add('sem-globo');
            return false;
        }
        ctx = canvas.getContext('2d');
        projection = d3.geoOrthographic().clipAngle(90).precision(0.5);
        path = d3.geoPath(projection, ctx);
        graticule = d3.geoGraticule10();

        resize();
        new ResizeObserver(resize).observe(canvas.parentElement);
        bindDrag();
        loadLand();
        requestAnimationFrame(frame);
        return true;
    }

    async function loadLand() {
        try {
            const topology = await d3.json(LAND_URL);
            land = topojson.feature(topology, topology.objects.land);
        } catch (error) {
            console.warn('Não foi possível carregar os continentes:', error);
        }
    }

    /** Centro e raio do globo, compartilhados com os efeitos de clima */
    function geometry() {
        const box = canvas ? canvas.parentElement.getBoundingClientRect() : { width: 400 };
        const w = box.width;
        return { cx: w / 2, cy: w / 2 + w * 0.06, r: w * 0.34, size: w };
    }

    function resize() {
        const g = geometry();
        size = g.size;
        dpr = window.devicePixelRatio || 1;
        canvas.width = size * dpr;
        canvas.height = size * dpr;
        projection.scale(g.r).translate([g.cx, g.cy]);
    }

    /** Gira o globo até a cidade e mostra o marcador */
    function flyTo(lon, lat, label) {
        if (!projection) return;
        const from = rotation.slice();
        // menor caminho na longitude (evita dar a volta inteira no globo)
        const delta = ((((-lon - from[0]) % 360) + 540) % 360) - 180;
        animation = { from, to: [from[0] + delta, -lat], start: performance.now(), duration: 1800 };
        autoSpin = false;
        marker = { lon, lat, label, shownAt: null };
    }

    function frame(now) {
        if (animation) {
            const k = Math.min(1, (now - animation.start) / animation.duration);
            const e = d3.easeCubicInOut(k);
            rotation = [
                animation.from[0] + (animation.to[0] - animation.from[0]) * e,
                animation.from[1] + (animation.to[1] - animation.from[1]) * e,
            ];
            if (k === 1) {
                animation = null;
                if (marker) marker.shownAt = now;
            }
        } else if (autoSpin && !drag) {
            rotation[0] += 0.12;
        }
        draw(now);
        requestAnimationFrame(frame);
    }

    function draw(now) {
        const { cx, cy, r } = geometry();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, size, size);
        projection.rotate(rotation);

        // brilho da atmosfera
        const glow = ctx.createRadialGradient(cx, cy, r * 0.92, cx, cy, r * 1.28);
        glow.addColorStop(0, 'rgba(125, 190, 255, 0.45)');
        glow.addColorStop(1, 'rgba(125, 190, 255, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.28, 0, Math.PI * 2);
        ctx.fill();

        // oceano
        const ocean = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
        ocean.addColorStop(0, '#3b82c4');
        ocean.addColorStop(1, '#0c2552');
        ctx.beginPath();
        path(SPHERE);
        ctx.fillStyle = ocean;
        ctx.fill();

        // linhas de latitude/longitude
        ctx.beginPath();
        path(graticule);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 0.6;
        ctx.stroke();

        // continentes
        if (land) {
            ctx.beginPath();
            path(land);
            ctx.fillStyle = '#6cc79a';
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }

        // lado da Terra que está de noite agora
        const sun = subsolarPoint(new Date());
        const night = d3.geoCircle().center([sun[0] + 180, -sun[1]]).radius(90)();
        ctx.beginPath();
        path(night);
        ctx.fillStyle = 'rgba(3, 7, 30, 0.45)';
        ctx.fill();

        // sombreamento para dar volume
        const shade = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.15, cx, cy, r);
        shade.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
        shade.addColorStop(0.65, 'rgba(0, 0, 0, 0)');
        shade.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
        ctx.beginPath();
        path(SPHERE);
        ctx.fillStyle = shade;
        ctx.fill();

        if (marker) drawMarker(now, r);
    }

    function drawMarker(now, r) {
        const center = [-rotation[0], -rotation[1]];
        if (d3.geoDistance([marker.lon, marker.lat], center) > Math.PI / 2 - 0.08) return;

        const [x, y] = projection([marker.lon, marker.lat]);

        // onda pulsando
        const p = (now % 1600) / 1600;
        ctx.beginPath();
        ctx.arc(x, y, 5 + p * 16, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 90, 95, ${1 - p})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // ponto
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff5a5f';
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (!marker.shownAt) return;

        // tracinho + nome da cidade (aparece suavemente depois da animação)
        const alpha = Math.min(1, (now - marker.shownAt) / 400);
        ctx.font = '600 14px "Plus Jakarta Sans", system-ui, sans-serif';
        const textWidth = ctx.measureText(marker.label).width;
        let dir = 1;
        let ex = x + r * 0.32;
        if (ex + textWidth + 16 > size) {
            dir = -1;
            ex = x - r * 0.32;
        }
        const ey = y - r * 0.42;
        const endX = ex + dir * (textWidth + 12);

        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(ex, ey);
        ctx.lineTo(endX, ey);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
        ctx.shadowBlur = 6;
        ctx.textAlign = dir === 1 ? 'left' : 'right';
        ctx.fillText(marker.label, ex + dir * 6, ey - 8);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
    }

    /** Ponto da Terra onde o Sol está a pino agora (aproximação suficiente para o visual) */
    function subsolarPoint(date) {
        const start = Date.UTC(date.getUTCFullYear(), 0, 0);
        const dayOfYear = (date.getTime() - start) / 86400000;
        const declination = -23.44 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
        const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60;
        const longitude = (12 - utcHours) * 15;
        return [longitude, declination];
    }

    function bindDrag() {
        canvas.addEventListener('pointerdown', (event) => {
            drag = { x: event.clientX, y: event.clientY, start: rotation.slice() };
            animation = null;
            if (marker && !marker.shownAt) marker.shownAt = performance.now();
            canvas.setPointerCapture(event.pointerId);
        });
        canvas.addEventListener('pointermove', (event) => {
            if (!drag) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            rotation = [drag.start[0] + dx * 0.4, Math.max(-85, Math.min(85, drag.start[1] - dy * 0.4))];
        });
        const end = () => { drag = null; };
        canvas.addEventListener('pointerup', end);
        canvas.addEventListener('pointercancel', end);
    }

    return { init, flyTo, geometry };
})();
