import * as THREE from 'three';
import {
  createStationFloorTexture,
  createConcreteTexture,
  createSignTexture,
} from './textures.js';

/**
 * Helper to create an animated escalator connecting (xTop, yTop) to (xBot, yBot) at a given z
 * dir = 'down' or 'up'
 */
function createEscalator({ xTop, yTop, xBot, yBot, z, width = 0.86, dir = 'down', stepCount = 22 }) {
  const group = new THREE.Group();

  const dx = xBot - xTop;
  const dy = yBot - yTop;
  const horizLen = Math.abs(dx);
  const vertLen = Math.abs(dy);
  const slopeLen = Math.hypot(horizLen, vertLen);
  const angle = Math.atan2(dy, dx); // angle in XY plane

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x8f9aa8,
    roughness: 0.32,
    metalness: 0.78,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x2a313b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const stepMat = new THREE.MeshStandardMaterial({
    color: 0x454e59,
    roughness: 0.5,
    metalness: 0.6,
  });
  const yellowTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf4c531,
    emissive: 0x6b5005,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbce2ff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  const ledStripMat = new THREE.MeshBasicMaterial({
    color: dir === 'down' ? 0x5eead4 : 0x7dd3fc,
  });

  // Truss chassis box tilted along slope
  const cx = (xTop + xBot) * 0.5;
  const cy = (yTop + yBot) * 0.5;
  const truss = new THREE.Mesh(
    new THREE.BoxGeometry(slopeLen + 0.3, 0.36, width + 0.16),
    darkMetalMat
  );
  truss.position.set(cx, cy - 0.24, z);
  truss.rotation.z = angle;
  group.add(truss);

  // Side glass balustrades & black rubber handrails
  [-1, 1].forEach((side) => {
    const sz = z + side * (width * 0.5 + 0.04);

    // Side skirt
    const skirt = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen + 0.2, 0.22, 0.06),
      metalMat
    );
    skirt.position.set(cx, cy + 0.04, sz);
    skirt.rotation.z = angle;
    group.add(skirt);

    // Glass panel
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen + 0.1, 0.72, 0.03),
      glassMat
    );
    glass.position.set(cx, cy + 0.48, sz);
    glass.rotation.z = angle;
    group.add(glass);

    // Black handrail
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen + 0.3, 0.07, 0.08),
      darkMetalMat
    );
    rail.position.set(cx, cy + 0.86, sz);
    rail.rotation.z = angle;
    group.add(rail);

    // Subtle glowing under-handrail LED line
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(slopeLen, 0.025, 0.02),
      ledStripMat
    );
    led.position.set(cx, cy + 0.17, z + side * (width * 0.49));
    led.rotation.z = angle;
    group.add(led);
  });

  // Top & bottom metal landing plates
  const plateTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, width + 0.14), metalMat);
  plateTop.position.set(xTop, yTop - 0.02, z);
  group.add(plateTop);

  const plateBot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, width + 0.14), metalMat);
  plateBot.position.set(xBot, yBot - 0.02, z);
  group.add(plateBot);

  // Animated individual steps (remain horizontal while moving along slope!)
  const steps = [];
  const stepW = horizLen / stepCount;
  const stepH = vertLen / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const sGroup = new THREE.Group();
    const tread = new THREE.Mesh(
      new THREE.BoxGeometry(stepW * 1.15, stepH * 0.95, width - 0.06),
      stepMat
    );
    sGroup.add(tread);

    // Yellow safety demarcation strip on each step
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(stepW * 1.16, 0.025, 0.045),
      yellowTrimMat
    );
    trim.position.set(0, stepH * 0.48, (width - 0.12) * 0.48);
    sGroup.add(trim);

    const trim2 = trim.clone();
    trim2.position.z = -(width - 0.12) * 0.48;
    sGroup.add(trim2);

    group.add(sGroup);
    steps.push({ mesh: sGroup, offset: i / stepCount });
  }

  return {
    group,
    data: {
      steps,
      xTop,
      yTop,
      xBot,
      yBot,
      z,
      dir,
      speed: 0.14, // cycles per second
    },
  };
}

/**
 * Static concrete staircase with yellow safety nosings
 */
