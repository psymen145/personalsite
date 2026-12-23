// Walking uses the same X/Z coordinates (metres) as the three scene groups.
// Only solid footprints matter here. Rugs, trim and overhead fixtures are clear.
export const STAIRS = { start: -1.6, rise: 0.2, run: 0.27, count: 18 };
const radius = 0.21;
const floors = {
  main: {
    bounds: [-7.3, 6.3, -10, 0.56],
    // Each footprint is [left, right, back, front].
    blocks: [
      // Hall partitions, with gaps for the parlor, library and study.
      [-1.35, -1.04, -1.3, 0.6], [-1.35, -1.04, -6, -3.5],
      [-1.35, -1.04, -10, -7.8], [-7.3, -1.3, -5.8, -5.6],
      [1.04, 6.3, -7.4, 0.6], [1.04, 1.35, -8, -7.4],
      [1.04, 1.35, -10, -9], [1.28, 2.2, -8.01, -7.86],
      // Stair rail, rear wall, radiator, console and plant.
      [0.05, 0.25, -6.46, -1.35], [0.1, 1.1, -6.46, -6.18],
      [-1.1, -0.9, -0.65, 0.25], [-1.1, -0.71, -5.25, -4.25],
      [-1.1, -0.54, -10, -9.36],
      // Parlor built-ins, mantel, seating and lamps.
      [-7.3, -6.83, -5.6, 0.6], [-6.9, -6.63, -3.32, -1.48],
      [-5.64, -3.16, -5.56, -4.6], [-6.33, -5.27, -1.13, -0.08],
      [-3.53, -2.47, -1.13, -0.08], [-3.14, -2.56, -5.5, -4.9],
      [-6.8, -6.16, -5.48, -4.8], [-2.02, -1.4, -0.1, 0.53],
      // Library shelves, ladder, globe, desk, chair and reading lamp.
      [-7.3, -6.86, -10, -5.8], [-7.3, -3.8, -10, -9.56],
      [-6.9, -6.22, -7.58, -7.02], [-6.56, -6.04, -6.61, -6.09],
      [-3.3, -1.9, -10, -9.4], [-5.32, -4.28, -7.84, -6.76],
      [-4.84, -4.36, -8.54, -8.06],
      // Study desk, swivel chair and filing cabinet.
      [5.57, 6.3, -9.74, -7.66], [4.52, 5.32, -8.82, -8],
      [2.87, 3.53, -10, -9.39]
    ]
  },
  basement: {
    bounds: [-3, 3, -7, 0.36],
    blocks: [
      [-2.8, -0.1, -7, -6.2], [0.2, 0.64, -5.95, -5.51],
      [2.22, 3, -3.95, -3.25], [-3, -2.69, -4.3, -2.5],
      [-3, -2.63, -2.12, -0.68]
    ]
  },
  roof: {
    bounds: [-5.8, 5.8, -5.8, 5.8],
    blocks: [
      [-1.6, 0.8, 3.56, 5.8], [2.18, 4.6, -4.4, -2.4],
      [-2.19, -1.21, -2.13, -1.1], [-0.19, 0.79, -2.13, -1.1],
      [-1, -0.4, -2.2, -1.6], [-4.88, -4.32, -2.7, -2.1],
      ...[[-5.4,-5.4], [-5.4,0], [5.3,3], [-3.8,-5.4]].map(([x,z]) =>
        [x - 0.45, x + 0.45, z - 0.23, z + 0.23]),
      ...[[-3.2,1.2], [2.2,1.2], [2.2,-3], [-3.2,-3]].map(([x,z]) =>
        [x - 0.04, x + 0.04, z - 0.04, z + 0.04])
    ]
  }
};

export function clearAt(area, x, z) {
  const { bounds: [left, right, back, front], blocks } = floors[area];
  if (x < left + radius || x > right - radius || z < back + radius || z > front - radius) return false;
  if (area === 'main' && Math.hypot(x + 4.4, z + 2.6) < 0.51 + radius) return false;
  return !blocks.some(([x0, x1, z0, z1]) => {
    const dx = Math.max(x0 - x, 0, x - x1);
    const dz = Math.max(z0 - z, 0, z - z1);
    return dx * dx + dz * dz < radius * radius;
  });
}

// Small steps avoid tunnelling. Resolve axes separately so a diagonal walk
// continues along a wall instead of stopping dead against it.
export function move(area, pos, dx, dz) {
  const steps = Math.ceil(Math.hypot(dx, dz) / 0.04);
  for (let i = 0; i < steps; i++) {
    if (clearAt(area, pos.x + dx / steps, pos.z)) pos.x += dx / steps;
    if (clearAt(area, pos.x, pos.z + dz / steps)) pos.z += dz / steps;
  }
}

export function onStairs({ x, z }) {
  return x > 0.25 && z < STAIRS.start && z > -6.46;
}

export function elevation(area, pos) {
  if (area === 'main' && onStairs(pos)) return (STAIRS.start - pos.z) * STAIRS.rise / STAIRS.run;
  if (area === 'roof' && pos.x > -3.4 && pos.x < 2.4 && pos.z > -3.2 && pos.z < 1.4) return 0.08;
  return 0;
}

export function roomAt(area, { x, z }) {
  if (area === 'basement') return 'skills';
  if (area === 'roof') return 'projects';
  if (x < -1.35) return z > -5.7 ? 'about' : 'education';
  if (x > 1.35) return 'experience';
  return null;
}

// Only cross a threshold when walking into it. Passing the workshop on
// the way to the library should never take the visitor downstairs.
export function passage(area, pos, dx, dz) {
  const { x, z } = pos;
  if (area === 'main') {
    if (onStairs(pos) && z < -5.7 && dz < 0) return 'roof';
    if (x > -0.22 && x < 0 && Math.abs(z + 5.4) < 0.36 && dx > Math.abs(dz)) return 'basement';
  }
  if (area === 'basement' && Math.abs(x) < 0.46 && z > 0.04 && dz > Math.abs(dx)) return 'upstairs';
  if (area === 'roof' && Math.abs(x + 0.4) < 0.45 && z > 3.24 && z < 3.6 && dz > Math.abs(dx)) return 'downstairs';
  return null;
}
