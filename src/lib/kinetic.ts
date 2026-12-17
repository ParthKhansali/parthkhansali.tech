/**
 * Pure kinetic physics helpers for rubber-banding beyond bounds and
 * horizontal velocity tilt during pointer interactions.
 */

export function rubberBandValue(
  raw: number,
  min: number,
  max: number,
  elasticSpan = 28
): number {
  if (raw < min) {
    const over = min - raw;
    return min - (over * elasticSpan) / (over + elasticSpan * 2.2);
  }
  if (raw > max) {
    const over = raw - max;
    return max + (over * elasticSpan) / (over + elasticSpan * 2.2);
  }
  return raw;
}

export function clampVelocityTilt(
  dxPx: number,
  dtMs: number,
  maxDeg = 4.5
): number {
  const safeDt = Math.max(8, dtMs);
  const vx = dxPx / safeDt; // px / ms
  const raw = vx * 2.8;
  return Math.max(-maxDeg, Math.min(maxDeg, Number(raw.toFixed(2))));
}

export function createVelocityTracker(maxDeg = 4.2) {
  let prevX: number | null = null;
  let prevTime = 0;
  let smoothedTilt = 0;

  return {
    sample(clientX: number, nowMs = performance.now()): number {
      if (prevX === null) {
        prevX = clientX;
        prevTime = nowMs;
        return 0;
      }
      const dx = clientX - prevX;
      const dt = Math.max(8, nowMs - prevTime);
      prevX = clientX;
      prevTime = nowMs;
      const target = clampVelocityTilt(dx, dt, maxDeg);
      smoothedTilt = Number((smoothedTilt * 0.55 + target * 0.45).toFixed(2));
      return smoothedTilt;
    },
    reset() {
      prevX = null;
      prevTime = 0;
      smoothedTilt = 0;
    },
  };
}
