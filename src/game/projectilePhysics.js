/**
 * Pure circle-vs-AABB collision helper for projectiles against solid level geometry
 * (non-broken platforms and closed doors). Shared by AdventureScene and test harnesses.
 */
export function circleIntersectsRect(cx, cy, r, rx, ry, rw, rh) {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

/**
 * Returns the blocking surface ({ kind: 'door' | 'platform', id }) if `pr` hits
 * a closed door (`openProgress <= 0.72`) or non-broken solid platform, else null.
 */
export function findProjectileBlocker(pr, level) {
  const r = pr.r || 6;

  for (const d of level.doors || []) {
    if (d.openProgress > 0.72) continue;
    if (circleIntersectsRect(pr.x, pr.y, r, d.x, d.y, d.w, d.h)) {
      return { kind: 'door', id: d.id };
    }
  }

  for (const pl of level.platforms || []) {
    if (pl.broken) continue;
    if (circleIntersectsRect(pr.x, pr.y, r, pl.x, pl.y, pl.w, pl.h)) {
      return { kind: 'platform', id: pl.id };
    }
  }

  return null;
}
