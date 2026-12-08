import * as THREE from 'three';
import { createHeadlightGlowTexture } from './textures.js';

const HEADLIGHT_GLOW_TEX = createHeadlightGlowTexture();

// 4 vertical clipping planes matching the exact 24x24 floating diorama block
export const DIORAMA_CLIP_PLANES = [
  new THREE.Plane(new THREE.Vector3(1, 0, 0), 11.98),   // x >= -11.98
  new THREE.Plane(new THREE.Vector3(-1, 0, 0), 11.98),  // x <= +11.98
  new THREE.Plane(new THREE.Vector3(0, 0, 1), 11.98),   // z >= -11.98
  new THREE.Plane(new THREE.Vector3(0, 0, -1), 11.98),  // z <= +11.98
];

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}
function easeInCubic(t) {
  return t * t * t;
}

/**
 * Create a 3-car Shanghai Metro train (Line 2 green or Line 10 lavender)
 * Oriented along +X by default; rotate Y for Z-axis Line 10 tunnel.
 */
function createMetroTrain({ stripeColor, hasAnimatedDoors = false }) {
  const train = new THREE.Group();
  const trainDoors = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xdce3ec,
    roughness: 0.28,
    metalness: 0.62,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x7b8591,
    roughness: 0.48,
    metalness: 0.45,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: stripeColor,
    emissive: stripeColor,
    emissiveIntensity: 0.25,
    roughness: 0.32,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const darkCabMat = new THREE.MeshStandardMaterial({
    color: 0x10151e,
    roughness: 0.15,
    metalness: 0.8,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const winGlowMat = new THREE.MeshBasicMaterial({
    color: 0xdff2ff,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const headlightMat = new THREE.MeshBasicMaterial({
    color: 0xfff6d6,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const taillightMat = new THREE.MeshBasicMaterial({
    color: 0xff2828,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd8,
    roughness: 0.25,
    metalness: 0.72,
    clippingPlanes: DIORAMA_CLIP_PLANES,
  });

  const carLen = 5.65;
  const carH = 2.05;
  const carW = 1.82;
  const carCenters = [-6.0, 0.0, 6.0];

  carCenters.forEach((cx, idx) => {
    const car = new THREE.Group();
    car.position.x = cx;

    // Main fuselage
    const hull = new THREE.Mesh(new THREE.BoxGeometry(carLen, carH, carW), bodyMat);
    hull.position.y = carH * 0.5 + 0.28;
    hull.castShadow = true;
    car.add(hull);

    // Roof fairing & HVAC pods
    const roof = new THREE.Mesh(new THREE.BoxGeometry(carLen - 0.12, 0.18, carW - 0.22), roofMat);
    roof.position.y = carH + 0.34;
    car.add(roof);
    [-1.4, 1.4].forEach((hx) => {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.0), roofMat);
      hvac.position.set(hx, carH + 0.48, 0);
      car.add(hvac);
    });

    // Underbody bogies
    [-1.8, 1.8].forEach((bx) => {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.34, 1.45), darkCabMat);
      bogie.position.set(bx, 0.2, 0);
      car.add(bogie);
    });

    // Iconic Shanghai Metro colored ribbon on both sides
    [-1, 1].forEach((side) => {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(carLen + 0.01, 0.22, 0.03), stripeMat);
      stripe.position.set(0, 1.08, side * (carW * 0.5 + 0.005));
      car.add(stripe);

      // Glowing interior passenger windows along both sides
      [-2.1, 0.0, 2.1].forEach((wx) => {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.68), winGlowMat);
        win.position.set(wx, 1.56, side * (carW * 0.5 + 0.012));
        if (side < 0) win.rotation.y = Math.PI;
        car.add(win);
      });
    });

    // Animated sliding doors on platform-facing side (-Z)
    [-1.45, 1.45].forEach((dx) => {
      const leafW = 0.52;
      const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, 1.65, 0.04), doorMat);
      leftLeaf.position.set(dx - leafW * 0.5, 1.18, -(carW * 0.5 + 0.015));
      const lWin = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.58), winGlowMat);
      lWin.rotation.y = Math.PI;
      lWin.position.set(0, 0.28, -0.024);
      leftLeaf.add(lWin);
      car.add(leftLeaf);

      const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, 1.65, 0.04), doorMat);
      rightLeaf.position.set(dx + leafW * 0.5, 1.18, -(carW * 0.5 + 0.015));
      const rWin = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.58), winGlowMat);
      rWin.rotation.y = Math.PI;
      rWin.position.set(0, 0.28, -0.024);
      rightLeaf.add(rWin);
      car.add(rightLeaf);

      if (hasAnimatedDoors) {
        trainDoors.push({
          leftLeaf,
          rightLeaf,
          baseLeftX: dx - leafW * 0.5,
          baseRightX: dx + leafW * 0.5,
          openOffset: 0.48,
        });
      }

      // Mirror static door detail on +Z side (facing camera)
      const frontDoor = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.65, 0.03), doorMat);
      frontDoor.position.set(dx, 1.18, carW * 0.5 + 0.01);
      car.add(frontDoor);
      [-0.24, 0.24].forEach((ox) => {
        const fw = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.58), winGlowMat);
        fw.position.set(dx + ox, 1.46, carW * 0.5 + 0.028);
        car.add(fw);
      });
    });

    // Inter-car gangway connector
    if (idx < 2) {
      const gang = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.75, 1.45), darkCabMat);
      gang.position.set(carLen * 0.5 + 0.18, 1.25, 0);
      car.add(gang);
    }

    // Front Cab (+X end of car 2)
    if (idx === 2) {
      const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85), darkCabMat);
      windshield.rotation.y = Math.PI / 2;
      windshield.position.set(carLen * 0.5 + 0.012, 1.62, 0);
      car.add(windshield);

      // Dual bright headlights
      [-0.54, 0.54].forEach((hz) => {
        const hl = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), headlightMat);
        hl.rotation.y = Math.PI / 2;
        hl.position.set(carLen * 0.5 + 0.02, 0.82, hz);
        car.add(hl);
      });

      // Volumetric headlight beam cone projecting along +X!
      const coneGeom = new THREE.ConeGeometry(1.35, 6.2, 20, 1, true);
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xfff1c9,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        clippingPlanes: DIORAMA_CLIP_PLANES,
      });
      const beam = new THREE.Mesh(coneGeom, coneMat);
      beam.rotation.z = Math.PI / 2;
      beam.position.set(carLen * 0.5 + 3.1, 0.85, 0);
      car.add(beam);

      // Dynamic moving PointLight on train nose
      const noseLight = new THREE.PointLight(0xfff0c4, 9.0, 9.5, 1.5);
      noseLight.position.set(carLen * 0.5 + 1.4, 1.1, 0);
      car.add(noseLight);
    }

    // Rear Cab (-X end of car 0) with red tail lights
    if (idx === 0) {
      const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.85), darkCabMat);
      rearWin.rotation.y = -Math.PI / 2;
      rearWin.position.set(-(carLen * 0.5 + 0.012), 1.62, 0);
      car.add(rearWin);

      [-0.54, 0.54].forEach((hz) => {
        const tl = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), taillightMat);
        tl.rotation.y = -Math.PI / 2;
        tl.position.set(-(carLen * 0.5 + 0.02), 0.82, hz);
        car.add(tl);
      });
    }

    train.add(car);
  });

  return { group: train, doors: trainDoors };
}

