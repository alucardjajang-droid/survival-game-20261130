// The island of Ember Isle: terrain, trees, rocks, berry bushes, flowers and
// grass, all placed by the seeded RNG so one seed always builds one island.

import { makeRng, rngRange, rngInt, clamp, dist } from './rng.js';

export const WORLD_W = 1800;
export const WORLD_H = 1300;

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const cx = WORLD_W / 2;
  const cy = WORLD_H / 2;
  const rx = 820;
  const ry = 580;

  const trees = [];
  const rocks = [];
  const bushes = [];
  const flowers = [];
  const tufts = [];
  const shells = [];

  function onLand(x, y, margin) {
    const nx = (x - cx) / (rx - (margin || 0));
    const ny = (y - cy) / (ry - (margin || 0));
    return nx * nx + ny * ny < 1;
  }

  function scatter(count, minGap, place) {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 40) {
      tries++;
      const x = rngRange(rng, 90, WORLD_W - 90);
      const y = rngRange(rng, 90, WORLD_H - 90);
      if (!onLand(x, y, 70)) continue;
      if (dist(x, y, cx, cy) < 120) continue;
      let ok = true;
      for (const t of trees) if (dist(x, y, t.x, t.y) < minGap) { ok = false; break; }
      if (ok) for (const r of rocks) if (dist(x, y, r.x, r.y) < minGap) { ok = false; break; }
      if (ok) for (const b of bushes) if (dist(x, y, b.x, b.y) < minGap) { ok = false; break; }
      if (!ok) continue;
      place(x, y);
      placed++;
    }
  }

  scatter(26, 70, (x, y) => trees.push({ kind: 'tree', x, y, hp: 3, size: rngRange(rng, 0.85, 1.25), sway: rngRange(rng, 0, 6.28) }));
  scatter(14, 80, (x, y) => rocks.push({ kind: 'rock', x, y, hp: 3, size: rngRange(rng, 0.8, 1.3), shade: rngInt(rng, 0, 2) }));
  scatter(12, 90, (x, y) => bushes.push({ kind: 'bush', x, y, hp: 2, berries: rngInt(rng, 2, 4), size: rngRange(rng, 0.9, 1.2) }));

  for (let i = 0; i < 40; i++) {
    const x = rngRange(rng, 80, WORLD_W - 80);
    const y = rngRange(rng, 80, WORLD_H - 80);
    if (onLand(x, y, 40)) flowers.push({ x, y, color: rngInt(rng, 0, 3), phase: rngRange(rng, 0, 6.28) });
  }
  for (let i = 0; i < 160; i++) {
    const x = rngRange(rng, 60, WORLD_W - 60);
    const y = rngRange(rng, 60, WORLD_H - 60);
    if (onLand(x, y, 30)) tufts.push({ x, y, lean: rngRange(rng, -0.4, 0.4) });
  }
  for (let i = 0; i < 10; i++) {
    const a = rngRange(rng, 0, 6.283);
    const x = cx + Math.cos(a) * rngRange(rng, rx - 40, rx + 10);
    const y = cy + Math.sin(a) * rngRange(rng, ry - 30, ry + 10);
    shells.push({ x: clamp(x, 40, WORLD_W - 40), y: clamp(y, 40, WORLD_H - 40), tint: rngInt(rng, 0, 2) });
  }

  const clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({ x: rngRange(rng, 0, WORLD_W), y: rngRange(rng, 40, 420), s: rngRange(rng, 0.7, 1.5), v: rngRange(rng, 4, 10) });
  }

  return { cx, cy, rx, ry, trees, rocks, bushes, flowers, tufts, shells, clouds, rng };
}

export function islandFactor(world, x, y) {
  const nx = (x - world.cx) / world.rx;
  const ny = (y - world.cy) / world.ry;
  return nx * nx + ny * ny;
}

export function nearestNode(nodes, x, y, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const n of nodes) {
    const d = dist(x, y, n.x, n.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}
