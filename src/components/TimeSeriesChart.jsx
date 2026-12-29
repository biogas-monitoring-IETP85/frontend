import { useEffect, useMemo, useRef, useState } from "react";

function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Local zero-CDN Canvas time-series chart with explicit gap breaking and hover crosshair.
 */
export default function TimeSeriesChart({
  title,
  readings,
  field,
  color = "#0284c7",
  accentClass = "chart-accent-sky",
  unit,
  reportingIntervalS,
  height = 210,
}) {
  const canvasRef = useRef(null);
  const [hoverIdx, setHoverIdx] = useState(null);

  const points = useMemo(
    () =>
      readings.map((r) => ({
        t: Date.parse(r.effective_ts),
        iso: r.effective_ts,
        v: r[field] === null || r[field] === undefined ? null : Number(r[field]),
      })),
    [readings, field]
  );

  const valid = useMemo(
    () => points.filter((p) => p.v !== null && !Number.isNaN(p.v)),
    [points]
  );

  const latestVal = valid.length > 0 ? valid[valid.length - 1].v : null;

  const layout = useMemo(() => {
    const width = 620;
    const padLeft = 56;
    const padRight = 22;
    const padTop = 16;
    const padBottom = 32;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    if (points.length === 0 || valid.length === 0) {
      return { width, height, padLeft, padRight, padTop, padBottom, plotW, plotH, empty: true };
    }

    const tMin = points[0].t;
    const tMax = points[points.length - 1].t;
    const tSpan = Math.max(1000, tMax - tMin);

    let vMin = Math.min(...valid.map((p) => p.v));
    let vMax = Math.max(...valid.map((p) => p.v));
    if (vMin === vMax) {
      vMin -= 1;
      vMax += 1;
    } else {
      const margin = (vMax - vMin) * 0.14;
      vMin -= margin;
      vMax += margin;
    }

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      tMin,
      tMax,
      tSpan,
      vMin,
      vMax,
      empty: false,
    };
  }, [points, valid, height]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { width, padLeft, padRight, padTop, plotW, plotH, empty } = layout;
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    if (empty) {
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(padLeft, padTop, plotW, plotH);
      ctx.strokeStyle = "#e2e8f0";
      ctx.strokeRect(padLeft, padTop, plotW, plotH);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        points.length > 0
          ? "No valid readings in range (sensor fault / null)"
          : "Waiting for sensor readings...",
        width / 2,
        height / 2
      );
      return;
    }

    const { tMin, tMax, tSpan, vMin, vMax } = layout;
    const xFor = (t) => padLeft + ((t - tMin) / tSpan) * plotW;
    const yFor = (v) => padTop + plotH - ((v - vMin) / (vMax - vMin)) * plotH;
    const bottomY = padTop + plotH;

    // Horizontal dashed grid & Y-axis labels
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.fillStyle = "#475569";
    ctx.font = "600 12px sans-serif";
    ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) {
      const frac = i / 4;
      const y = padTop + frac * plotH;
      const val = vMax - frac * (vMax - vMin);
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();
      ctx.fillText(val.toFixed(1), padLeft - 8, y + 4);
    }

    // Vertical dashed gridlines for X-axis ticks
    const multiDay = new Date(tMin).toDateString() !== new Date(tMax).toDateString();
    const formatXTick = (ms) => {
      const d = new Date(ms);
      if (multiDay) {
        return d.toLocaleString(undefined, {
          month: "numeric",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
      }
      return d.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    };

    const tickCount = points.length === 1 || tMax === tMin ? 1 : 5;
    for (let i = 0; i < tickCount; i++) {
      const frac = tickCount === 1 ? 0.5 : i / (tickCount - 1);
      const x = padLeft + frac * plotW;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, bottomY);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Highlight missing reporting intervals explicitly in translucent amber
    const baseIntervalS = reportingIntervalS || 300;
    const gapThresholdMs = Math.max(baseIntervalS * 1500, (baseIntervalS + 30) * 1000);
    ctx.fillStyle = "rgba(245, 158, 11, 0.16)";
    for (let i = 1; i < points.length; i++) {
      if (points[i].t - points[i - 1].t > gapThresholdMs) {
        const gx1 = xFor(points[i - 1].t);
        const gx2 = xFor(points[i].t);
        ctx.fillRect(gx1, padTop, Math.max(3, gx2 - gx1), plotH);
      }
    }

    // Soft area fill per continuous segment (never across gaps)
    const areaGrad = ctx.createLinearGradient(0, padTop, 0, bottomY);
    areaGrad.addColorStop(0, hexToRgba(color, 0.22));
    areaGrad.addColorStop(1, hexToRgba(color, 0.01));

    const segments = [];
    let currentSeg = [];
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const hasGapBefore = i > 0 && p.t - points[i - 1].t > gapThresholdMs;
      if (p.v === null || Number.isNaN(p.v)) {
        if (currentSeg.length > 0) {
          segments.push(currentSeg);
          currentSeg = [];
        }
        continue;
      }
      if (hasGapBefore && currentSeg.length > 0) {
        segments.push(currentSeg);
        currentSeg = [];
      }
      currentSeg.push({ x: xFor(p.t), y: yFor(p.v) });
    }
    if (currentSeg.length > 0) segments.push(currentSeg);

    for (const seg of segments) {
      if (seg.length >= 2) {
        ctx.fillStyle = areaGrad;
        ctx.beginPath();
        ctx.moveTo(seg[0].x, bottomY);
        for (const pt of seg) ctx.lineTo(pt.x, pt.y);
        ctx.lineTo(seg[seg.length - 1].x, bottomY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      seg.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    }

    // Markers when non-crowded
    if (points.length <= 90) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      for (const p of points) {
        if (p.v === null || Number.isNaN(p.v)) continue;
        ctx.beginPath();
        ctx.arc(xFor(p.t), yFor(p.v), 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Interactive hover crosshair & highlight point
    if (hoverIdx !== null && points[hoverIdx] && points[hoverIdx].v !== null) {
      const hp = points[hoverIdx];
      const hx = xFor(hp.t);
      const hy = yFor(hp.v);

      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(hx, padTop);
      ctx.lineTo(hx, bottomY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Solid axis lines
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, bottomY);
    ctx.lineTo(width - padRight, bottomY);
    ctx.stroke();

    // X-axis tick marks & time labels
    ctx.fillStyle = "#475569";
    ctx.font = "600 11px sans-serif";
    for (let i = 0; i < tickCount; i++) {
      const frac = tickCount === 1 ? 0.5 : i / (tickCount - 1);
      const x = padLeft + frac * plotW;
      const tVal = tMin + frac * (tMax - tMin);

      ctx.strokeStyle = "#94a3b8";
      ctx.beginPath();
      ctx.moveTo(x, bottomY);
      ctx.lineTo(x, bottomY + 5);
      ctx.stroke();

      ctx.textAlign =
        tickCount === 1 ? "center" : i === 0 ? "left" : i === tickCount - 1 ? "right" : "center";
      ctx.fillText(formatXTick(tVal), x, height - 10);
    }
  }, [layout, points, color, reportingIntervalS, hoverIdx, height]);

  function handleMouseMove(e) {
    if (layout.empty || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = layout.width / rect.width;
    const mouseX = (e.clientX - rect.left) * scaleX;
    if (mouseX < layout.padLeft || mouseX > layout.width - layout.padRight) {
      setHoverIdx(null);
      return;
    }
    const targetT = layout.tMin + ((mouseX - layout.padLeft) / layout.plotW) * layout.tSpan;
    let bestIdx = null;
    let bestDiff = Infinity;
    points.forEach((p, idx) => {
      if (p.v === null || Number.isNaN(p.v)) return;
      const d = Math.abs(p.t - targetT);
      if (d < bestDiff) {
        bestDiff = d;
        bestIdx = idx;
      }
    });
    setHoverIdx(bestIdx);
  }

  const hoveredPoint = hoverIdx !== null ? points[hoverIdx] : null;
  const hoverLabel =
    hoveredPoint && hoveredPoint.v !== null
      ? `${hoveredPoint.v.toFixed(1)} ${unit || ""} @ ${new Date(hoveredPoint.t).toLocaleTimeString(
          undefined,
          { hour: "2-digit", minute: "2-digit", hour12: false }
        )}`
      : null;

  return (
    <div className={`chart-box ${accentClass}`}>
      <div className="chart-box-header">
        <h3>{title}</h3>
        <span
          className={`chart-latest-pill ${latestVal === null && !hoverLabel ? "chart-latest-empty" : ""}`}
          style={latestVal !== null || hoverLabel ? { color } : undefined}
        >
          {hoverLabel || (latestVal !== null ? `Latest: ${latestVal.toFixed(1)} ${unit || ""}` : "No data")}
        </span>
      </div>
      <canvas
        ref={canvasRef}
        width={620}
        height={height}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        style={{ cursor: layout.empty ? "default" : "crosshair" }}
      />
    </div>
  );
}
