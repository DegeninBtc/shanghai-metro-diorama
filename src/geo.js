import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// 静态几何批处理：按材质合并，减少 draw call
export class Batch {
  constructor() { this.map = new Map(); }
  add(geom, mat) {
    let g = geom.index ? geom.toNonIndexed() : geom;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    g.clearGroups();
    if (!this.map.has(mat)) this.map.set(mat, []);
    this.map.get(mat).push(g);
    return this;
  }
  build(parent, opts = {}) {
    const meshes = [];
    for (const [mat, list] of this.map) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list, false), mat);
      m.castShadow = !!opts.castShadow; m.receiveShadow = !!opts.receiveShadow;
      m.matrixAutoUpdate = false; m.updateMatrix();
      parent.add(m); meshes.push(m);
    }
    this.map.clear();
    return meshes;
  }
}

export function boxG(w, h, d, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
}
export function bbox(x0, x1, y0, y1, z0, z1) {
  return boxG(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}
export function cylG(r0, r1, h, seg, x, y, z, axis = 'y', open = false) {
  const g = new THREE.CylinderGeometry(r0, r1, h, seg, 1, open);
  if (axis === 'x') g.rotateZ(Math.PI / 2);
  if (axis === 'z') g.rotateX(Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

// 按法线方向生成世界坐标 UV（三平面投影）
export function worldUV(g, s = 1, ox = 0, oy = 0) {
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    let u, v;
    if (ny >= nx && ny >= nz) { u = p.getX(i); v = p.getZ(i); }
    else if (nx >= nz) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u * s + ox; uv[i * 2 + 1] = v * s + oy;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// 2D 矩形减去若干矩形（坐标压缩），返回不相交矩形
export function rectMinus(outer, holes) {
  const xs = new Set([outer.x0, outer.x1]), zs = new Set([outer.z0, outer.z1]);
  for (const h of holes) {
    for (const x of [h.x0, h.x1]) if (x > outer.x0 && x < outer.x1) xs.add(x);
    for (const z of [h.z0, h.z1]) if (z > outer.z0 && z < outer.z1) zs.add(z);
  }
  const X = [...xs].sort((a, b) => a - b), Z = [...zs].sort((a, b) => a - b);
  const inHole = (cx, cz) => holes.some(h => cx > h.x0 && cx < h.x1 && cz > h.z0 && cz < h.z1);
  const rows = [];
  for (let j = 0; j < Z.length - 1; j++) {
    const segs = [];
    let start = null;
    for (let i = 0; i < X.length - 1; i++) {
      const filled = !inHole((X[i] + X[i + 1]) / 2, (Z[j] + Z[j + 1]) / 2);
      if (filled && start === null) start = X[i];
      if (!filled && start !== null) { segs.push([start, X[i]]); start = null; }
    }
    if (start !== null) segs.push([start, X[X.length - 1]]);
    rows.push({ z0: Z[j], z1: Z[j + 1], segs });
  }
  // 纵向合并相同的段
  const out = [];
  const open = new Map();
  for (const r of rows) {
    const next = new Map();
    for (const s of r.segs) {
      const key = s[0] + ',' + s[1];
      if (open.has(key)) { const o = open.get(key); o.z1 = r.z1; next.set(key, o); open.delete(key); }
      else { const o = { x0: s[0], x1: s[1], z0: r.z0, z1: r.z1 }; next.set(key, o); out.push(o); }
    }
    open.clear(); for (const [k, v] of next) open.set(k, v);
  }
  return out;
}

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