/**
 * Create a detailed miniature Shanghai vehicle (taxi, 20路 electric bus, sedan, SUV)
 * Oriented facing +X by default
 */
function createVehicle(type = 'taxi') {
  const g = new THREE.Group();

  const wheelMat = new THREE.MeshStandardMaterial({
    color: 0x14171c, roughness: 0.85, clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x16202e, roughness: 0.12, metalness: 0.85, clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const hlMat = new THREE.MeshBasicMaterial({
    color: 0xfff5d4, clippingPlanes: DIORAMA_CLIP_PLANES,
  });
  const brakeMat = new THREE.MeshBasicMaterial({
    color: 0xb81414, clippingPlanes: DIORAMA_CLIP_PLANES,
  });

  let len = 1.95;
  let w = 0.88;

  if (type === 'bus') {
    // Shanghai blue-white 20路 electric city bus
    len = 4.2;
    w = 1.12;
    const busWhite = new THREE.MeshStandardMaterial({
      color: 0xe6edf5, roughness: 0.35, metalness: 0.35, clippingPlanes: DIORAMA_CLIP_PLANES,
    });
    const busBlue = new THREE.MeshStandardMaterial({
      color: 0x1e6bb8, roughness: 0.38, metalness: 0.4, clippingPlanes: DIORAMA_CLIP_PLANES,
    });
    const busGlowWin = new THREE.MeshBasicMaterial({
      color: 0xffe4b3, clippingPlanes: DIORAMA_CLIP_PLANES,
    });

    const lower = new THREE.Mesh(new THREE.BoxGeometry(len, 0.58, w), busBlue);
    lower.position.y = 0.46;
    lower.castShadow = true;
    g.add(lower);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(len - 0.04, 0.72, w - 0.02), busWhite);
    upper.position.y = 1.1;
    upper.castShadow = true;
    g.add(upper);

    // Warm illuminated bus windows
    [-1, 1].forEach((side) => {
      const winBand = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.45, 0.46), busGlowWin);
      winBand.position.set(-0.05, 1.06, side * (w * 0.5 + 0.005));
      if (side < 0) winBand.rotation.y = Math.PI;
      g.add(winBand);
    });

    // Front destination LED amber bar ("20路")
    const ledBar = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.15),
      new THREE.MeshBasicMaterial({ color: 0xffaa22, clippingPlanes: DIORAMA_CLIP_PLANES })
    );
    ledBar.rotation.y = Math.PI / 2;
    ledBar.position.set(len * 0.5 + 0.01, 1.32, 0);
    g.add(ledBar);

    const fWin = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.14, 0.55), glassMat);
    fWin.rotation.y = Math.PI / 2;
    fWin.position.set(len * 0.5 + 0.008, 0.96, 0);
    g.add(fWin);

    [-1.35, 1.35].forEach((wx) => {
      [-w * 0.48, w * 0.48].forEach((wz) => {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 12), wheelMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wx, 0.22, wz);
        g.add(wh);
      });
    });
  } else {
    // Shanghai turquoise-mint taxi (大众/强生) or sleek sedan/SUV
    const colors = {
      taxi: 0x3ec4b6,      // Iconic Shanghai turquoise taxi
      taxiBlue: 0x3898d8,  // Shanghai Dazhong light-blue taxi
      sedanDark: 0x1e2430,
      sedanSilver: 0x9aa4b2,
      suvWhite: 0xdbe2eb,
    };
    const bodyColor = colors[type] || 0x262d3a;
    const isSuv = type === 'suvWhite';
    len = isSuv ? 2.1 : 1.92;
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor, roughness: 0.28, metalness: 0.58, clippingPlanes: DIORAMA_CLIP_PLANES,
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(len, 0.38, w), bodyMat);
    chassis.position.y = 0.34;
    chassis.castShadow = true;
    g.add(chassis);

    const cabinLen = isSuv ? 1.25 : 1.02;
    const cabinH = isSuv ? 0.38 : 0.32;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabinLen, cabinH, w - 0.12), bodyMat);
    cabin.position.set(-0.08, 0.53 + cabinH * 0.5, 0);
    cabin.castShadow = true;
    g.add(cabin);

    // Tinted cabin windows
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(cabinLen + 0.03, cabinH - 0.08, w - 0.1), glassMat);
    cabGlass.position.set(-0.08, 0.53 + cabinH * 0.5, 0);
    g.add(cabGlass);

    // Glowing Shanghai TAXI roof sign
    if (type === 'taxi' || type === 'taxiBlue') {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.12, 0.34),
        new THREE.MeshBasicMaterial({ color: 0xffd147, clippingPlanes: DIORAMA_CLIP_PLANES })
      );
      sign.position.set(-0.04, 0.91, 0);
      g.add(sign);
    }

    [-0.58, 0.58].forEach((wx) => {
      [-w * 0.48, w * 0.48].forEach((wz) => {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 10), wheelMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wx, 0.16, wz);
        g.add(wh);
      });
    });
  }

  // Headlights + subtle ground headlight glow pool
  [-w * 0.34, w * 0.34].forEach((hz) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.16), hlMat);
    hl.position.set(len * 0.5 + 0.01, 0.38, hz);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.18), brakeMat);
    tl.position.set(-(len * 0.5 + 0.01), 0.38, hz);
    g.add(tl);
  });

  // Soft radial feathered ground headlight projection (no sharp rectangle edges!)
  const glowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, w * 1.75),
    new THREE.MeshBasicMaterial({
      map: HEADLIGHT_GLOW_TEX,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      clippingPlanes: DIORAMA_CLIP_PLANES,
    })
  );
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.set(len * 0.5 + 1.05, 0.04, 0);
  g.add(glowPlane);

  return { group: g, brakeMat, length: len };
}

