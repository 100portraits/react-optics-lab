import React, { useRef, useEffect, useState } from "react";

// --- Geometry helpers ---
const TAU = Math.PI * 2;
const MAX_BOUNCES = 12;

function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}

function sub(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

function add(a, b) {
  return { x: a.x + b.x, y: a.y + b.y };
}

function mul(v, s) {
  return { x: v.x * s, y: v.y * s };
}

function length(v) {
  return Math.hypot(v.x, v.y);
}

function normalize(v) {
  const len = length(v);
  return len === 0 ? { x: 0, y: 0 } : { x: v.x / len, y: v.y / len };
}

function reflect(dir, normal) {
  const dDotN = dot(dir, normal);
  return sub(dir, mul(normal, 2 * dDotN));
}

function intersectRayWithSegment(origin, dir, a, b) {
  const r = dir; // ray direction
  const s = { x: b.x - a.x, y: b.y - a.y }; // segment vector

  const rxs = r.x * s.y - r.y * s.x;
  if (Math.abs(rxs) < 1e-6) return null; // parallel

  const qp = { x: a.x - origin.x, y: a.y - origin.y };
  const t = (qp.x * s.y - qp.y * s.x) / rxs; // along ray
  const u = (qp.x * r.y - qp.y * r.x) / rxs; // along segment

  if (t > 1e-4 && u >= 0 && u <= 1) {
    return {
      point: { x: origin.x + t * r.x, y: origin.y + t * r.y },
      dist: t,
    };
  }
  return null;
}

function computeRayPath(beam, mirrors) {
  const segments = [];
  const hits = [];

  let pos = { ...beam.origin };
  const angleRad = (beam.angleDeg * Math.PI) / 180;
  let dir = { x: Math.cos(angleRad), y: Math.sin(angleRad) };

  for (let bounce = 0; bounce < MAX_BOUNCES; bounce++) {
    let closestDist = Infinity;
    let closestPoint = null;
    let closestMirror = null;

    for (const mirror of mirrors) {
      const hit = intersectRayWithSegment(pos, dir, mirror.a, mirror.b);
      if (hit && hit.dist < closestDist) {
        closestDist = hit.dist;
        closestPoint = hit.point;
        closestMirror = mirror;
      }
    }

    if (!closestPoint) {
      const farPoint = {
        x: pos.x + dir.x * 2000,
        y: pos.y + dir.y * 2000,
      };
      segments.push({ a: pos, b: farPoint });
      break;
    }

    segments.push({ a: pos, b: closestPoint });
    hits.push({ point: closestPoint, mirror: closestMirror });

    // Reflect at mirror
    const edge = sub(closestMirror.b, closestMirror.a);
    const edgeN = normalize(edge);
    const n1 = { x: -edgeN.y, y: edgeN.x };
    const n2 = { x: edgeN.y, y: -edgeN.x };
    const incomingOpp = { x: -dir.x, y: -dir.y };
    const normal = dot(n1, incomingOpp) > dot(n2, incomingOpp) ? n1 : n2;

    dir = reflect(dir, normal);
    pos = add(closestPoint, mul(dir, 0.001));
  }

  return { segments, hits };
}

// --- Styles (inline, minimal, monochrome) ---
const styles = {
  app: {
    minHeight: "100vh",
    margin: 0,
    padding: 24,
    display: "flex",
    alignItems: "stretch",
    justifyContent: "center",
    background: "radial-gradient(circle at top, #111 0, #000 55%, #000 100%)",
    color: "#f5f5f5",
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
    letterSpacing: "0.04em",
    boxSizing: "border-box",
  },
  shell: {
    width: "100%",
    maxWidth: 1200,
    display: "grid",
    gridTemplateColumns: "minmax(260px, 320px) minmax(0, 1fr)",
    gap: 24,
    background: "linear-gradient(135deg, #050505 0, #010101 50%, #050505 100%)",
    border: "1px solid #202020",
    boxShadow: "0 24px 80px rgba(0,0,0,0.85)",
    padding: "24px 24px 20px 24px",
    boxSizing: "border-box",
  },
  panel: {
    background: "radial-gradient(circle at top left, #111 0, #050505 40%, #020202 100%)",
    border: "1px solid #1a1a1a",
    padding: "20px 18px 16px 18px",
    display: "flex",
    flexDirection: "column",
    gap: 20,
    boxSizing: "border-box",
  },
  panelHeader: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginBottom: 6,
  },
  eyebrow: {
    fontSize: 10,
    textTransform: "uppercase",
    color: "#777",
    letterSpacing: "0.2em",
  },
  title: {
    fontSize: 30,
    lineHeight: 1.05,
    fontWeight: 800,
    textTransform: "uppercase",
  },
  subtitle: {
    fontSize: 11,
    textTransform: "uppercase",
    color: "#777",
    maxWidth: 260,
  },
  divider: {
    height: 1,
    background:
      "linear-gradient(90deg, rgba(0,0,0,0), #222 20%, #222 80%, rgba(0,0,0,0))",
    margin: "4px 0 10px 0",
  },
  toolbar: {
    display: "grid",
    gap: 10,
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    fontSize: 11,
    textTransform: "uppercase",
  },
  toolbarSectionLabel: {
    fontSize: 10,
    color: "#777",
    letterSpacing: "0.18em",
    marginBottom: 4,
  },
  chipRow: {
    display: "flex",
    gap: 6,
    flexWrap: "wrap",
  },
  chip: {
    flex: "1 1 auto",
    minWidth: 0,
    border: "1px solid #2a2a2a",
    background: "linear-gradient(145deg, #070707 0, #020202 100%)",
    color: "#f5f5f5",
    padding: "8px 10px",
    textAlign: "center",
    cursor: "pointer",
    userSelect: "none",
    position: "relative",
    overflow: "hidden",
    borderRadius: 0,
    textTransform: "uppercase",
  },
  chipActive: {
    background: "linear-gradient(135deg, #ffffff 0, #bbbbbb 100%)",
    color: "#000",
    borderColor: "#ffffff",
  },
  chipLabelMain: {
    display: "block",
    fontWeight: 700,
    letterSpacing: "0.16em",
    fontSize: 10,
  },
  chipLabelSub: {
    display: "block",
    fontSize: 9,
    textTransform: "none",
    letterSpacing: 0,
    opacity: 0.75,
    marginTop: 3,
  },
  beamControls: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "8px 10px",
    fontSize: 10,
    textTransform: "uppercase",
    alignItems: "center",
  },
  labelSmall: {
    color: "#777",
    letterSpacing: "0.18em",
    fontSize: 10,
  },
  valuePill: {
    fontSize: 11,
    textAlign: "right",
    color: "#ccc",
    fontWeight: 600,
  },
  range: {
    width: "100%",
  },
  legendGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0,1fr))",
    gap: "6px 12px",
    fontSize: 10,
    textTransform: "uppercase",
    color: "#777",
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    whiteSpace: "nowrap",
  },
  legendBeamSwatch: {
    width: 18,
    height: 2,
    background: "linear-gradient(90deg, #ffffff, #aaaaaa)",
  },
  legendMirrorSwatch: {
    width: 12,
    height: 12,
    background:
      "conic-gradient(from 135deg, #fff 0, #999 40%, #444 100%)",
  },
  legendLabelMain: {
    letterSpacing: "0.18em",
  },
  legendLabelSub: {
    display: "block",
    fontSize: 9,
    textTransform: "none",
    letterSpacing: 0,
    marginTop: 1,
  },
  canvasPanel: {
    position: "relative",
    padding: "18px 18px 16px 18px",
    display: "flex",
    flexDirection: "column",
    gap: 12,
    boxSizing: "border-box",
  },
  canvasHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: 12,
  },
  canvasTitle: {
    fontSize: 24,
    textTransform: "uppercase",
    fontWeight: 800,
    letterSpacing: "0.18em",
  },
  canvasSubtitle: {
    fontSize: 10,
    textTransform: "uppercase",
    color: "#777",
  },
  canvasToolbar: {
    display: "flex",
    gap: 8,
    fontSize: 10,
    textTransform: "uppercase",
    alignItems: "center",
    flexWrap: "wrap",
  },
  buttonGhost: {
    borderRadius: 0,
    border: "1px solid #2a2a2a",
    background: "transparent",
    color: "#ccc",
    padding: "6px 10px",
    cursor: "pointer",
    letterSpacing: "0.16em",
    fontSize: 9,
    textTransform: "uppercase",
    display: "inline-flex",
    alignItems: "center",
    gap: 6,
  },
  buttonDot: {
    display: "inline-block",
    width: 6,
    height: 6,
    borderRadius: 999,
    background: "#fff",
  },
  canvasWrapper: {
    position: "relative",
    border: "1px solid #181818",
    background: "radial-gradient(circle at top, #050505 0, #000 60%, #000 100%)",
    overflow: "hidden",
    minHeight: 420,
  },
  canvas: {
    display: "block",
    width: "100%",
    height: "100%",
    background: "transparent",
    cursor: "crosshair",
  },
  canvasOverlay: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    backgroundImage:
      "linear-gradient(#111 1px, transparent 1px), linear-gradient(90deg, #111 1px, transparent 1px)",
    backgroundSize: "40px 40px",
    opacity: 0.35,
    mixBlendMode: "screen",
  },
  badge: {
    position: "absolute",
    top: 10,
    right: 14,
    fontSize: 9,
    textTransform: "uppercase",
    letterSpacing: "0.18em",
    color: "#777",
    background: "rgba(0,0,0,0.75)",
    border: "1px solid #262626",
    padding: "4px 8px",
  },
  hintStrip: {
    fontSize: 10,
    textTransform: "uppercase",
    color: "#777",
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
    borderTop: "1px solid #151515",
    paddingTop: 8,
    marginTop: 4,
  },
};

