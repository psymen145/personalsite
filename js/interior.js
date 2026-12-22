// Architectural details and furniture for the parlor floor. Dimensions in metres.
import * as THREE from '../vendor/three/three.module.min.js';

const vector = (x, y, z) => new THREE.Vector3(x, y, z);

// Draw repeated details such as nailheads and flutes in a single call.
function repeat(parent, geometry, material, count, place) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const item = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    place(item, i);
    item.updateMatrix();
    mesh.setMatrixAt(i, item.matrix);
  }
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function turned(parent, pos, profile, material, segments = 32) {
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function tube(parent, points, radius, material, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => vector(...p)), closed);
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 5, radius, 6, closed), material);
  parent.add(mesh);
  return mesh;
}

// Extruding the profile as a single piece keeps the stepped shadow lines crisp.
export function cornice(parent, pos, length, yaw, plaster) {
  const section = new THREE.Shape();
  section.moveTo(0, 0);
  section.lineTo(0, -0.24);
  for (const [x, y] of [[0.04,-0.24],[0.04,-0.219],[0.028,-0.219],[0.028,-0.2],
    [0.055,-0.2],[0.055,-0.18],[0.076,-0.18],[0.076,-0.152]]) section.lineTo(x, y);
  section.quadraticCurveTo(0.082, -0.075, 0.16, -0.065);
  section.lineTo(0.18, -0.065);
  section.lineTo(0.18, -0.03);
  section.lineTo(0.23, -0.03);
  section.lineTo(0.23, 0);
  section.closePath();
  const geo = new THREE.ExtrudeGeometry(section, { depth: length, bevelEnabled: false, curveSegments: 6 });
  const mesh = new THREE.Mesh(geo, plaster);
  mesh.position.set(...pos);
  mesh.rotation.y = yaw;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

export function medallion(parent, pos, size, plaster, metal) {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(...pos);
  g.scale.setScalar(size);
  turned(g, [0, 0, 0], [[0,-0.086],[0.09,-0.086],[0.12,-0.055],[0.15,-0.055],
    [0.17,-0.037],[0.29,-0.02],[0.3,-0.045],[0.32,-0.046],[0.33,-0.021],
    [0.37,-0.035],[0.39,-0.012],[0.4,0]], plaster, 48).castShadow = false;
  repeat(g, new THREE.SphereGeometry(1, 10, 6), plaster, 24, (petal, i) => {
    const a = i * Math.PI / 12;
    petal.position.set(0.227 * Math.sin(a), -0.032, 0.227 * Math.cos(a));
    petal.scale.set(0.023, 0.021, 0.068);
    petal.rotation.y = a;
  });
  turned(g, [0,0,0], [[0,-0.13],[0.04,-0.13],[0.082,-0.092],[0.082,-0.08]], metal).castShadow = false;
}

export function pendant(parent, pos, brass, glass) {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  turned(g, [0,0,0], [[0.009,-0.42],[0.009,0]], brass, 10);
  turned(g, [0,0,0], [[0,-0.86],[0.068,-0.85],[0.12,-0.81],[0.16,-0.73],
    [0.174,-0.65],[0.165,-0.58],[0.12,-0.525],[0.067,-0.50],[0.06,-0.47]], glass);
  turned(g, [0,0,0], [[0.083,-0.51],[0.083,-0.485],[0.052,-0.47],
    [0.052,-0.45],[0.021,-0.43],[0.021,-0.4],[0,-0.4]], brass);
  turned(g, [0,0,0], [[0,-0.92],[0.026,-0.895],[0.016,-0.874],
    [0.068,-0.856],[0.079,-0.837]], brass);
  for (let i = 0; i < 6; i++) {
    const rib = tube(g, [[0.06,-0.49,0],[0.164,-0.578,0],[0.176,-0.66,0],
      [0.15,-0.765,0],[0.07,-0.85,0]], 0.004, brass);
    rib.rotation.y = i * Math.PI / 3;
  }
  g.children.forEach(mesh => { mesh.castShadow = false; });
}

// Diamond tufting. Pleats pull inward at each button, with continuous
// curved padding between them and a gentle wrap around the sitter.
export function tuftedBack(g, width, leather, brass) {
  const cols = 4, rows = 3, h = 0.61;
  const geo = new THREE.PlaneGeometry(width, h, 80, 60);
  const { position, uv } = geo.attributes;
  function point(u, v, depth = 0) {
    const x = (u - 0.5) * width;
    const a = Math.PI * (u * cols + v * rows);
    const b = Math.PI * (u * cols - v * rows);
    const puff = Math.pow(Math.abs(Math.sin(a) * Math.sin(b)), 0.38);
    return [x, 0.485 + v * h, -0.20 - 0.12 * v + 0.85 * x * x + puff * 0.051 + depth];
  }
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, ...point(uv.getX(i), uv.getY(i)));
  }
  geo.computeVertexNormals();
  const back = new THREE.Mesh(geo, leather);
  back.castShadow = back.receiveShadow = true;
  g.add(back);
  const buttons = [];
  for (let j = 1; j < rows * 2; j++) {
    for (let i = 1; i < cols * 2; i++) {
      if ((i + j) % 2 === 0) buttons.push(point(i / (2 * cols), j / (2 * rows), 0.009));
    }
  }
  repeat(g, new THREE.SphereGeometry(0.011, 10, 6), brass, buttons.length,
    (button, i) => button.position.set(...buttons[i]));
  for (const side of [-1, 1]) {
    repeat(g, new THREE.SphereGeometry(0.007, 8, 6), brass, 22, (stud, i) => {
      const a = i * 2 * Math.PI / 22;
      stud.position.set(side * (width / 2 + 0.09) + 0.091 * Math.sin(a), 0.68 + 0.091 * Math.cos(a), 0.441);
    });
  }
}