function createStaircase({ xTop, yTop, xBot, yBot, z, width = 0.85, count = 18 }) {
  const group = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x9aa4b0,
    roughness: 0.72,
    metalness: 0.1,
  });
  const nosingMat = new THREE.MeshStandardMaterial({
    color: 0xe6b822,
    roughness: 0.5,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xb6c0cc,
    roughness: 0.28,
    metalness: 0.82,
  });

  const dx = xBot - xTop;
  const dy = yBot - yTop;
  const stepW = Math.abs(dx) / count;
  const stepH = Math.abs(dy) / count;

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = xTop + dx * t;
    const y = yTop + dy * t;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stepW * 1.05, stepH * 1.4, width),
      concreteMat
    );
    step.position.set(x, y - stepH * 0.2, z);
    step.receiveShadow = true;
    group.add(step);

    const nosing = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.02, width - 0.04),
      nosingMat
    );
    nosing.position.set(x + Math.sign(dx) * stepW * 0.45, y + stepH * 0.5, z);
    group.add(nosing);
  }

  // Handrail along outer edge
  const slopeLen = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, slopeLen, 8), railMat);
  rail.position.set((xTop + xBot) * 0.5, (yTop + yBot) * 0.5 + 0.75, z + width * 0.48);
  rail.rotation.z = angle + Math.PI / 2;
  group.add(rail);

  return group;
}

