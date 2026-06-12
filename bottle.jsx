// Bottle.jsx — SVG perfume bottle with live liquid level, color blending, cap, engraving.
// Exposes <Bottle/> globally.

const { useEffect, useRef, useMemo, useState } = React;

// Mix oklch-ish colors weighted by percentage (returns CSS color string).
function blendColors(stack) {
  // stack: [{ color: '#rrggbb', pct: 0..100 }]
  const total = stack.reduce((s, x) => s + x.pct, 0);
  if (!total) return '#0e0a06';
  let r = 0, g = 0, b = 0;
  for (const item of stack) {
    const hex = item.color.replace('#', '');
    const ri = parseInt(hex.substr(0, 2), 16);
    const gi = parseInt(hex.substr(2, 2), 16);
    const bi = parseInt(hex.substr(4, 2), 16);
    const w = item.pct / total;
    r += ri * w; g += gi * w; b += bi * w;
  }
  return `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
}

function hexToRgba(hex, a) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substr(0, 2), 16);
  const g = parseInt(h.substr(2, 2), 16);
  const b = parseInt(h.substr(4, 2), 16);
  return `rgba(${r},${g},${b},${a})`;
}

// Wave path generator for liquid surface
function wavePath(width, y, amp, phase) {
  const seg = width / 4;
  const a = amp;
  return `M0 ${y}
    C ${seg * 0.5} ${y - a * Math.sin(phase)}, ${seg * 1.5} ${y + a * Math.sin(phase + 1)}, ${seg * 2} ${y + a * Math.sin(phase + 2) * .4}
    C ${seg * 2.5} ${y - a * Math.sin(phase + 3)}, ${seg * 3.5} ${y + a * Math.sin(phase + 4)}, ${width} ${y}
    L ${width} ${y + 600} L 0 ${y + 600} Z`;
}

function Bottle({ stack, accent, shape, engrave, capOpen, revealMode, fillPct = null, brandLine = 'MAISON ÆTHER' }) {
  // viewBox: 360 x 560
  const W = 360, H = 560;

  // Bottle interior bounds depending on shape
  const geom = useMemo(() => {
    if (shape === 'orb') {
      // Round orb on a pedestal
      return {
        type: 'orb',
        cx: 180, cy: 320, r: 130,
        neckTop: 130, neckBottom: 190, neckW: 60,
        capTop: 70, capBottom: 130, capW: 80,
        liquidTop: 195, liquidBottom: 445,
      };
    }
    if (shape === 'flacon') {
      // Wider apothecary flacon
      return {
        type: 'rect',
        bodyTop: 200, bodyBottom: 500, bodyL: 60, bodyR: 300, radius: 26,
        neckTop: 150, neckBottom: 200, neckW: 84,
        capTop: 70, capBottom: 150, capW: 110,
        liquidTop: 200, liquidBottom: 500,
      };
    }
    // monolith — tall slim rectangle
    return {
      type: 'rect',
      bodyTop: 180, bodyBottom: 510, bodyL: 100, bodyR: 260, radius: 18,
      neckTop: 130, neckBottom: 180, neckW: 56,
      capTop: 60, capBottom: 130, capW: 78,
      liquidTop: 180, liquidBottom: 510,
    };
  }, [shape]);

  const totalPct = Math.min(100, fillPct != null ? fillPct : stack.reduce((s, x) => s + x.pct, 0));
  const liquidColor = blendColors(stack);
  const liquidH = (geom.liquidBottom - geom.liquidTop) * (totalPct / 100);
  const liquidY = geom.liquidBottom - liquidH;

  // wave phase animation
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    let raf, t0 = performance.now();
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      setPhase(t * 1.6);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // bubbles
  const bubbles = useMemo(() => Array.from({ length: 8 }).map((_, i) => ({
    id: i,
    x: 0.15 + Math.random() * 0.7,
    delay: Math.random() * 6,
    dur: 4 + Math.random() * 4,
    r: 1 + Math.random() * 2.5,
  })), []);

  // Metal gradient based on accent
  const metalGrad = accent === 'platinum'
    ? ['#f4f4f0', '#a8a8a4', '#6e6e6a']
    : accent === 'copper'
      ? ['#f3c69a', '#b87446', '#5c3920']
      : ['#f0d9a8', '#c9a36a', '#7c5a30']; // champagne

  const liquidWidth = geom.type === 'orb' ? geom.r * 2 : (geom.bodyR - geom.bodyL);
  const liquidLeft  = geom.type === 'orb' ? geom.cx - geom.r : geom.bodyL;

  // Body path (clip for liquid)
  const bodyD = geom.type === 'orb'
    ? `M ${geom.cx - geom.r} ${geom.cy} A ${geom.r} ${geom.r} 0 1 0 ${geom.cx + geom.r} ${geom.cy} A ${geom.r} ${geom.r} 0 1 0 ${geom.cx - geom.r} ${geom.cy} Z`
    : `M ${geom.bodyL + geom.radius} ${geom.bodyTop}
        L ${geom.bodyR - geom.radius} ${geom.bodyTop}
        Q ${geom.bodyR} ${geom.bodyTop} ${geom.bodyR} ${geom.bodyTop + geom.radius}
        L ${geom.bodyR} ${geom.bodyBottom - geom.radius}
        Q ${geom.bodyR} ${geom.bodyBottom} ${geom.bodyR - geom.radius} ${geom.bodyBottom}
        L ${geom.bodyL + geom.radius} ${geom.bodyBottom}
        Q ${geom.bodyL} ${geom.bodyBottom} ${geom.bodyL} ${geom.bodyBottom - geom.radius}
        L ${geom.bodyL} ${geom.bodyTop + geom.radius}
        Q ${geom.bodyL} ${geom.bodyTop} ${geom.bodyL + geom.radius} ${geom.bodyTop} Z`;

  const liqLight = hexToRgba('#ffffff', 0.18);
  const liqDark  = liquidColor;
  // derive a slightly darker bottom shade
  const darkenedLiq = (() => {
    const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(liquidColor);
    if (!m) return liquidColor;
    const [r, g, b] = [+m[1], +m[2], +m[3]].map(v => Math.max(0, v * 0.55 | 0));
    return `rgb(${r},${g},${b})`;
  })();

  return (
    <svg className="bottle-glow" viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
      <defs>
        {/* Glass body gradient */}
        <linearGradient id="glassBody" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%"  stopColor="rgba(255,255,255,0.10)"/>
          <stop offset="18%" stopColor="rgba(255,255,255,0.02)"/>
          <stop offset="50%" stopColor="rgba(255,255,255,0.08)"/>
          <stop offset="82%" stopColor="rgba(255,255,255,0.02)"/>
          <stop offset="100%" stopColor="rgba(255,255,255,0.14)"/>
        </linearGradient>
        {/* Vertical glass shading */}
        <linearGradient id="glassShade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%"  stopColor="rgba(255,255,255,0.10)"/>
          <stop offset="60%" stopColor="rgba(255,255,255,0.00)"/>
          <stop offset="100%" stopColor="rgba(0,0,0,0.35)"/>
        </linearGradient>
        {/* Liquid gradient (vertical) */}
        <linearGradient id="liquidGrad" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%"  stopColor={liqDark} stopOpacity="0.95"/>
          <stop offset="65%" stopColor={liqDark} stopOpacity="1"/>
          <stop offset="100%" stopColor={darkenedLiq} stopOpacity="1"/>
        </linearGradient>
        {/* Liquid surface highlight */}
        <linearGradient id="liquidSurface" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35"/>
          <stop offset="60%" stopColor="#ffffff" stopOpacity="0.0"/>
        </linearGradient>
        {/* Metal cap gradient */}
        <linearGradient id="cap" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%"   stopColor={metalGrad[2]}/>
          <stop offset="35%"  stopColor={metalGrad[0]}/>
          <stop offset="55%"  stopColor={metalGrad[1]}/>
          <stop offset="100%" stopColor={metalGrad[2]}/>
        </linearGradient>
        <linearGradient id="capTop" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%"  stopColor={metalGrad[0]}/>
          <stop offset="100%" stopColor={metalGrad[1]}/>
        </linearGradient>
        {/* Label gradient */}
        <linearGradient id="label" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="rgba(243,235,223,0.06)"/>
          <stop offset="100%" stopColor="rgba(243,235,223,0.02)"/>
        </linearGradient>

        {/* Clip path for liquid inside body */}
        <clipPath id="bodyClip">
          <path d={bodyD}/>
        </clipPath>
      </defs>

      {/* Pedestal reflection */}
      <ellipse cx={W / 2} cy={H - 12} rx={Math.max(60, (liquidWidth) * 0.55)} ry="6" fill="rgba(201,163,106,0.18)" filter="blur(4px)"/>

      {/* Cap */}
      <g style={{ transform: capOpen ? `translateY(-30px) rotate(-2deg)` : 'none', transition: 'transform 1.2s cubic-bezier(.2,.6,.2,1)', transformOrigin: `${W/2}px 100px` }}>
        {/* cap body */}
        <rect x={W/2 - geom.capW/2} y={geom.capTop} width={geom.capW} height={geom.capBottom - geom.capTop} rx="6" fill="url(#cap)"/>
        {/* cap top highlight */}
        <rect x={W/2 - geom.capW/2 + 4} y={geom.capTop + 2} width={geom.capW - 8} height="6" rx="3" fill="url(#capTop)" opacity="0.9"/>
        {/* cap edge line */}
        <line x1={W/2 - geom.capW/2} y1={geom.capBottom - 6} x2={W/2 + geom.capW/2} y2={geom.capBottom - 6} stroke="rgba(0,0,0,0.4)"/>
        {/* monogram dot */}
        <circle cx={W/2} cy={geom.capTop + (geom.capBottom-geom.capTop)/2} r="3" fill="rgba(0,0,0,0.25)"/>
      </g>

      {/* Neck */}
      <rect x={W/2 - geom.neckW/2} y={geom.neckTop} width={geom.neckW} height={geom.neckBottom - geom.neckTop} fill="url(#glassBody)" stroke="rgba(255,255,255,0.12)" strokeWidth=".75"/>
      {/* Collar ring */}
      <rect x={W/2 - geom.neckW/2 - 4} y={geom.neckBottom - 10} width={geom.neckW + 8} height="10" fill="url(#cap)" rx="2"/>
      <rect x={W/2 - geom.neckW/2 - 4} y={geom.neckBottom - 10} width={geom.neckW + 8} height="2" fill="rgba(255,255,255,0.25)" rx="1"/>

      {/* Body glass */}
      <path d={bodyD} fill="url(#glassBody)" stroke="rgba(255,255,255,0.18)" strokeWidth="1"/>
      <path d={bodyD} fill="url(#glassShade)" opacity=".8"/>

      {/* Liquid (clipped to body) */}
      <g clipPath="url(#bodyClip)">
        {/* dark base of liquid */}
        <rect x="0" y={liquidY} width={W} height={H - liquidY} fill="url(#liquidGrad)"/>
        {/* wave surface */}
        <path d={wavePath(W, liquidY, totalPct > 0 ? 2.4 : 0, phase)} fill={liqDark} opacity="0.95"/>
        <path d={wavePath(W, liquidY - 1.5, totalPct > 0 ? 2.4 : 0, phase + 1.2)} fill="rgba(255,255,255,0.10)"/>
        {/* surface highlight */}
        <rect x="0" y={liquidY} width={W} height="14" fill="url(#liquidSurface)" opacity={totalPct > 0 ? 1 : 0}/>
        {/* bubbles */}
        {totalPct > 0 && bubbles.map(b => (
          <circle key={b.id}
            cx={liquidLeft + b.x * liquidWidth}
            cy={liquidY + 10}
            r={b.r}
            fill="rgba(255,255,255,0.55)">
            <animate attributeName="cy" from={liquidY + (liquidH * .9)} to={liquidY + 4} dur={`${b.dur}s`} begin={`${b.delay}s`} repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0;0.7;0" dur={`${b.dur}s`} begin={`${b.delay}s`} repeatCount="indefinite"/>
          </circle>
        ))}
      </g>

      {/* Inner edge of glass over liquid (slight highlight) */}
      <path d={bodyD} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth=".5"/>

      {/* Specular highlights on body */}
      {geom.type === 'rect' && (
        <>
          <rect x={geom.bodyL + 8} y={geom.bodyTop + 16} width="6" height={(geom.bodyBottom - geom.bodyTop) - 32} rx="3" fill="rgba(255,255,255,0.10)"/>
          <rect x={geom.bodyR - 18} y={geom.bodyTop + 40} width="4" height={(geom.bodyBottom - geom.bodyTop) - 120} rx="2" fill="rgba(255,255,255,0.06)"/>
        </>
      )}
      {geom.type === 'orb' && (
        <>
          <ellipse cx={geom.cx - geom.r * 0.55} cy={geom.cy - geom.r * 0.45} rx="14" ry="38" fill="rgba(255,255,255,0.18)" transform={`rotate(-20 ${geom.cx - geom.r*0.55} ${geom.cy - geom.r*0.45})`}/>
          <ellipse cx={geom.cx + geom.r * 0.6} cy={geom.cy + geom.r * 0.2} rx="6" ry="22" fill="rgba(255,255,255,0.08)" transform={`rotate(20 ${geom.cx + geom.r*0.6} ${geom.cy + geom.r*0.2})`}/>
        </>
      )}

      {/* Label area */}
      <g opacity={revealMode ? 1 : 0.9}>
        {geom.type === 'rect' && (
          <rect
            x={geom.bodyL + 22}
            y={geom.bodyTop + (geom.bodyBottom - geom.bodyTop) * 0.42}
            width={(geom.bodyR - geom.bodyL) - 44}
            height={(geom.bodyBottom - geom.bodyTop) * 0.22}
            fill="url(#label)"
            stroke="rgba(243,235,223,0.18)" strokeWidth=".5"
          />
        )}
        {geom.type === 'orb' && (
          <rect
            x={geom.cx - 75}
            y={geom.cy - 18}
            width="150"
            height="36"
            fill="url(#label)"
            stroke="rgba(243,235,223,0.18)" strokeWidth=".5"
          />
        )}

        {/* Engraved title */}
        <text
          x={W/2}
          y={geom.type === 'rect' ? geom.bodyTop + (geom.bodyBottom - geom.bodyTop) * 0.52 : geom.cy - 2}
          textAnchor="middle"
          className="engrave"
          fontSize="11"
          letterSpacing="3"
          style={{ fontFamily: 'Cormorant Garamond, serif', fontStyle: 'italic' }}
        >
          {brandLine}
        </text>
        <text
          x={W/2}
          y={geom.type === 'rect' ? geom.bodyTop + (geom.bodyBottom - geom.bodyTop) * 0.58 : geom.cy + 14}
          textAnchor="middle"
          className="engrave"
          fontSize="14"
          style={{ fontFamily: 'Cormorant Garamond, serif', fill: 'rgba(243,235,223,0.95)' }}
        >
          {engrave || '— Untitled —'}
        </text>
      </g>
    </svg>
  );
}

window.Bottle = Bottle;
window.blendColors = blendColors;
