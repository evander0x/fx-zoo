/*!
 * ClickRipple — pointer-driven ripple feedback
 * fx-zoo / cursor / 003
 * MIT · no dependencies · Canvas 2D
 */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  const DEFAULT_PALETTE = ['#7df9ff', '#ff7bd5', '#ffd6a3', '#ffffff'];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function toRgb(color) {
    if (Array.isArray(color)) return color.slice(0, 3);
    const value = String(color).replace('#', '').trim();
    if (value.length === 3) {
      return [
        parseInt(value[0] + value[0], 16),
        parseInt(value[1] + value[1], 16),
        parseInt(value[2] + value[2], 16),
      ];
    }
    if (value.length === 6) {
      return [
        parseInt(value.slice(0, 2), 16),
        parseInt(value.slice(2, 4), 16),
        parseInt(value.slice(4, 6), 16),
      ];
    }
    return [125, 249, 255];
  }

  class ClickRipple {
    constructor(canvas, options = {}) {
      if (!(canvas instanceof HTMLCanvasElement)) {
        throw new Error('ClickRipple needs a <canvas> element.');
      }

      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.options = Object.assign({
        surface: window,
        palette: DEFAULT_PALETTE,
        maxRadius: null,
        particleCount: 20,
        ignore: '[data-no-ripple]',
        respectReducedMotion: true,
        onBurst: null,
      }, options);

      this.colors = this.options.palette.map(toRgb);
      if (!this.colors.length) this.colors = DEFAULT_PALETTE.map(toRgb);

      this.rings = [];
      this.sparks = [];
      this.flashes = [];
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.running = false;
      this.raf = 0;
      this.lastFrame = 0;

      this.motionQuery = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
      this.reducedMotion = Boolean(
        this.options.respectReducedMotion && this.motionQuery && this.motionQuery.matches,
      );

      this.handlePointerDown = this.handlePointerDown.bind(this);
      this.handleResize = this.handleResize.bind(this);
      this.loop = this.loop.bind(this);
      this.onMotionChange = (event) => {
        this.reducedMotion = Boolean(this.options.respectReducedMotion && event.matches);
      };

      this.resize();
      window.addEventListener('resize', this.handleResize);

      if ('ResizeObserver' in window) {
        this.resizeObserver = new ResizeObserver(this.handleResize);
        this.resizeObserver.observe(this.canvas);
      }

      if (this.motionQuery) {
        if (this.motionQuery.addEventListener) this.motionQuery.addEventListener('change', this.onMotionChange);
        else if (this.motionQuery.addListener) this.motionQuery.addListener(this.onMotionChange);
      }

      const surface = this.options.surface || window;
      surface.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
      this.surface = surface;
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      this.width = Math.max(1, rect.width);
      this.height = Math.max(1, rect.height);
      this.dpr = Math.min(2, window.devicePixelRatio || 1);

      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.clear(false);
    }

    handleResize() {
      this.resize();
    }

    handlePointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (this.options.ignore && event.target && event.target.closest) {
        if (event.target.closest(this.options.ignore)) return;
      }

      const rect = this.canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      this.burst(x, y);
    }

    /**
     * Trigger a ripple at canvas-local CSS coordinates.
     * @param {number} x
     * @param {number} y
     * @param {{strength?: number}} [options]
     */
    burst(x, y, options = {}) {
      if (!this.width || !this.height) this.resize();

      const now = performance.now() / 1000;
      const strength = clamp(options.strength == null ? 1 : options.strength, 0.2, 2);
      const shortest = Math.min(this.width, this.height);
      const radius = this.options.maxRadius || shortest * (this.reducedMotion ? 0.3 : 0.58);
      const count = this.reducedMotion ? 5 : Math.round(this.options.particleCount * strength);
      const color = (index) => this.colors[index % this.colors.length];

      // Three staggered rings: a warm lead, then a pink and a cyan echo.
      this.rings.push({
        x, y, born: now, delay: 0,
        start: 3, end: radius * (0.94 + Math.random() * 0.14),
        life: 2.35, alpha: 0.9, color: color(2), wavy: true,
        width: 1.25, seed: Math.random() * 100,
      });
      this.rings.push({
        x, y, born: now, delay: 0.055,
        start: 3, end: radius * 0.78,
        life: 2.05, alpha: 0.52, color: color(1), wavy: false,
        width: 1, seed: Math.random() * 100,
      });
      this.rings.push({
        x, y, born: now, delay: 0.115,
        start: 2, end: radius * 0.54,
        life: 1.8, alpha: 0.34, color: color(0), wavy: false,
        width: 0.8, seed: Math.random() * 100,
      });

      this.flashes.push({
        x, y, born: now, life: 0.42,
        color: color(3), strength,
      });

      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * TAU;
        const speed = (36 + Math.random() * 190) * strength;
        this.sparks.push({
          x, y, px: x, py: y,
          angle,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          born: now,
          life: 0.55 + Math.random() * 0.95,
          size: 0.6 + Math.random() * 1.35,
          color: color(Math.floor(Math.random() * this.colors.length)),
        });
      }

      if (!this.running) this.start();
      if (typeof this.options.onBurst === 'function') {
        this.options.onBurst({ x, y, strength });
      }
    }

    start() {
      if (this.running) return;
      this.running = true;
      this.lastFrame = performance.now() / 1000;
      this.raf = requestAnimationFrame(this.loop);
    }

    loop(timestamp) {
      if (!this.running) return;

      const now = timestamp / 1000;
      const dt = Math.min(0.05, Math.max(0.001, now - this.lastFrame));
      this.lastFrame = now;

      this.update(dt, now);
      this.draw(now);

      const active = this.rings.length || this.sparks.length || this.flashes.length;
      if (active) {
        this.raf = requestAnimationFrame(this.loop);
      } else {
        this.running = false;
        this.ctx.clearRect(0, 0, this.width, this.height);
      }
    }

    update(dt, now) {
      for (let i = this.rings.length - 1; i >= 0; i -= 1) {
        if (now - this.rings[i].born - this.rings[i].delay > this.rings[i].life) {
          this.rings.splice(i, 1);
        }
      }

      for (let i = this.flashes.length - 1; i >= 0; i -= 1) {
        if (now - this.flashes[i].born > this.flashes[i].life) this.flashes.splice(i, 1);
      }

      for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
        const spark = this.sparks[i];
        if (now - spark.born > spark.life) {
          this.sparks.splice(i, 1);
          continue;
        }

        spark.px = spark.x;
        spark.py = spark.y;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        const drag = Math.exp(-2.3 * dt);
        spark.vx *= drag;
        spark.vy *= drag;
      }
    }

    draw(now) {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (const flash of this.flashes) this.drawFlash(flash, now);
      for (const ring of this.rings) this.drawRing(ring, now);
      for (const spark of this.sparks) this.drawSpark(spark, now);

      ctx.restore();
    }

    drawFlash(flash, now) {
      const age = now - flash.born;
      if (age < 0 || age > flash.life) return;

      const progress = age / flash.life;
      const alpha = Math.pow(1 - progress, 2) * 0.7;
      const [red, green, blue] = flash.color;
      const radius = 10 + 84 * (1 - Math.pow(1 - progress, 3));

      const gradient = this.ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, radius);
      gradient.addColorStop(0, `rgba(255,255,255,${(alpha * 0.9).toFixed(3)})`);
      gradient.addColorStop(0.18, `rgba(${red},${green},${blue},${(alpha * 0.55).toFixed(3)})`);
      gradient.addColorStop(1, `rgba(${red},${green},${blue},0)`);
      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.ctx.arc(flash.x, flash.y, radius, 0, TAU);
      this.ctx.fill();

      this.ctx.beginPath();
      this.ctx.arc(flash.x, flash.y, 2.2 * (1 - progress) + 0.5, 0, TAU);
      this.ctx.fillStyle = `rgba(255,255,255,${(alpha * 1.4).toFixed(3)})`;
      this.ctx.fill();
    }

    drawRing(ring, now) {
      const age = now - ring.born - ring.delay;
      if (age < 0) return;

      const progress = clamp(age / ring.life, 0, 1);
      if (progress >= 1) return;

      const eased = 1 - Math.pow(1 - progress, 3);
      const radius = ring.start + (ring.end - ring.start) * eased;
      const fade = Math.pow(1 - progress, 1.65) * ring.alpha;
      if (fade < 0.004 || radius <= 0) return;

      const [red, green, blue] = ring.color;
      const ctx = this.ctx;

      ctx.beginPath();
      if (ring.wavy) {
        const points = 148;
        const wobbleAmount = Math.pow(1 - progress, 2) * 3.2;
        for (let i = 0; i <= points; i += 1) {
          const angle = (i / points) * TAU;
          const wobble =
            Math.sin(angle * 6 + ring.seed + age * 1.8) * wobbleAmount +
            Math.sin(angle * 11 - ring.seed * 0.35 + age * 2.2) * wobbleAmount * 0.22;
          const x = ring.x + Math.cos(angle) * (radius + wobble);
          const y = ring.y + Math.sin(angle) * (radius + wobble);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
      } else {
        ctx.arc(ring.x, ring.y, radius, 0, TAU);
      }

      ctx.strokeStyle = `rgba(${red},${green},${blue},${(fade * 0.11).toFixed(3)})`;
      ctx.lineWidth = 9 * (1 - progress) + 2;
      ctx.stroke();

      ctx.strokeStyle = `rgba(${red},${green},${blue},${(fade * 0.82).toFixed(3)})`;
      ctx.lineWidth = ring.width + (1 - progress) * 1.2;
      ctx.stroke();

      const head = ring.seed + now * 0.3 + progress * 1.3;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, head, head + 0.34 + (1 - progress) * 0.5);
      ctx.strokeStyle = `rgba(255,255,255,${(fade * 0.55).toFixed(3)})`;
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    drawSpark(spark, now) {
      const age = now - spark.born;
      if (age < 0 || age > spark.life) return;

      const progress = age / spark.life;
      const alpha = Math.pow(1 - progress, 1.7);
      const [red, green, blue] = spark.color;
      const ctx = this.ctx;

      ctx.beginPath();
      ctx.moveTo(spark.px, spark.py);
      ctx.lineTo(spark.x, spark.y);
      ctx.strokeStyle = `rgba(${red},${green},${blue},${(alpha * 0.85).toFixed(3)})`;
      ctx.lineWidth = spark.size;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(spark.x, spark.y, spark.size * 0.75, 0, TAU);
      ctx.fillStyle = `rgba(255,255,255,${(alpha * 0.42).toFixed(3)})`;
      ctx.fill();
    }

    clear(stop = true) {
      this.rings.length = 0;
      this.sparks.length = 0;
      this.flashes.length = 0;
      this.ctx.clearRect(0, 0, this.width, this.height);

      if (stop && this.running) {
        this.running = false;
        cancelAnimationFrame(this.raf);
      }
    }

    destroy() {
      this.clear();
      window.removeEventListener('resize', this.handleResize);
      if (this.surface) this.surface.removeEventListener('pointerdown', this.handlePointerDown);
      if (this.resizeObserver) this.resizeObserver.disconnect();
      if (this.motionQuery) {
        if (this.motionQuery.removeEventListener) this.motionQuery.removeEventListener('change', this.onMotionChange);
        else if (this.motionQuery.removeListener) this.motionQuery.removeListener(this.onMotionChange);
      }
    }
  }

  global.ClickRipple = ClickRipple;
})(window);
