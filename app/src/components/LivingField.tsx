import { useEffect, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { subjects } from "../data";

// Frame work stays on the canvas; React only updates when the subject or controls change.
export function LivingField({
  subject,
  paused,
}: {
  subject: number;
  paused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(subject);
  const simulation = useRef({ time: 0, morph: subject });
  const pointer = useRef({ x: 0, y: 0, inside: false });
  const ripple = useRef(-20);
  const reduced = useReducedMotion();
  useEffect(() => {
    target.current = subject;
    ripple.current = 0;
  }, [subject]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let frame = 0,
      last = 0,
      time = simulation.current.time,
      morph = simulation.current.morph,
      inView = true,
      painted = false;
    const w = 680,
      h = 510;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    el.width = w * dpr;
    el.height = h * dpr;
    ctx.scale(dpr, dpr);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    observer.observe(el);
    const rgb = subjects.map((s) =>
      s.color.match(/[a-f\d]{2}/gi)!.map((v) => parseInt(v, 16)),
    );
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      if (now - last < 32 || !inView || document.hidden) return;
      if (
        (paused || reduced) &&
        painted &&
        Math.abs(target.current - morph) < 0.001
      )
        return;
      const delta = Math.min((now - last) / 1000 || 0.032, 0.06);
      last = now;
      if (!paused && !reduced) {
        time += delta;
        ripple.current += delta;
      }
      morph += (target.current - morph) * 0.065;
      simulation.current = { time, morph };
      painted = true;
      ctx.clearRect(0, 0, w, h);
      const a = Math.floor(morph),
        b = Math.ceil(morph),
        mix = morph - a;
      const color = rgb[a].map((v, i) => Math.round(v + (rgb[b][i] - v) * mix));
      const tint = color.join(",");
      const px = pointer.current.x * (reduced ? 0 : 15),
        py = pointer.current.y * (reduced ? 0 : 12);
      const cx = 340 + px,
        cy = 255 + py;
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 260);
      glow.addColorStop(0, `rgba(${tint},.12)`);
      glow.addColorStop(0.55, `rgba(${tint},.035)`);
      glow.addColorStop(1, `rgba(${tint},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      // Strands continually deform around a central, quiet reading aperture.
      const point = (t: number, strand: number) => {
        const wave =
          Math.sin(t * 3 + time * 0.26 + morph * 0.7) *
          (22 + Math.sin(time * 0.3) * 7);
        const ring = 112 + strand * 2.8 + wave;
        const twist = 0.15 * Math.sin(time * 0.18 + morph * 0.6);
        const x = Math.cos(t + twist) * ring * 1.23;
        const y = Math.sin(t) * ring * 0.91;
        const depth = Math.sin(t * 2 + strand * 0.085 + time * 0.36) * 20;
        return [cx + x + Math.sin(t * 2 + time * 0.22) * 15, cy + y + depth];
      };
      for (let j = 0; j < 38; j++) {
        ctx.beginPath();
        for (let i = 0; i <= 128; i++) {
          const t = (i / 128) * Math.PI * 2;
          const [x, y] = point(t, j);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${tint},${0.12 + (j / 38) * 0.24})`;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
      // A travelling light runs through the weave, making motion visible from first load.
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 35; i++) {
          const t = time * 0.2 + k * 2.1 + i * 0.007;
          const [x, y] = point(t, 18 + k * 7);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${tint},.85)`;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = `rgb(${tint})`;
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      for (let i = 0; i < 200; i++) {
        const t = (i / 200) * Math.PI * 2 + time * 0.025;
        const [x, y] = point(t, 42);
        const pulse = 0.55 + 0.45 * Math.sin(time * 1.4 + i * 0.12);
        ctx.beginPath();
        ctx.arc(x, y, i % 10 === 0 ? 2.5 : 1.15, 0, Math.PI * 2);
        ctx.fillStyle =
          i < 190 ? `rgba(${tint},${0.4 + pulse * 0.6})` : "#41474a";
        ctx.fill();
      }
      for (let i = 0; i < 36; i++) {
        const angle = i * 2.399 + time * 0.018;
        const radius = 230 + (i % 7) * 9;
        const x = cx + Math.cos(angle) * radius * 1.1,
          y = cy + Math.sin(angle) * radius * 0.85;
        ctx.beginPath();
        ctx.arc(x, y, 0.7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${tint},${0.15 + (0.5 + 0.5 * Math.sin(time + i)) * 0.35})`;
        ctx.fill();
      }
      if (ripple.current < 2 && !reduced) {
        ctx.beginPath();
        ctx.ellipse(
          cx,
          cy,
          70 + ripple.current * 120,
          50 + ripple.current * 95,
          0,
          0,
          Math.PI * 2,
        );
        ctx.strokeStyle = `rgba(${tint},${(1 - ripple.current / 2) * 0.4})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [paused, reduced]);

  return (
    <div
      className="living-field"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = {
          x: ((e.clientX - r.left) / r.width) * 2 - 1,
          y: ((e.clientY - r.top) / r.height) * 2 - 1,
          inside: true,
        };
      }}
      onPointerLeave={() => {
        pointer.current = { x: 0, y: 0, inside: false };
      }}
    >
      <div className="field-topline">
        <span className={`motion-signal ${paused || reduced ? "still" : ""}`} />
        {paused || reduced
          ? "THE FIELD AT REST"
          : "A LIVING FIELD OF POSSIBILITY"}
      </div>
      <button
        className="field-touch"
        aria-label="Send a ripple through the target field"
        onClick={() => {
          ripple.current = 0;
        }}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <span className="field-center">
          <span className="field-score">
            190<span>/200</span>
          </span>
          <span className="field-center-label">THE INTENTION</span>
          <span className="field-center-rule" />
          <AnimatePresence mode="wait">
            <motion.span
              key={subject}
              className="field-subject"
              initial={{ opacity: 0, y: 9 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -9 }}
              transition={{ duration: 0.3 }}
            >
              {subjects[subject].kn}
            </motion.span>
          </AnimatePresence>
        </span>
      </button>
      <div className="field-caption">
        <span>
          {paused || reduced
            ? "200 points. One intention."
            : "Move your cursor. Make a ripple."}
        </span>
        <span>Goal illustration · not a prediction</span>
      </div>
    </div>
  );
}
