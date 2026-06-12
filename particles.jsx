// particles.jsx — ambient floating dust particles
const { useEffect, useRef } = React;

function Particles({ enabled = true, density = 60 }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!enabled) return;
    const cv = ref.current;
    const ctx = cv.getContext('2d');
    let raf, w = 0, h = 0;
    const DPR = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * DPR; cv.height = h * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const N = density;
    const dust = Array.from({ length: N }).map(() => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.2 + 0.2,
      vx: (Math.random() - 0.5) * 0.12,
      vy: -0.05 - Math.random() * 0.18,
      a: Math.random() * 0.5 + 0.2,
      twk: Math.random() * Math.PI * 2,
    }));

    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of dust) {
        p.twk += 0.02;
        p.x += p.vx + Math.sin(p.twk) * 0.06;
        p.y += p.vy;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        const grd = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        grd.addColorStop(0, `rgba(232, 211, 168, ${p.a})`);
        grd.addColorStop(1, 'rgba(232, 211, 168, 0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [enabled, density]);

  if (!enabled) return null;
  return <canvas ref={ref} className="particles" />;
}

window.Particles = Particles;