export default function OpticsLab() {
  const canvasRef = useRef(null);
  const [tool, setTool] = useState("beam");
  const [beam, setBeam] = useState({
    origin: { x: 160, y: 220 },
    angleDeg: 35,
    intensity: 1.0,
  });
  const [mirrors, setMirrors] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [tempMirror, setTempMirror] = useState(null);
  const [showHits, setShowHits] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // Resize canvas to fit wrapper
  useEffect(() => {
    function handleResize() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      setCanvasSize({ width: rect.width, height: rect.height });
    }

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { width: w, height: h } = canvasSize;
    if (!w || !h) return;

    ctx.clearRect(0, 0, w, h);

    // Vignette
    const grad = ctx.createRadialGradient(w / 2, h * -0.2, 0, w / 2, h / 2, Math.max(w, h));
    grad.addColorStop(0, "rgba(255,255,255,0.05)");
    grad.addColorStop(0.4, "rgba(255,255,255,0.01)");
    grad.addColorStop(1, "rgba(0,0,0,0.9)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Mirrors
    ctx.lineWidth = 3;
    ctx.lineCap = "square";
    for (const mirror of mirrors) {
      const g = ctx.createLinearGradient(mirror.a.x, mirror.a.y, mirror.b.x, mirror.b.y);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.5, "#999999");
      g.addColorStop(1, "#555555");
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(mirror.a.x, mirror.a.y);
      ctx.lineTo(mirror.b.x, mirror.b.y);
      ctx.stroke();
    }

    // Temp mirror while dragging
    if (tempMirror) {
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.beginPath();
      ctx.moveTo(tempMirror.a.x, tempMirror.a.y);
      ctx.lineTo(tempMirror.b.x, tempMirror.b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Beam path
    const { segments, hits } = computeRayPath(beam, mirrors);
    if (segments.length > 0) {
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.globalCompositeOperation = "screen";

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        const intensityFactor = beam.intensity * Math.pow(0.88, i);
        const g = ctx.createLinearGradient(seg.a.x, seg.a.y, seg.b.x, seg.b.y);
        const alphaCore = Math.max(0.35, 0.9 * intensityFactor);
        const alphaSoft = Math.max(0.2, 0.6 * intensityFactor);
        g.addColorStop(0, `rgba(255,255,255,${alphaCore})`);
        g.addColorStop(1, `rgba(170,170,170,${alphaSoft})`);
        ctx.strokeStyle = g;

        ctx.beginPath();
        ctx.moveTo(seg.a.x, seg.a.y);
        ctx.lineTo(seg.b.x, seg.b.y);
        ctx.stroke();
      }

      ctx.globalCompositeOperation = "source-over";

      // Hit markers
      if (showHits) {
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        for (const hit of hits) {
          ctx.beginPath();
          ctx.arc(hit.point.x, hit.point.y, 2.3, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Beam origin marker
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(beam.origin.x, beam.origin.y, 4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }, [beam, mirrors, tempMirror, showHits, canvasSize]);

  // Canvas interaction helpers
  const getCanvasPos = (evt) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: evt.clientX - rect.left,
      y: evt.clientY - rect.top,
    };
  };

  const handleMouseDown = (evt) => {
    const pos = getCanvasPos(evt);
    if (tool === "mirror") {
      setDragging(true);
      setTempMirror({ a: pos, b: pos });
    } else if (tool === "beam") {
      setBeam((prev) => ({ ...prev, origin: pos }));
    }
  };

  const handleMouseMove = (evt) => {
    if (!dragging || tool !== "mirror" || !tempMirror) return;
    const pos = getCanvasPos(evt);
    setTempMirror((prev) => (prev ? { ...prev, b: pos } : null));
  };

  const endDrag = () => {
    if (dragging && tool === "mirror" && tempMirror) {
      const dx = tempMirror.b.x - tempMirror.a.x;
      const dy = tempMirror.b.y - tempMirror.a.y;
      if (Math.hypot(dx, dy) > 6) {
        setMirrors((prev) => [...prev, { a: tempMirror.a, b: tempMirror.b }]);
      }
    }
    setDragging(false);
    setTempMirror(null);
  };

  const resetScene = () => {
    setMirrors([]);
    setTempMirror(null);
    setDragging(false);
    setBeam({
      origin: { x: canvasSize.width * 0.2 || 160, y: canvasSize.height * 0.5 || 220 },
      angleDeg: 35,
      intensity: 1.0,
    });
    setShowHits(false);
  };

  const chipStyle = (active) => ({
    ...styles.chip,
    ...(active ? styles.chipActive : {}),
  });

  return (
    <div style={styles.app}>
      <div style={styles.shell}>
        {/* Control panel */}
        <section style={styles.panel}>
          <header style={styles.panelHeader}>
            <div style={styles.eyebrow}>Light Lab</div>
            <h1 style={styles.title}>Planar Optics Studio</h1>
            <p style={styles.subtitle}>
              Sketch mirrors, steer a beam, and observe geometric reflection.
            </p>
          </header>

          <div style={styles.divider} />

          <div style={styles.toolbar} aria-label="Element palette">
            <div>
              <div style={styles.toolbarSectionLabel}>Elements</div>
              <div style={styles.chipRow}>
                <button
                  type="button"
                  style={chipStyle(tool === "mirror")}
                  onClick={() => setTool("mirror")}
                >
                  <span style={styles.chipLabelMain}>Mirror</span>
                  <span style={styles.chipLabelSub}>
                    Click & drag to place a segment
                  </span>
                </button>
              </div>
            </div>
            <div>
              <div style={styles.toolbarSectionLabel}>Beam</div>
              <div style={styles.chipRow}>
                <button
                  type="button"
                  style={chipStyle(tool === "beam")}
                  onClick={() => setTool("beam")}
                >
                  <span style={styles.chipLabelMain}>Beam</span>
                  <span style={styles.chipLabelSub}>Click to reposition source</span>
                </button>
              </div>
            </div>
          </div>

          <div style={styles.divider} />

          <div style={styles.beamControls} aria-label="Beam controls">
            <div style={styles.labelSmall}>Angle</div>
            <div style={styles.valuePill}>{beam.angleDeg.toFixed(0)}°</div>
            <input
              type="range"
              min={-89}
              max={89}
              step={1}
              value={beam.angleDeg}
              onChange={(e) =>
                setBeam((prev) => ({
                  ...prev,
                  angleDeg: Number(e.target.value),
                }))
              }
              style={styles.range}
            />
            <span />

            <div style={styles.labelSmall}>Intensity</div>
            <div style={styles.valuePill}>{beam.intensity.toFixed(2)}</div>
            <input
              type="range"
              min={0.2}
              max={1.0}
              step={0.05}
              value={beam.intensity}
              onChange={(e) =>
                setBeam((prev) => ({
                  ...prev,
                  intensity: Number(e.target.value),
                }))
              }
              style={styles.range}
            />
            <span />
          </div>

          <div style={styles.divider} />

          <div style={styles.legendGrid} aria-label="Legend">
            <div style={styles.legendItem}>
              <span style={styles.legendBeamSwatch} />
              <div>
                <span style={styles.legendLabelMain}>Beam</span>
                <span style={styles.legendLabelSub}>Ideal monochrome ray</span>
              </div>
            </div>
            <div style={styles.legendItem}>
              <span style={styles.legendMirrorSwatch} />
              <div>
                <span style={styles.legendLabelMain}>Mirror</span>
                <span style={styles.legendLabelSub}>Perfect reflector</span>
              </div>
            </div>
          </div>
        </section>

        {/* Canvas panel */}
        <section style={styles.canvasPanel}>
          <div style={styles.canvasHeaderRow}>
            <div>
              <div style={styles.canvasTitle}>Field</div>
              <div style={styles.canvasSubtitle}>
                2D geometric optics · click to sculpt the scene
              </div>
            </div>
            <div style={styles.canvasToolbar}>
              <button
                type="button"
                style={styles.buttonGhost}
                onClick={() => setShowHits((v) => !v)}
              >
                <span
                  style={{
                    ...styles.buttonDot,
                    opacity: showHits ? 1 : 0.2,
                  }}
                />
                Ray detail
              </button>
              <button
                type="button"
                style={styles.buttonGhost}
                onClick={resetScene}
              >
                Reset
              </button>
            </div>
          </div>

          <div
            style={styles.canvasWrapper}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
          >
            <canvas ref={canvasRef} style={styles.canvas} />
            <div style={styles.canvasOverlay} />
            <div style={styles.badge}>Click field · Place / move elements</div>
          </div>

          <div style={styles.hintStrip}>
            <span>
              <strong>Beam</strong> click to move source
            </span>
            <span>
              <strong>Mirror</strong> click & drag to draw
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