// The fabric folds taper at the rod and fan out towards the floor.
export function drape(parent, pos, width, height, material, seed) {
  const geo = new THREE.PlaneGeometry(1, 1, 56, 14);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const a = Math.PI * (u * 11 + 0.08 * Math.sin(6 * v + seed + 7 * u));
    position.setXYZ(i, (u - 0.5) * width * (1.18 - 0.31 * v),
      v * height + 0.012 * Math.cos(a), 0.044 * Math.cos(a) + 0.014 * Math.sin(2 * a));
    uv.setXY(i, u, v * 5);
  }
  geo.computeVertexNormals();
  const curtain = new THREE.Mesh(geo, material);
  curtain.position.set(...pos);
  curtain.castShadow = curtain.receiveShadow = true;
  parent.add(curtain);
}

// A broad, pleated shade with rolled edges, lit from within.
export function pleats(mesh, rTop, rBottom, height, binding) {
  const geo = new THREE.CylinderGeometry(rTop, rBottom, height, 96, 1, true);
  const { position } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const factor = (i % 97) % 2 ? 1.035 : 0.965;
    position.setX(i, position.getX(i) * factor);
    position.setZ(i, position.getZ(i) * factor);
  }
  geo.computeVertexNormals();
  mesh.geometry = geo;
  for (const [r, y] of [[rTop, height / 2], [rBottom, -height / 2]]) {
    const trim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.005, 6, 48), binding);
    trim.position.y = y;
    trim.rotation.x = Math.PI / 2;
    mesh.add(trim);
  }
}

// Build the portrait as a recessed oval with two mouldings and a beaded rim.
export function portraitFrame(g, picture, brass, walnut) {
  const oval = new THREE.Mesh(new THREE.CircleGeometry(0.394, 64), picture);
  oval.receiveShadow = true;
  g.add(oval);
  for (const [radius, thickness, z, material] of [
    [0.392, 0.014, 0.006, brass], [0.43, 0.036, -0.008, walnut],
    [0.463, 0.012, 0.004, brass], [0.48, 0.012, -0.012, walnut]
  ]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 10, 64), material);
    rim.position.z = z;
    rim.castShadow = true;
    g.add(rim);
  }
  repeat(g, new THREE.SphereGeometry(0.011, 8, 6), brass, 96, (bead, i) => {
    const a = i * Math.PI / 48;
    bead.position.set(0.428 * Math.cos(a), 0.428 * Math.sin(a), 0.027);
  });
  g.scale.y = 1.15;
}

// A soft rectangular cushion with pinched edges and a little tension at the seams.
export function cushion(parent, pos, rotation, material) {
  const geo = new THREE.SphereGeometry(1, 36, 24);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const round = n => Math.sign(n) * Math.pow(Math.abs(n), 0.42);
    const u = round(position.getX(i)), v = round(position.getY(i));
    const d = position.getZ(i);
    const crease = Math.sin(u * 18 + v * 8) * Math.pow(Math.abs(v), 4);
    const x = u * (1 + 0.22 * v * v);
    const y = v * (1 + 0.22 * u * u);
    position.setXYZ(i, 0.19 * x, 0.18 * y, 0.095 * d * (1 + 0.22 * crease));
    uv.setXY(i, 0.5 + 0.47 * x, 0.5 + 0.47 * y);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(...pos);
  mesh.rotation.set(...rotation);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}

// Cut a tapered saw with actual teeth and an opening in the wooden grip.
export function handSaw(parent, metal, wood) {
  const blade = new THREE.Shape();
  blade.moveTo(-0.31, 0.04);
  blade.lineTo(0.18, 0.095);
  blade.lineTo(0.18, -0.072);
  for (let i = 0; i < 28; i++) {
    const x = 0.18 - i * 0.0175;
    blade.lineTo(x - 0.006, -0.082);
    blade.lineTo(x - 0.0175, -0.072);
  }
  blade.closePath();
  const handle = new THREE.Shape();
  handle.moveTo(0.14, 0.10);
  handle.lineTo(0.27, 0.10);
  handle.quadraticCurveTo(0.32, 0.10, 0.31, 0.055);
  handle.lineTo(0.27, -0.082);
  handle.lineTo(0.15, -0.082);
  handle.closePath();
  const hole = new THREE.Path();
  hole.absellipse(0.232, 0.008, 0.03, 0.064, 0, 2 * Math.PI, false, -0.28);
  handle.holes.push(hole);
  for (const [shape, depth, material] of [[blade, 0.004, metal], [handle, 0.028, wood]]) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true;
    parent.add(m);
  }
}