export function buildUnderground() {
  const group = new THREE.Group();
  group.name = 'UndergroundStation';

  const escalators = [];
  const turnstiles = [];
  const psdDoors = [];

  const floorTex = createStationFloorTexture({ warningStrip: false });
  const platformFloorTex = createStationFloorTexture({ warningStrip: true });
  const tunnelConcreteTex = createConcreteTexture('#58606a', true);

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.44,
    metalness: 0.08,
  });
  const platformFloorMat = new THREE.MeshStandardMaterial({
    map: platformFloorTex,
    roughness: 0.42,
    metalness: 0.1,
  });
  const wallTileMat = new THREE.MeshStandardMaterial({
    color: 0xd9e3ee,
    roughness: 0.35,
    metalness: 0.08,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    color: 0xc2d0de,
    roughness: 0.55,
    metalness: 0.15,
  });
  const brushedSteelMat = new THREE.MeshStandardMaterial({
    color: 0xaab6c4,
    roughness: 0.28,
    metalness: 0.82,
  });
  const coolLedMat = new THREE.MeshBasicMaterial({
    color: 0xe3f3ff,
  });
  const line2GreenMat = new THREE.MeshStandardMaterial({
    color: 0x8cc220,
    emissive: 0x3a5409,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const line10PurpleMat = new THREE.MeshStandardMaterial({
    color: 0xc5a3d4,
    emissive: 0x4b2f59,
    emissiveIntensity: 0.4,
    roughness: 0.35,
  });
  const railSteelMat = new THREE.MeshStandardMaterial({
    color: 0x8d96a2,
    roughness: 0.35,
    metalness: 0.88,
  });
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    roughness: 0.85,
  });

  // =========================================================================
  // LEVEL B1: CONCOURSE & TICKET HALL (Y = -4.0 to -0.7)
  // =========================================================================
  const b1 = new THREE.Group();
  b1.name = 'B1_Concourse';
  group.add(b1);

  // B1 Floor (leaving opening for B1->B2 escalator at X in [1.6..7.6], Z in [2.0..4.4])
  const addB1Floor = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), floorMat);
    m.position.set(x, -3.97, z);
    m.receiveShadow = true;
    b1.add(m);
  };
  addB1Floor(12.4, 13.3, -4.6, 5.15); // left of opening
  addB1Floor(3.2, 13.3, 9.2, 5.15);   // right of opening
  addB1Floor(6.0, 3.5, 4.6, 0.25);    // behind opening
  addB1Floor(6.0, 7.4, 4.6, 8.1);     // in front of opening

  // B1 Back Wall (Z = -1.48)
  const b1BackWall = new THREE.Mesh(new THREE.BoxGeometry(21.6, 3.3, 0.14), wallTileMat);
  b1BackWall.position.set(0, -2.35, -1.45);
  b1BackWall.receiveShadow = true;
  b1.add(b1BackWall);

  // Accent horizontal Metro stripes along B1 back wall (Line 2 green + Line 10 lavender)
  const b1Stripe2 = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.18, 0.04), line2GreenMat);
  b1Stripe2.position.set(0, -1.25, -1.36);
  b1.add(b1Stripe2);
  const b1Stripe10 = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.12, 0.04), line10PurpleMat);
  b1Stripe10.position.set(0, -1.43, -1.36);
  b1.add(b1Stripe10);

  // B1 Ceiling soffit & cool-white LED linear light troughs
  for (let z of [0.8, 4.8, 8.8]) {
    const trough = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.08, 0.34), coolLedMat);
    trough.position.set(0, -0.74, z);
    b1.add(trough);
  }

  // Structural columns in B1
  const colPositions = [
    [-7.4, 5.2], [-7.4, 9.6],
    [-2.4, 5.2], [-2.4, 9.6],
    [3.8, 7.8], [8.8, 7.8],
  ];
  colPositions.forEach(([cx, cz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.56, 3.3, 0.56), brushedSteelMat);
    col.position.set(cx, -2.35, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    b1.add(col);

    // Green Line 2 accent band around column
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.14, 0.59), line2GreenMat);
    band.position.set(cx, -1.45, cz);
    b1.add(band);
  });

  // Hanging Illuminated Directional Signs in B1
  const b1SignTex1 = createSignTexture({
    width: 512,
    height: 112,
    bg: '#101b2e',
    text: '2号线 10号线 站台',
    subtext: 'Line 2 / Line 10 Platforms  →',
    color: '#ffffff',
    subColor: '#a8d5ff',
    fontSize: 40,
    subFontSize: 22,
    lineBadges: [
      { text: '2', bg: '#8cc220', fg: '#0d1504' },
      { text: '10', bg: '#c5a3d4', fg: '#1c0f24' },
    ],
  });
  const b1SignMat1 = new THREE.MeshBasicMaterial({ map: b1SignTex1 });
  const b1Sign1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.72, 0.12), [
    brushedSteelMat, brushedSteelMat, brushedSteelMat, brushedSteelMat, b1SignMat1, b1SignMat1,
  ]);
  b1Sign1.position.set(1.2, -1.25, 6.2);
  b1.add(b1Sign1);

  const b1SignTex2 = createSignTexture({
    width: 512,
    height: 112,
    bg: '#101b2e',
    text: '自助售票 · 进站闸机',
    subtext: 'Tickets & Entrance Gates',
    color: '#ffffff',
    subColor: '#a8d5ff',
    fontSize: 38,
    subFontSize: 22,
    badge: { text: 'M', bg: '#e3262e', fg: '#fff' },
  });
  const b1SignMat2 = new THREE.MeshBasicMaterial({ map: b1SignTex2 });
  const b1Sign2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.68, 0.12), [
    brushedSteelMat, brushedSteelMat, brushedSteelMat, brushedSteelMat, b1SignMat2, b1SignMat2,
  ]);
  b1Sign2.position.set(-5.8, -1.25, 3.6);
  b1.add(b1Sign2);

  // Ticket Vending Machines (5 units along B1 back wall)
  const tvmBodyMat = new THREE.MeshStandardMaterial({ color: 0x265c96, roughness: 0.38, metalness: 0.45 });
  const tvmScreenMat = new THREE.MeshBasicMaterial({ color: 0x7fd4ff });
  for (let i = 0; i < 5; i++) {
    const tx = -9.4 + i * 0.95;
    const tvm = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.85, 0.55), tvmBodyMat);
    body.position.y = 0.925;
    body.castShadow = true;
    tvm.add(body);

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.42), tvmScreenMat);
    screen.position.set(0, 1.28, 0.285);
    tvm.add(screen);

    const header = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.22), line2GreenMat);
    header.position.set(0, 1.68, 0.285);
    tvm.add(header);

    tvm.position.set(tx, -3.94, -1.05);
    b1.add(tvm);
  }

  // Staffed Service Center Booth (服务中心)
  const booth = new THREE.Group();
  const boothBase = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.95, 20), brushedSteelMat);
  boothBase.position.y = 0.475;
  booth.add(boothBase);
  const boothGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(1.0, 1.0, 1.25, 20, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xcbeeff, transparent: true, opacity: 0.35, roughness: 0.1 })
  );
  boothGlass.position.y = 1.55;
  booth.add(boothGlass);
  const boothRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.22, 20), tvmBodyMat);
  boothRoof.position.y = 2.28;
  booth.add(boothRoof);
  booth.position.set(-8.6, -3.94, 6.2);
  b1.add(booth);

  // Row of 6 Turnstile Gates (闸机) along X = -0.6, Z = 4.6 .. 10.6
  const gateBodyMat = new THREE.MeshStandardMaterial({ color: 0xbac4d0, roughness: 0.28, metalness: 0.8 });
  const gateWingMat = new THREE.MeshPhysicalMaterial({
    color: 0xe3262e,
    transparent: true,
    opacity: 0.65,
    roughness: 0.2,
  });

  for (let i = 0; i < 7; i++) {
    const gz = 4.5 + i * 1.02;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.96, 0.26), gateBodyMat);
    housing.position.set(-0.6, -3.46, gz);
    housing.castShadow = true;
    b1.add(housing);

    // Card tap pad on top
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.03, 0.18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    pad.position.set(-0.98, -2.97, gz);
    b1.add(pad);

    // Turnstile passage between housing i and i+1
    if (i < 6) {
      const passageZ = gz + 0.51;
      const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.16), ledMat);
      led.position.set(-1.24, -3.35, gz);
      b1.add(led);

      // Retractable red wing flap
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.36), gateWingMat);
      wing.position.set(-0.6, -3.45, passageZ);
      b1.add(wing);

      turnstiles.push({
        x: -0.6,
        z: passageZ,
        ledMat,
        wing,
        pulseTimer: 0,
      });
    }
  }

  // Glass railing separating unpaid & paid B1 zones (Z = 0.0..4.4 at X = -0.6)
  const dividerGlass = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 1.05, 4.3),
    new THREE.MeshPhysicalMaterial({ color: 0xbbe4ff, transparent: true, opacity: 0.28, roughness: 0.1 })
  );
  dividerGlass.position.set(-0.6, -3.4, 2.25);
  b1.add(dividerGlass);

  // --- Street-to-B1 Escalators & Stairs (X = +1.0, Y = 0 -> X = -4.6, Y = -4.0) ---
  const escStreetDown = createEscalator({
    xTop: 1.0, yTop: 0.0, xBot: -4.6, yBot: -3.96, z: 0.35, width: 0.86, dir: 'down',
  });
  group.add(escStreetDown.group);
  escalators.push(escStreetDown.data);

  const escStreetUp = createEscalator({
    xTop: 1.0, yTop: 0.0, xBot: -4.6, yBot: -3.96, z: 1.38, width: 0.86, dir: 'up',
  });
  group.add(escStreetUp.group);
  escalators.push(escStreetUp.data);

  const stairsStreet = createStaircase({
    xTop: 1.0, yTop: 0.0, xBot: -4.6, yBot: -3.96, z: 2.38, width: 0.82, count: 18,
  });
  group.add(stairsStreet);

  // --- B1-to-B2 Escalators (X = +1.8, Y = -4.0 -> X = +7.4, Y = -8.0) ---
  const escB1Down = createEscalator({
    xTop: 1.8, yTop: -3.96, xBot: 7.4, yBot: -7.96, z: 2.65, width: 0.86, dir: 'down',
  });
  group.add(escB1Down.group);
  escalators.push(escB1Down.data);

  const escB1Up = createEscalator({
    xTop: 1.8, yTop: -3.96, xBot: 7.4, yBot: -7.96, z: 3.72, width: 0.86, dir: 'up',
  });
  group.add(escB1Up.group);
  escalators.push(escB1Up.data);

  // Glass safety guardrail around the B1 escalator opening
  const guardMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2e6ff,
    transparent: true,
    opacity: 0.3,
    roughness: 0.1,
  });
  const gFront = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.9, 0.05), guardMat);
  gFront.position.set(4.65, -3.5, 4.35);
  b1.add(gFront);
  const gBack = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.9, 0.05), guardMat);
  gBack.position.set(4.65, -3.5, 2.02);
  b1.add(gBack);

  // =========================================================================
  // LEVEL B2: LINE 2 PLATFORM & TRACK (Y = -8.0 to -4.4)
  // =========================================================================
  const b2 = new THREE.Group();
  b2.name = 'B2_Line2Platform';
  group.add(b2);

  // Island Platform deck (Z = 0.5 to 7.45)
  const platMesh = new THREE.Mesh(new THREE.BoxGeometry(21.6, 0.12, 6.95), platformFloorMat);
  platMesh.position.set(0, -8.02, 3.975);
  platMesh.receiveShadow = true;
  b2.add(platMesh);

  // B2 Back Wall (Z = 0.45)
  const b2Wall = new THREE.Mesh(new THREE.BoxGeometry(21.6, 3.6, 0.16), wallTileMat);
  b2Wall.position.set(0, -6.2, 0.45);
  b2Wall.receiveShadow = true;
  b2.add(b2Wall);

  // Iconic Line 2 Green Ribbon along B2 Back Wall
  const b2GreenRibbon = new THREE.Mesh(new THREE.BoxGeometry(21.4, 0.28, 0.04), line2GreenMat);
  b2GreenRibbon.position.set(0, -5.55, 0.56);
  b2.add(b2GreenRibbon);

  // Station Name Illuminated Sign Boards on B2 Back Wall
  const stationWallTex = createSignTexture({
    width: 640,
    height: 160,
    bg: '#f2f6fa',
    border: '#8cc220',
    text: '南京东路',
    subtext: 'East Nanjing Road   ·   Line 2',
    color: '#111827',
    subColor: '#374151',
    fontSize: 66,
    subFontSize: 24,
    lineBadges: [{ text: '2', bg: '#8cc220', fg: '#0e1704' }],
  });
  const stationWallMat = new THREE.MeshBasicMaterial({ map: stationWallTex });
  [-5.2, 2.6].forEach((sx) => {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), stationWallMat);
    board.position.set(sx, -6.15, 0.57);
    b2.add(board);
  });

  // B2 Platform Benches
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x485463, roughness: 0.4, metalness: 0.6 });
  [-6.8, -1.6].forEach((bx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.55), benchMat);
    bench.position.set(bx, -7.75, 2.2);
    bench.castShadow = true;
    b2.add(bench);
  });

  // B2 Ceiling cool LED light strips
  for (let z of [2.2, 5.8, 9.2]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.08, 0.3), coolLedMat);
    strip.position.set(0, -4.46, z);
    b2.add(strip);
  }

  // Hanging Next-Train LED Display on B2
  const nextTrainTex = createSignTexture({
    width: 512,
    height: 112,
    bg: '#090e17',
    border: '#8cc220',
    text: '2号线  浦东国际机场',
    subtext: 'Next Train: Arriving  ·  即将进站',
    color: '#facc15',
    subColor: '#86efac',
    fontSize: 36,
    subFontSize: 22,
  });
  const nextTrainDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.62, 0.14),
    [
      brushedSteelMat, brushedSteelMat, brushedSteelMat, brushedSteelMat,
      new THREE.MeshBasicMaterial({ map: nextTrainTex }),
      new THREE.MeshBasicMaterial({ map: nextTrainTex }),
    ]
  );
  nextTrainDisplay.position.set(-2.5, -5.05, 5.9);
  b2.add(nextTrainDisplay);

  // --- Platform Screen Doors (屏蔽门) along Z = 7.42 ---
  // Header beam with Line 2 green fascia
  const psdHeader = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.48, 0.24), brushedSteelMat);
  psdHeader.position.set(0, -5.3, 7.42);
  b2.add(psdHeader);
  const psdGreenStrip = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.16, 0.26), line2GreenMat);
  psdGreenStrip.position.set(0, -5.3, 7.42);
  b2.add(psdGreenStrip);

  const psdGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd0ecff,
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.1,
  });

  // 6 pairs of sliding screen doors aligned with 3-car train doors:
  // Car centers when stopped at X=0: [-6.0, 0.0, +6.0]; doors at +/- 1.45 from each car center
  const doorCentersX = [-7.45, -4.55, -1.45, 1.45, 4.55, 7.45];

  // Fixed mullion posts & fixed glass panels between doors
  const mullionXs = [-10.2, -8.5, -6.0, -3.5, -2.5, 0.0, 2.5, 3.5, 6.0, 8.5, 10.2];
  mullionXs.forEach((mx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.52, 0.14), brushedSteelMat);
    post.position.set(mx, -6.72, 7.42);
    b2.add(post);
  });

  // Fixed glass sections outside door apertures
  const fixedSpans = [
    [-10.2, -8.1], [-6.8, -5.2], [-3.9, -2.1], [-0.8, 0.8], [2.1, 3.9], [5.2, 6.8], [8.1, 10.2],
  ];
  fixedSpans.forEach(([x1, x2]) => {
    const w = x2 - x1;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 2.42, 0.05), psdGlassMat);
    panel.position.set((x1 + x2) * 0.5, -6.74, 7.42);
    b2.add(panel);
  });

  // Animated sliding glass door pairs
  doorCentersX.forEach((dx) => {
    const leafW = 0.62;
    const leftLeaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, 2.38, 0.06), psdGlassMat);
    leftLeaf.position.set(dx - leafW * 0.5, -6.76, 7.46);
    // Thin green safety bar on door
    const lBar = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.9, 0.06, 0.07), line2GreenMat);
    lBar.position.y = -0.1;
    leftLeaf.add(lBar);
    b2.add(leftLeaf);

    const rightLeaf = new THREE.Mesh(new THREE.BoxGeometry(leafW, 2.38, 0.06), psdGlassMat);
    rightLeaf.position.set(dx + leafW * 0.5, -6.76, 7.46);
    const rBar = new THREE.Mesh(new THREE.BoxGeometry(leafW * 0.9, 0.06, 0.07), line2GreenMat);
    rBar.position.y = -0.1;
    rightLeaf.add(rBar);
    b2.add(rightLeaf);

    psdDoors.push({
      leftMesh: leftLeaf,
      rightMesh: rightLeaf,
      baseLeftX: dx - leafW * 0.5,
      baseRightX: dx + leafW * 0.5,
      openOffset: 0.56,
    });
  });

  // --- Line 2 Trackbed & Rails along X (Z = 7.6 to 11.2, rail center Z = 9.35) ---
  const trackPitMat = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.9 });
  const trackBed = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.16, 3.8), trackPitMat);
  trackBed.position.set(0, -8.12, 9.4);
  trackBed.receiveShadow = true;
  b2.add(trackBed);

  // Steel rails
  [-0.72, 0.72].forEach((dz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.1, 0.08), railSteelMat);
    rail.position.set(0, -8.0, 9.35 + dz);
    b2.add(rail);
  });

  // Concrete sleepers
  for (let x = -11.5; x <= 11.5; x += 0.72) {
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 2.2), sleeperMat);
    sleeper.position.set(x, -8.06, 9.35);
    b2.add(sleeper);
  }

  // Dark tunnel mouth voids at X = -11.98 and X = +11.98
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x030508 });
  [-11.96, 11.96].forEach((tx) => {
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.3), voidMat);
    portal.position.set(tx, -6.45, 9.35);
    portal.rotation.y = tx < 0 ? Math.PI / 2 : -Math.PI / 2;
    b2.add(portal);
  });

  // Tunnel signal light (green/red) at right tunnel entrance
  const sigGreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  sigGreen.position.set(11.1, -5.6, 8.1);
  b2.add(sigGreen);

  // =========================================================================
  // LEVEL B3: LINE 10 DEEP CROSS-TUNNEL (Perpendicular along Z at X = +8.3, Y = -10.85)
  // =========================================================================
  const b3 = new THREE.Group();
  b3.name = 'B3_Line10Tunnel';
  group.add(b3);

  const tunnelX = 8.3;
  const tunnelY = -10.85;
  const tunnelR = 2.15;

  const tunnelWallMat = new THREE.MeshStandardMaterial({
    map: tunnelConcreteTex,
    roughness: 0.78,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  // Curved circular shield tunnel shell: covers left (-X) and top (+Y), cleanly sliced open on +X right face!
  // In CylinderGeometry (axis Y): angle theta=0 is +Z, theta=PI/2 is +X, theta=PI is -Z, theta=3PI/2 is -X.
  // After rotation.x = +PI/2: local +Z -> world -Y, local -Z -> world +Y, local +X -> world +X, local -X -> world -X.
  // So world +Y (top) is theta=PI, world -X (left) is theta=3PI/2, world -Y (bottom) is theta=2PI.
  // Therefore thetaStart = 0.88*PI, thetaLength = 1.15*PI cleanly arches over top-right -> top -> left -> bottom!
  const shellGeom = new THREE.CylinderGeometry(
    tunnelR,
    tunnelR,
    23.9,
    28,
    1,
    true,
    Math.PI * 0.88,
    Math.PI * 1.15
  );
  const shellMesh = new THREE.Mesh(shellGeom, tunnelWallMat);
  shellMesh.rotation.x = Math.PI / 2;
  shellMesh.position.set(tunnelX, tunnelY, 0);
  shellMesh.receiveShadow = true;
  b3.add(shellMesh);

  // Concrete ribbed lining rings (盾构管片环) matching the exact same left-and-top cutaway arc
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x4b535e,
    roughness: 0.72,
    metalness: 0.15,
  });
  for (let z = -11.4; z <= 11.4; z += 1.2) {
    // TorusGeometry in XY plane: angle 0 is +X, PI/2 is +Y, PI is -X, 3PI/2 is -Y
    // Arch from +68° (top-right) through +90° (top) and +180° (left) to +275° (bottom)
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(tunnelR - 0.06, 0.08, 8, 24, Math.PI * 1.15),
      ringMat
    );
    ring.position.set(tunnelX, tunnelY, z);
    ring.rotation.z = Math.PI * 0.38;
    b3.add(ring);
  }

  // Flat concrete trackbed inside the bottom of the circular B3 tunnel
  const b3Bed = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.38, 23.9), trackPitMat);
  b3Bed.position.set(tunnelX + 0.15, tunnelY - 1.72, 0);
  b3Bed.receiveShadow = true;
  b3.add(b3Bed);

  // Line 10 Steel Rails along Z
  [-0.72, 0.72].forEach((dx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 23.9), railSteelMat);
    rail.position.set(tunnelX + dx, tunnelY - 1.48, 0);
    b3.add(rail);
  });
  for (let z = -11.5; z <= 11.5; z += 0.75) {
    const sl = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.24), sleeperMat);
    sl.position.set(tunnelX, tunnelY - 1.54, z);
    b3.add(sl);
  }

  // Line 10 lavender cable conduit + low warm amber tunnel guide lights along inner curved wall
  const b3Stripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 23.6), line10PurpleMat);
  b3Stripe.position.set(tunnelX - tunnelR + 0.22, tunnelY + 0.15, 0);
  b3.add(b3Stripe);

  const guideLightMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  for (let z = -10; z <= 10; z += 2.5) {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.28), guideLightMat);
    bulb.position.set(tunnelX - tunnelR + 0.24, tunnelY - 0.55, z);
    b3.add(bulb);
  }

  // Line 10 Sign Plaque near front mouth of B3 tunnel
  const l10SignTex = createSignTexture({
    width: 320,
    height: 96,
    bg: '#161120',
    border: '#c5a3d4',
    text: '10号线 隧道',
    subtext: 'Line 10 Deep Tunnel',
    color: '#f3e8ff',
    subColor: '#c5a3d4',
    fontSize: 34,
    subFontSize: 18,
  });
  const l10Plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 0.66),
    new THREE.MeshBasicMaterial({ map: l10SignTex })
  );
  l10Plaque.position.set(tunnelX - 0.5, tunnelY + 2.38, 12.02);
  b3.add(l10Plaque);

  // =========================================================================
  // COOL SUBWAY STATION LIGHTING (Contrasts with warm amber street above!)
  // =========================================================================
  // B1 Concourse cool fluorescent lights (even architectural spread, no floor glare spots)
  const b1LightPositions = [
    [-7.0, -1.2, 4.5],
    [-1.2, -1.2, 5.8],
    [5.8, -1.2, 6.2],
  ];
  b1LightPositions.forEach(([lx, ly, lz]) => {
    const pl = new THREE.PointLight(0xc8e7ff, 6.5, 17.5, 1.35);
    pl.position.set(lx, ly, lz);
    b1.add(pl);
  });

  // B2 Line 2 Platform cool LED lights
  const b2LightPositions = [
    [-6.8, -4.9, 4.8],
    [0.0, -4.9, 5.2],
    [6.8, -4.9, 5.0],
    [0.0, -5.2, 9.2],
  ];
  b2LightPositions.forEach(([lx, ly, lz]) => {
    const pl = new THREE.PointLight(0xd0ecff, 7.6, 17.0, 1.35);
    pl.position.set(lx, ly, lz);
    b2.add(pl);
  });

  // B3 Deep Tunnel cool-lavender + warm guide illumination
  [-7.0, 0.0, 7.0].forEach((lz) => {
    const pl = new THREE.PointLight(0xd2bcf0, 7.5, 13.0, 1.4);
    pl.position.set(tunnelX + 0.8, tunnelY + 0.4, lz);
    b3.add(pl);
  });

  return {
    group,
    escalators,
    turnstiles,
    psdDoors,
    tunnelX,
    tunnelY,
  };
}