/**
 * Create an articulated miniature urban commuter figure
 */
const COAT_PALETTE = [
  0x243447, 0x3b2f2f, 0x7c5c43, 0x1f2937, 0x5b2333,
  0x2e4a3d, 0x8c7b6b, 0x313c52, 0xb88b58, 0x4a5568,
];
const SKIN_MAT = new THREE.MeshStandardMaterial({ color: 0xe5be9e, roughness: 0.65 });
const PANTS_MAT = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.8 });

function createPerson(colorIdx = 0) {
  const p = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: COAT_PALETTE[colorIdx % COAT_PALETTE.length],
    roughness: 0.72,
  });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.42, 8), coatMat);
  torso.position.y = 0.56;
  torso.castShadow = true;
  p.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), SKIN_MAT);
  head.position.y = 0.86;
  p.add(head);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.08), PANTS_MAT);
  legL.position.set(-0.045, 0.18, 0);
  p.add(legL);

  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.36, 0.08), PANTS_MAT);
  legR.position.set(0.045, 0.18, 0);
  p.add(legR);

  return { group: p, legL, legR };
}

/**
 * Evaluate a piecewise-linear 3D polyline path at parameter s in [0, 1]
 */
function samplePath(pts, s) {
  const clamped = Math.max(0, Math.min(1, s));
  let total = 0;
  const segLens = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const l = pts[i].distanceTo(pts[i + 1]);
    segLens.push(l);
    total += l;
  }
  let target = clamped * total;
  for (let i = 0; i < segLens.length; i++) {
    if (target <= segLens[i] || i === segLens.length - 1) {
      const localT = segLens[i] > 1e-5 ? target / segLens[i] : 0;
      const pos = new THREE.Vector3().lerpVectors(pts[i], pts[i + 1], localT);
      const dir = new THREE.Vector3().subVectors(pts[i + 1], pts[i]).normalize();
      const onSlope = Math.abs(pts[i + 1].y - pts[i].y) > 0.2;
      return { pos, dir, onSlope };
    }
    target -= segLens[i];
  }
  return { pos: pts[0].clone(), dir: new THREE.Vector3(1, 0, 0), onSlope: false };
}

export function createSimulation({ underground, street }) {
  const simGroup = new THREE.Group();
  simGroup.name = 'SimulationEntities';

  // =========================================================================
  // 1. LINE 2 TRAIN (B2) & LINE 10 TRAIN (B3)
  // =========================================================================
  const line2Train = createMetroTrain({ stripeColor: 0x8cc220, hasAnimatedDoors: true });
  line2Train.group.position.set(-22, -7.98, 9.35);
  simGroup.add(line2Train.group);

  const line10Train = createMetroTrain({ stripeColor: 0xc5a3d4, hasAnimatedDoors: false });
  line10Train.group.rotation.y = -Math.PI / 2; // Faces +Z along deep cross-tunnel
  line10Train.group.position.set(underground.tunnelX, underground.tunnelY - 1.44, -22);
  simGroup.add(line10Train.group);

  // =========================================================================
  // 2. STREET VEHICLES (4 directional lanes with red-light braking & queuing!)
  // =========================================================================
  const vehicles = [];
  const spawnLane = (laneConfig) => {
    laneConfig.types.forEach((type, i) => {
      const v = createVehicle(type);
      const spacing = 26 / laneConfig.types.length;
      const startPos = -13 + i * spacing;
      v.group.rotation.y = laneConfig.rotY;
      simGroup.add(v.group);
      vehicles.push({
        ...v,
        axis: laneConfig.axis,     // 'x' or 'z'
        dir: laneConfig.dir,       // +1 or -1
        laneCoord: laneConfig.laneCoord,
        pos: startPos,
        speed: laneConfig.maxSpeed,
        maxSpeed: laneConfig.maxSpeed,
        stopLine: laneConfig.stopLine,
        phaseGroup: laneConfig.phaseGroup, // 'ew' or 'ns'
      });
    });
  };

  // Eastbound on Main Avenue (Z = 8.0 and Z = 9.7, moving +X, stops at X = 1.4)
  spawnLane({
    axis: 'x', dir: 1, laneCoord: 8.05, rotY: 0, stopLine: 1.35, maxSpeed: 3.4, phaseGroup: 'ew',
    types: ['taxi', 'sedanDark', 'taxiBlue', 'suvWhite'],
  });
  spawnLane({
    axis: 'x', dir: 1, laneCoord: 9.75, rotY: 0, stopLine: 1.35, maxSpeed: 2.8, phaseGroup: 'ew',
    types: ['bus', 'taxi', 'sedanSilver'],
  });
  // Westbound on Main Avenue (Z = 4.55 and Z = 6.05, moving -X, stops at X = 11.4? No, crosses from right edge smoothly!)
  spawnLane({
    axis: 'x', dir: -1, laneCoord: 5.95, rotY: Math.PI, stopLine: 11.2, maxSpeed: 3.3, phaseGroup: 'ew',
    types: ['taxi', 'suvWhite', 'sedanDark'],
  });
  // Southbound on Cross Street (X = 4.65 and X = 6.1, moving +Z, stops at Z = 1.35)
  spawnLane({
    axis: 'z', dir: 1, laneCoord: 4.55, rotY: -Math.PI / 2, stopLine: 1.35, maxSpeed: 3.1, phaseGroup: 'ns',
    types: ['taxi', 'sedanSilver', 'taxiBlue'],
  });
  spawnLane({
    axis: 'z', dir: 1, laneCoord: 6.15, rotY: -Math.PI / 2, stopLine: 1.35, maxSpeed: 2.9, phaseGroup: 'ns',
    types: ['suvWhite', 'taxi', 'sedanDark'],
  });
  // Northbound on Cross Street (X = 8.35, moving -Z)
  spawnLane({
    axis: 'z', dir: -1, laneCoord: 8.35, rotY: Math.PI / 2, stopLine: 11.2, maxSpeed: 3.2, phaseGroup: 'ns',
    types: ['taxiBlue', 'sedanDark', 'taxi'],
  });

  // =========================================================================
  // 3. FLOWING MULTI-LAYER COMMUTERS & STREET PEDESTRIANS
  // =========================================================================
  const pathWalkers = [];

  // Inbound Multi-Layer Flow: Street Sidewalk -> Down Esc -> B1 Concourse -> Turnstile -> B1-B2 Down Esc -> B2 Platform
  const inboundPath = [
    new THREE.Vector3(-8.5, 0.12, -1.3),
    new THREE.Vector3(1.6, 0.12, -1.1),
    new THREE.Vector3(1.6, 0.12, 0.35),
    new THREE.Vector3(1.0, 0.02, 0.35),   // Top of Street->B1 Down Escalator
    new THREE.Vector3(-4.6, -3.94, 0.35), // Bottom in B1
    new THREE.Vector3(-4.8, -3.94, 5.5),
    new THREE.Vector3(-1.4, -3.94, 5.01), // Approach turnstile #0
    new THREE.Vector3(0.4, -3.94, 5.01),  // Pass through turnstile
    new THREE.Vector3(1.3, -3.94, 2.65),
    new THREE.Vector3(1.8, -3.94, 2.65),  // Top of B1->B2 Down Escalator
    new THREE.Vector3(7.4, -7.94, 2.65),  // Bottom on B2 Platform
    new THREE.Vector3(7.8, -7.94, 5.6),
    new THREE.Vector3(4.5, -7.94, 6.4),
  ];

  // Second Inbound Path using a different turnstile (#3) for natural crowd spread
  const inboundPath2 = [
    new THREE.Vector3(2.2, 0.12, -6.5),
    new THREE.Vector3(2.1, 0.12, 0.35),
    new THREE.Vector3(1.0, 0.02, 0.35),
    new THREE.Vector3(-4.6, -3.94, 0.35),
    new THREE.Vector3(-4.2, -3.94, 8.07),
    new THREE.Vector3(-1.4, -3.94, 8.07), // Turnstile #3
    new THREE.Vector3(0.5, -3.94, 8.07),
    new THREE.Vector3(1.4, -3.94, 2.65),
    new THREE.Vector3(1.8, -3.94, 2.65),
    new THREE.Vector3(7.4, -7.94, 2.65),
    new THREE.Vector3(1.5, -7.94, 6.2),
    new THREE.Vector3(-4.2, -7.94, 6.3),
  ];

  // Outbound Multi-Layer Flow: B2 Platform -> B1-B2 Up Esc -> B1 Turnstile #2 -> Street Up Esc -> Nanjing Road Sidewalk
  const outboundPath = [
    new THREE.Vector3(-6.2, -7.94, 5.8),
    new THREE.Vector3(4.0, -7.94, 4.9),
    new THREE.Vector3(7.4, -7.94, 3.72),  // Bottom of B1->B2 Up Escalator
    new THREE.Vector3(1.8, -3.94, 3.72),  // Top in B1
    new THREE.Vector3(0.5, -3.94, 7.05),  // Approach turnstile #2
    new THREE.Vector3(-1.5, -3.94, 7.05), // Exit turnstile
    new THREE.Vector3(-4.6, -3.94, 1.38), // Bottom of Street Up Escalator
    new THREE.Vector3(1.0, 0.02, 1.38),   // Top at Street Pavilion
    new THREE.Vector3(2.1, 0.12, 1.4),
    new THREE.Vector3(1.6, 0.12, -2.2),
    new THREE.Vector3(-9.2, 0.12, -1.8),
  ];

  // Street sidewalk strollers (Nanjing East Rd)
  const sidewalkPath = [
    new THREE.Vector3(-11.2, 0.12, -1.6),
    new THREE.Vector3(-4.0, 0.12, -2.1),
    new THREE.Vector3(2.4, 0.12, -2.3),
    new THREE.Vector3(2.5, 0.12, -11.0),
  ];

  const addWalkersOnPath = (pts, count, speed, seedOffset = 0) => {
    for (let i = 0; i < count; i++) {
      const person = createPerson(i + seedOffset);
      simGroup.add(person.group);
      pathWalkers.push({
        ...person,
        pts,
        s: (i / count + 0.07 * seedOffset) % 1,
        speed: speed * (0.92 + ((i * 37) % 16) * 0.01),
        phase: i * 1.7,
        lastTurnstileTrigger: -10,
      });
    }
  };

  addWalkersOnPath(inboundPath, 10, 0.028, 0);
  addWalkersOnPath(inboundPath2, 8, 0.027, 4);
  addWalkersOnPath(outboundPath, 10, 0.029, 7);
  addWalkersOnPath(sidewalkPath, 8, 0.042, 2);

  // Crosswalk pedestrians (wait at curb during red, cross zebra stripes on green!)
  const crosswalkPeds = [];
  for (let i = 0; i < 6; i++) {
    const isWestCross = i < 3; // West crosswalk crosses Z (3.1 <-> 10.9) when NS is Green
    const p = createPerson(i + 11);
    simGroup.add(p.group);
    crosswalkPeds.push({
      ...p,
      isWestCross,
      laneOffset: (i % 3 - 1) * 0.34,
      dir: i % 2 === 0 ? 1 : -1,
      progress: i % 2 === 0 ? 0 : 1,
      phase: i * 2.1,
    });
  }

  // B2 Platform Boarding & Alighting Commuters (interact directly with Line 2 train doors!)
  const doorCentersX = [-7.45, -4.55, -1.45, 1.45, 4.55, 7.45];
  const boarders = [];
  doorCentersX.forEach((dx, idx) => {
    // 2 waiting passengers per door
    for (let k = 0; k < 2; k++) {
      const p = createPerson(idx * 2 + k + 3);
      simGroup.add(p.group);
      boarders.push({
        ...p,
        role: 'board',
        doorX: dx + (k === 0 ? -0.32 : 0.32),
        waitZ: 6.55 - k * 0.42,
        phase: idx + k * 1.3,
      });
    }
    // 1 alighting passenger per door
    const pa = createPerson(idx + 17);
    simGroup.add(pa.group);
    boarders.push({
      ...pa,
      role: 'alight',
      doorX: dx,
      phase: idx * 1.9,
    });
  });

  // =========================================================================
  // MAIN SIMULATION UPDATE LOOP (100% seamless continuous time t)
  // =========================================================================
  let elapsed = 0;

  function update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    elapsed += clampedDt;

    // --- A. TRAFFIC LIGHTS (20s seamless cycle) ---
    const tCycle = elapsed % 20.0;
    const ewState = tCycle < 8.0 ? 'green' : tCycle < 10.0 ? 'yellow' : 'red';
    const nsState = tCycle < 10.0 ? 'red' : tCycle < 18.0 ? 'green' : 'yellow';

    const tm = street.trafficMaterials;
    tm.ewRed.color.setHex(ewState === 'red' ? 0xff2b2b : 0x300909);
    tm.ewYellow.color.setHex(ewState === 'yellow' ? 0xffc824 : 0x302406);
    tm.ewGreen.color.setHex(ewState === 'green' ? 0x22ff66 : 0x093016);
    tm.nsRed.color.setHex(nsState === 'red' ? 0xff2b2b : 0x300909);
    tm.nsYellow.color.setHex(nsState === 'yellow' ? 0xffc824 : 0x302406);
    tm.nsGreen.color.setHex(nsState === 'green' ? 0x22ff66 : 0x093016);

    // Pedestrian walk signals
    tm.pedEw.color.setHex(ewState === 'green' ? 0x22ff66 : 0xff2b2b);
    tm.pedNs.color.setHex(nsState === 'green' ? 0x22ff66 : 0xff2b2b);

    // --- B. STREET VEHICLES WITH BRAKING & QUEUING ---
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      const signal = v.phaseGroup === 'ew' ? ewState : nsState;
      let targetSpeed = v.maxSpeed;

      // Check red/yellow stop line ahead
      if (signal !== 'green') {
        const distToStop = (v.stopLine - v.pos) * v.dir - v.length * 0.5;
        if (distToStop > -0.2 && distToStop < 4.5) {
          targetSpeed = Math.min(targetSpeed, Math.max(0, (distToStop - 0.15) * 1.1));
        }
      }

      // Check vehicle ahead in same lane for safe queuing
      for (let j = 0; j < vehicles.length; j++) {
        if (i === j) continue;
        const other = vehicles[j];
        if (other.axis === v.axis && other.dir === v.dir && Math.abs(other.laneCoord - v.laneCoord) < 0.3) {
          let gap = (other.pos - v.pos) * v.dir;
          if (gap < -13) gap += 26;
          if (gap > 0) {
            const clearGap = gap - (v.length * 0.5 + other.length * 0.5);
            if (clearGap < 2.6) {
              targetSpeed = Math.min(targetSpeed, Math.max(0, (clearGap - 0.65) * 1.4));
            }
          }
        }
      }

      // Smooth acceleration / deceleration
      const accel = targetSpeed < v.speed ? 6.5 : 3.2;
      v.speed += (targetSpeed - v.speed) * Math.min(1, clampedDt * accel);
      v.pos += v.dir * v.speed * clampedDt;

      // Seamless wrap around [-13, +13] (hidden by diorama clip planes outside [-12, +12])
      if (v.pos > 13.0) v.pos -= 26.0;
      if (v.pos < -13.0) v.pos += 26.0;

      if (v.axis === 'x') {
        v.group.position.set(v.pos, 0.02, v.laneCoord);
      } else {
        v.group.position.set(v.laneCoord, 0.02, v.pos);
      }

      // Brighten brake lights when slowing or stopped!
      const braking = v.speed < v.maxSpeed * 0.45;
      v.brakeMat.color.setHex(braking ? 0xff2424 : 0x8f1111);
    }

    // --- C. ESCALATOR STEP ANIMATION ---
    underground.escalators.forEach((esc) => {
      const dx = esc.xBot - esc.xTop;
      const dy = esc.yBot - esc.yTop;
      esc.steps.forEach((st) => {
        let u = (st.offset + (esc.dir === 'down' ? 1 : -1) * elapsed * esc.speed) % 1;
        if (u < 0) u += 1;
        st.mesh.position.set(esc.xTop + dx * u, esc.yTop + dy * u, esc.z);
      });
    });

    // --- D. LINE 2 TRAIN (22s seamless arrival -> doors -> boarding -> departure) ---
    const l2T = elapsed % 22.0;
    let trainX = -22.5;
    let doorOpenAmt = 0;

    if (l2T < 5.2) {
      // Arriving from left tunnel & braking smoothly to X = 0
      const u = easeOutCubic(l2T / 5.2);
      trainX = -22.5 + u * 22.5;
    } else if (l2T < 6.0) {
      trainX = 0;
      doorOpenAmt = easeInOutCubic((l2T - 5.2) / 0.8);
    } else if (l2T < 12.2) {
      trainX = 0;
      doorOpenAmt = 1.0;
    } else if (l2T < 13.0) {
      trainX = 0;
      doorOpenAmt = 1.0 - easeInOutCubic((l2T - 12.2) / 0.8);
    } else if (l2T < 18.2) {
      // Accelerating smoothly into right tunnel
      const u = easeInCubic((l2T - 13.0) / 5.2);
      trainX = u * 23.0;
    } else {
      trainX = -22.5;
    }

    line2Train.group.position.x = trainX;

    // Synchronize both Train Doors & Platform Screen Doors (屏蔽门)
    line2Train.doors.forEach((d) => {
      d.leftLeaf.position.x = d.baseLeftX - d.openOffset * doorOpenAmt;
      d.rightLeaf.position.x = d.baseRightX + d.openOffset * doorOpenAmt;
    });
    underground.psdDoors.forEach((d) => {
      d.leftMesh.position.x = d.baseLeftX - d.openOffset * doorOpenAmt;
      d.rightMesh.position.x = d.baseRightX + d.openOffset * doorOpenAmt;
    });

    // --- E. LINE 10 DEEP CROSS-TUNNEL TRAIN (13s continuous loop along Z) ---
    const l10T = ((elapsed + 4.5) % 13.0) / 13.0;
    const l10Z = -24.0 + l10T * 48.0;
    line10Train.group.position.z = l10Z;

    // --- F. MULTI-LAYER FLOWING COMMUTERS + TURNSTILE TRIGGERS ---
    pathWalkers.forEach((w) => {
      w.s = (w.s + w.speed * clampedDt) % 1.0;
      const { pos, dir, onSlope } = samplePath(w.pts, w.s);
      w.group.position.copy(pos);
      if (Math.hypot(dir.x, dir.z) > 0.01) {
        w.group.rotation.y = Math.atan2(dir.x, dir.z);
      }

      // Walk leg stride only when on flat floor (stand still on moving escalator!)
      const swing = onSlope ? 0 : Math.sin(elapsed * 7.5 + w.phase) * 0.42;
      w.legL.rotation.x = swing;
      w.legR.rotation.x = -swing;

      // Trigger nearby B1 turnstile gate green flash & wing open
      if (Math.abs(pos.y - (-3.94)) < 0.25 && Math.abs(pos.x - (-0.6)) < 0.55) {
        underground.turnstiles.forEach((ts) => {
          if (Math.abs(pos.z - ts.z) < 0.55) {
            ts.pulseTimer = 0.65;
          }
        });
      }
    });

    // Update turnstile LED & wing flap animations
    underground.turnstiles.forEach((ts) => {
      if (ts.pulseTimer > 0) {
        ts.pulseTimer = Math.max(0, ts.pulseTimer - clampedDt);
        ts.ledMat.color.setHex(0x4ade80);
        ts.wing.scale.z = 0.15;
      } else {
        ts.ledMat.color.setHex(0x16a34a);
        ts.wing.scale.z = 1.0;
      }
    });

    // --- G. CROSSWALK PEDESTRIANS ---
    crosswalkPeds.forEach((cp) => {
      const canCross = cp.isWestCross ? nsState === 'green' : ewState === 'green';
      const crossing = cp.progress > 0.02 && cp.progress < 0.98;
      let moving = false;

      if (canCross || crossing) {
        cp.progress += cp.dir * 0.24 * clampedDt;
        moving = true;
        if (cp.progress >= 1.0) {
          cp.progress = 1.0;
          cp.dir = -1;
        } else if (cp.progress <= 0.0) {
          cp.progress = 0.0;
          cp.dir = 1;
        }
      }

      if (cp.isWestCross) {
        const z = 3.05 + cp.progress * 7.85;
        cp.group.position.set(2.65 + cp.laneOffset, 0.12, z);
        cp.group.rotation.y = cp.dir > 0 ? 0 : Math.PI;
      } else {
        const x = 3.05 + cp.progress * 7.85;
        cp.group.position.set(x, 0.12, 2.65 + cp.laneOffset);
        cp.group.rotation.y = cp.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      }

      const swing = moving ? Math.sin(elapsed * 8.0 + cp.phase) * 0.45 : 0;
      cp.legL.rotation.x = swing;
      cp.legR.rotation.x = -swing;
    });

    // --- H. B2 PLATFORM BOARDING & ALIGHTING PASSENGERS ---
    boarders.forEach((b) => {
      if (b.role === 'board') {
        if (l2T >= 6.4 && l2T < 11.6) {
          // Walk smoothly through open PSD into the Line 2 train!
          const u = Math.min(1, (l2T - 6.4) / 2.2);
          const z = b.waitZ + u * (9.1 - b.waitZ);
          b.group.position.set(b.doorX, -7.94, z);
          b.group.rotation.y = 0;
          b.group.visible = u < 0.95;
          const swing = Math.sin(elapsed * 8.5 + b.phase) * 0.45;
          b.legL.rotation.x = swing;
          b.legR.rotation.x = -swing;
        } else if (l2T >= 11.6 && l2T < 16.0) {
          // Inside departing train (hidden until next wave walks up)
          b.group.visible = false;
        } else {
          // Walk up to platform screen door queue & wait for next train
          const u = l2T >= 16.0 ? Math.min(1, (l2T - 16.0) / 3.0) : 1.0;
          const z = 4.2 + u * (b.waitZ - 4.2);
          b.group.position.set(b.doorX, -7.94, z);
          b.group.rotation.y = 0;
          b.group.visible = true;
          const moving = u < 0.99;
          const swing = moving ? Math.sin(elapsed * 7.5 + b.phase) * 0.4 : 0;
          b.legL.rotation.x = swing;
          b.legR.rotation.x = -swing;
        }
      } else {
        // Alighting passengers step out of train when doors open, then stroll toward up-escalator
        if (l2T >= 6.0 && l2T < 14.5) {
          const u = (l2T - 6.0) / 8.5;
          b.group.visible = true;
          if (u < 0.25) {
            const sub = u / 0.25;
            b.group.position.set(b.doorX, -7.94, 8.9 - sub * 3.1);
            b.group.rotation.y = Math.PI;
          } else {
            const sub = (u - 0.25) / 0.75;
            const x = b.doorX + (7.2 - b.doorX) * sub;
            const z = 5.8 + (3.8 - 5.8) * sub;
            b.group.position.set(x, -7.94, z);
            b.group.rotation.y = Math.atan2(7.2 - b.doorX, 3.8 - 5.8);
          }
          const swing = Math.sin(elapsed * 8.0 + b.phase) * 0.45;
          b.legL.rotation.x = swing;
          b.legR.rotation.x = -swing;
        } else {
          b.group.visible = false;
        }
      }
    });
  }

  return { group: simGroup, update };
}
