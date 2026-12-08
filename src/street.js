import * as THREE from 'three';
import {
  createStreetDeckTextures,
  createBuildingFacadeTexture,
  createBuildingEmissiveTexture,
  createSignTexture,
  createClockFaceTexture,
  createShopInteriorTexture,
} from './textures.js';

export function buildStreet() {
  const group = new THREE.Group();
  group.name = 'ShanghaiStreetLevel';

  const { map: deckMap, roughnessMap: deckRough } = createStreetDeckTextures();

  // --- 1. Street Deck with clean cutout void for the Metro Stairwell (X in [-4.8, 1.3], Z in [-0.2, 2.85]) ---
  // Use ExtrudeGeometry or custom 4-piece flat deck with UV mapping matching [-12..+12]
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckMap,
    roughnessMap: deckRough,
    roughness: 0.72,
    metalness: 0.12,
  });

  const addDeckPiece = (x1, x2, z1, z2) => {
    const w = x2 - x1;
    const d = z2 - z1;
    const geom = new THREE.PlaneGeometry(w, d);
    // Remap UVs to world [-12..12] -> [0..1]
    const uv = geom.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const wx = x1 + u * w;
      const wz = z2 - v * d; // PlaneGeometry rotated -PI/2 around X maps v=1 -> -d/2 (z1), v=0 -> +d/2 (z2)
      uv.setXY(i, (wx + 12) / 24, 1 - (wz + 12) / 24);
    }
    const mesh = new THREE.Mesh(geom, deckMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set((x1 + x2) * 0.5, 0.01, (z1 + z2) * 0.5);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  // Void hole: X in [-4.8, 1.3], Z in [-0.2, 2.85]
  addDeckPiece(-12, -4.8, -12, 12);      // West of stairwell
  addDeckPiece(1.3, 12, -12, 12);        // East of stairwell
  addDeckPiece(-4.8, 1.3, -12, -0.2);    // North of stairwell
  addDeckPiece(-4.8, 1.3, 2.85, 12);     // South of stairwell (roadway)

  // Raised subtle granite sidewalks on NW, NE, SW quadrants (0.12m curb)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x525761, roughness: 0.78 });
  const addCurbBlock = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), curbMat);
    m.position.set(x, 0.06, z);
    m.receiveShadow = true;
    group.add(m);
  };
  // NW sidewalk around stairwell
  addCurbBlock(7.1, 15.3, -8.45, -4.35);
  addCurbBlock(6.1, 11.75, -1.75, -6.125);
  addCurbBlock(2.05, 15.3, 2.325, -4.35);
  addCurbBlock(6.1, 0.45, -1.75, 3.075);
  // NE narrow sidewalk strip
  addCurbBlock(1.3, 15.3, 11.35, -4.35);
  // SW narrow sidewalk strip
  addCurbBlock(15.3, 1.3, -4.35, 11.35);

  // =========================================================================
  // 2. HERO BUILDING A: Heritage Shanghai Art Deco Landmark (永安百货 / 老凤祥)
  // Footprint: X in [-11.5, -4.7], Z in [-11.5, -2.5]
  // =========================================================================
  const bldgA = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x7a6c5d,
    roughness: 0.78,
    metalness: 0.08,
  });
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x3b3530,
    roughness: 0.7,
    metalness: 0.15,
  });
  const trimGoldMat = new THREE.MeshStandardMaterial({
    color: 0xc9a35b,
    roughness: 0.35,
    metalness: 0.72,
  });

  const facadeTexA = createBuildingFacadeTexture({ baseColor: '#786858', cols: 5, rows: 4, warmBias: 0.78, seedInit: 303 });
  const emissiveTexA = createBuildingEmissiveTexture({ cols: 5, rows: 4, warmBias: 0.78, seedInit: 303 });
  const facadeMatA = new THREE.MeshStandardMaterial({
    map: facadeTexA,
    emissive: new THREE.Color(0xffb454),
    emissiveMap: emissiveTexA,
    emissiveIntensity: 1.35,
    roughness: 0.65,
    metalness: 0.1,
  });

  // Main body (Y = 2.0 to 7.4)
  const bodyA = new THREE.Mesh(new THREE.BoxGeometry(6.8, 5.4, 9.0), [
    facadeMatA, facadeMatA, stoneMat, stoneMat, facadeMatA, facadeMatA,
  ]);
  bodyA.position.set(-8.1, 4.7, -7.0);
  bodyA.castShadow = true;
  bodyA.receiveShadow = true;
  bldgA.add(bodyA);

  // Ground-floor warm illuminated shopfront arcade (Y = 0.12 to 2.0)
  const shopBaseA = new THREE.Mesh(new THREE.BoxGeometry(6.9, 1.9, 9.1), darkStoneMat);
  shopBaseA.position.set(-8.1, 1.07, -7.0);
  shopBaseA.castShadow = true;
  bldgA.add(shopBaseA);

  // Glowing golden shopfront display windows on +Z (facing Nanjing Rd) and +X (facing Metro entrance)
  const warmShopTex = createShopInteriorTexture({ cool: false });
  const coolShopTex = createShopInteriorTexture({ cool: true });
  const shopGlowMat = new THREE.MeshBasicMaterial({ map: warmShopTex });
  const shopWarmMat = new THREE.MeshBasicMaterial({ map: warmShopTex });
  for (let i = 0; i < 3; i++) {
    const winZ = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.35), i === 1 ? shopGlowMat : shopWarmMat);
    winZ.position.set(-10.1 + i * 2.0, 0.95, -2.43);
    bldgA.add(winZ);
  }
  for (let i = 0; i < 3; i++) {
    const winX = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.35), shopWarmMat);
    winX.rotation.y = Math.PI / 2;
    winX.position.set(-4.63, 0.95, -9.8 + i * 2.75);
    bldgA.add(winX);
  }

  // Cornices & Art Deco stepped roof crown
  const corniceA = new THREE.Mesh(new THREE.BoxGeometry(7.15, 0.28, 9.35), stoneMat);
  corniceA.position.set(-8.1, 7.48, -7.0);
  bldgA.add(corniceA);

  // Corner Art Deco Clock/Lantern Tower (iconic Yong'an / Sassoon Shanghai silhouette!)
  const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.6), stoneMat);
  towerBase.position.set(-6.0, 8.5, -3.8);
  towerBase.castShadow = true;
  bldgA.add(towerBase);

  const towerMid = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.1, 1.9), darkStoneMat);
  towerMid.position.set(-6.0, 9.95, -3.8);
  bldgA.add(towerMid);

  // Illuminated amber Art Deco lantern spire
  const spireGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.72, 1.15, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd07b,
      emissive: 0xff9b26,
      emissiveIntensity: 1.6,
      roughness: 0.3,
    })
  );
  spireGlow.position.set(-6.0, 11.05, -3.8);
  bldgA.add(spireGlow);

  // Glowing golden clock face with Art Deco dial & hands on the tower facing +Z
  const clockMat = new THREE.MeshBasicMaterial({ map: createClockFaceTexture() });
  const clockRing = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 20), trimGoldMat);
  clockRing.rotation.x = Math.PI / 2;
  clockRing.position.set(-6.0, 8.55, -2.48);
  bldgA.add(clockRing);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), clockMat);
  clockFace.position.set(-6.0, 8.55, -2.42);
  bldgA.add(clockFace);

  // Neon Signboards on Building A
  const signYonganTex = createSignTexture({
    width: 512, height: 140, bg: '#2b070c', border: '#ffd166',
    text: '永安百货', subtext: 'WING ON · SHANGHAI', color: '#ffe082', subColor: '#ff9f43',
    fontSize: 66, subFontSize: 22,
  });
  const signYongan = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.96, 0.16),
    new THREE.MeshBasicMaterial({ map: signYonganTex })
  );
  signYongan.position.set(-8.1, 2.35, -2.38);
  bldgA.add(signYongan);

  // Vertical red/gold neon blade sign: 老凤祥银楼
  const blade1Tex = createSignTexture({
    width: 140, height: 480, bg: '#3b080e', border: '#ffca3a',
    text: '老凤祥银楼', color: '#ffd866', fontSize: 64, vertical: true,
  });
  const blade1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 3.8, 1.05),
    new THREE.MeshBasicMaterial({ map: blade1Tex })
  );
  blade1.position.set(-4.52, 4.9, -2.15);
  blade1.rotation.y = Math.PI / 4;
  bldgA.add(blade1);

  group.add(bldgA);

  // =========================================================================
  // 3. BUILDING B: Shanghai Commercial Block (全家 FamilyMart & 沈大成)
  // Footprint: X in [-4.3, +2.3], Z in [-11.5, -3.5]
  // =========================================================================
  const bldgB = new THREE.Group();
  const facadeTexB = createBuildingFacadeTexture({ baseColor: '#48505c', cols: 5, rows: 3, warmBias: 0.65, seedInit: 707 });
  const emissiveTexB = createBuildingEmissiveTexture({ cols: 5, rows: 3, warmBias: 0.65, seedInit: 707 });
  const facadeMatB = new THREE.MeshStandardMaterial({
    map: facadeTexB,
    emissive: new THREE.Color(0xffc978),
    emissiveMap: emissiveTexB,
    emissiveIntensity: 1.25,
    roughness: 0.55,
    metalness: 0.22,
  });
  const roofMatB = new THREE.MeshStandardMaterial({ color: 0x303640, roughness: 0.85 });

  const bodyB = new THREE.Mesh(new THREE.BoxGeometry(6.6, 4.2, 8.0), [
    facadeMatB, facadeMatB, roofMatB, roofMatB, facadeMatB, facadeMatB,
  ]);
  bodyB.position.set(-1.0, 4.05, -7.5);
  bodyB.castShadow = true;
  bodyB.receiveShadow = true;
  bldgB.add(bodyB);

  // Ground floor commercial podium
  const podiumB = new THREE.Mesh(new THREE.BoxGeometry(6.7, 1.9, 8.1), darkStoneMat);
  podiumB.position.set(-1.0, 1.07, -7.5);
  bldgB.add(podiumB);

  // Iconic FamilyMart (全家) glowing convenience store fascia & bright interior window
  const fmSignTex = createSignTexture({
    width: 512, height: 112, bg: '#ffffff', border: '#008c44',
    text: '全家 FamilyMart', subtext: '24H 便利店', color: '#0072bc', subColor: '#008c44',
    fontSize: 48, subFontSize: 22,
  });
  const fmSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.64, 0.14),
    new THREE.MeshBasicMaterial({ map: fmSignTex })
  );
  fmSign.position.set(0.6, 2.02, -3.4);
  bldgB.add(fmSign);

  const fmWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 1.35),
    new THREE.MeshBasicMaterial({ map: coolShopTex })
  );
  fmWindow.position.set(0.6, 0.98, -3.42);
  bldgB.add(fmWindow);

  // Warm Shanghai Bakery (沈大成) next door
  const sdcSignTex = createSignTexture({
    width: 420, height: 112, bg: '#4a120d', border: '#f5b041',
    text: '沈大成 · 点心', subtext: 'SHANGHAI PASTRY', color: '#ffe599', subColor: '#f5b041',
    fontSize: 46, subFontSize: 20,
  });
  const sdcSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.64, 0.14),
    new THREE.MeshBasicMaterial({ map: sdcSignTex })
  );
  sdcSign.position.set(-2.65, 2.02, -3.4);
  bldgB.add(sdcSign);

  const sdcWindow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 1.35),
    new THREE.MeshBasicMaterial({ map: warmShopTex })
  );
  sdcWindow.position.set(-2.65, 0.98, -3.42);
  bldgB.add(sdcWindow);

  // Vertical glowing Shanghai neon blade sign on NE corner of Building B: 南京东路
  const njSignTex = createSignTexture({
    width: 140, height: 420, bg: '#0c1f38', border: '#38bdf8',
    text: '南京东路', color: '#e0f2fe', fontSize: 66, vertical: true,
  });
  const njBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 3.3, 0.92),
    new THREE.MeshBasicMaterial({ map: njSignTex })
  );
  njBlade.position.set(2.42, 4.4, -3.55);
  bldgB.add(njBlade);

  // Rooftop mechanical penthouse & glowing roof neon sign
  const pentB = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 2.4), roofMatB);
  pentB.position.set(-1.5, 6.62, -8.2);
  bldgB.add(pentB);

  const roofSignTex = createSignTexture({
    width: 440, height: 110, bg: '#180c24', border: '#ff4d6d',
    text: '上海第一食品', color: '#ff8fa3', fontSize: 54,
  });
  const roofSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.85, 0.14),
    new THREE.MeshBasicMaterial({ map: roofSignTex })
  );
  roofSign.position.set(-0.8, 6.72, -3.75);
  bldgB.add(roofSign);

  group.add(bldgB);

  // =========================================================================
  // 4. ICONIC SHANGHAI METRO ENTRANCE PAVILION (Over stairwell X in [-4.8..1.3], Z in [-0.2..2.85])
  // =========================================================================
  const pavilion = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.35, metalness: 0.8 });
  const canopyGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbeeff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });

  // Low glass parapet walls around 3 sides of the open stairwell (leaving East entry at X=+1.3 open!)
  const paraBack = new THREE.Mesh(new THREE.BoxGeometry(6.3, 1.0, 0.08), canopyGlassMat);
  paraBack.position.set(-1.75, 0.62, -0.22);
  pavilion.add(paraBack);
  const paraFront = new THREE.Mesh(new THREE.BoxGeometry(6.3, 1.0, 0.08), canopyGlassMat);
  paraFront.position.set(-1.75, 0.62, 2.86);
  pavilion.add(paraFront);
  const paraWest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 3.12), canopyGlassMat);
  paraWest.position.set(-4.85, 0.62, 1.32);
  pavilion.add(paraWest);

  // Sleek steel arch frames & curved glass roof canopy
  for (let x of [-4.7, -2.7, -0.7, 1.25]) {
    const col1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.45, 0.14), steelMat);
    col1.position.set(x, 1.34, -0.2);
    pavilion.add(col1);
    const col2 = col1.clone();
    col2.position.z = 2.84;
    pavilion.add(col2);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 3.25), steelMat);
    beam.position.set(x, 2.55, 1.32);
    pavilion.add(beam);
  }
  const roofGlass = new THREE.Mesh(new THREE.BoxGeometry(6.35, 0.06, 3.35), canopyGlassMat);
  roofGlass.position.set(-1.72, 2.63, 1.32);
  pavilion.add(roofGlass);

  // Iconic Shanghai Metro Entrance Gantry Fascia (facing +X and +Z)
  const metroHeaderTex = createSignTexture({
    width: 640, height: 144, bg: '#111827', border: '#e3262e',
    text: '南京东路站', subtext: 'East Nanjing Rd. Station',
    color: '#ffffff', subColor: '#d1d5db', fontSize: 54, subFontSize: 22,
    badge: { text: 'M', bg: '#e3262e', fg: '#fff' },
    lineBadges: [
      { text: '2', bg: '#8cc220', fg: '#0d1504' },
      { text: '10', bg: '#c5a3d4', fg: '#1c0f24' },
    ],
  });
  const metroHeaderMat = new THREE.MeshBasicMaterial({ map: metroHeaderTex });
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.78, 0.14), [
    steelMat, steelMat, steelMat, steelMat, metroHeaderMat, metroHeaderMat,
  ]);
  frontFascia.position.set(-1.3, 2.75, 2.94);
  pavilion.add(frontFascia);

  // Tall glowing Shanghai Metro Red 'M' Totem Pylon at the entrance corner!
  const pylonPole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.8, 0.24), steelMat);
  pylonPole.position.set(1.75, 2.0, 2.75);
  pavilion.add(pylonPole);

  const mCubeTex = createSignTexture({
    width: 160, height: 160, bg: '#e3262e', text: 'M', color: '#ffffff', fontSize: 108,
  });
  const mCube = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.76, 0.76),
    new THREE.MeshBasicMaterial({ map: mCubeTex })
  );
  mCube.position.set(1.75, 4.15, 2.75);
  pavilion.add(mCube);

  group.add(pavilion);

  // =========================================================================
  // 5. SHANGHAI STREET FURNITURE: Plane Trees, Bus Stop, Warm Streetlamps, Traffic Signals
  // =========================================================================

  // --- Shanghai Plane Trees (法国梧桐) ---
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4b3b, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2c4a32, roughness: 0.85 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x3b5e39, roughness: 0.82 });

  const addPlaneTree = (x, z, scale = 1.0) => {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.17 * scale, 2.1 * scale, 8), trunkMat);
    trunk.position.y = 1.05 * scale;
    trunk.castShadow = true;
    t.add(trunk);

    const puffs = [
      [0, 2.45, 0, 0.95, leafMat1],
      [0.5, 2.2, 0.35, 0.68, leafMat2],
      [-0.48, 2.3, -0.32, 0.72, leafMat1],
      [0.15, 2.85, -0.25, 0.64, leafMat2],
    ];
    puffs.forEach(([px, py, pz, r, m]) => {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), m);
      crown.position.set(px * scale, py * scale, pz * scale);
      crown.castShadow = true;
      t.add(crown);
    });
    t.position.set(x, 0.12, z);
    group.add(t);
  };
  addPlaneTree(-9.6, 2.2, 1.05);
  addPlaneTree(-6.2, 2.2, 0.92);
  addPlaneTree(11.35, -7.8, 0.95);
  addPlaneTree(-8.4, 11.35, 0.82);

  // --- Illuminated Shanghai Bus Shelter (20路) on NE sidewalk ---
  const shelter = new THREE.Group();
  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 3.4), steelMat);
  sRoof.position.set(0, 2.25, 0);
  shelter.add(sRoof);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.1, 3.2), canopyGlassMat);
  sBack.position.set(0.38, 1.15, 0);
  shelter.add(sBack);
  const adTex = createSignTexture({
    width: 180, height: 320, bg: '#1b263b', border: '#60a5fa',
    text: '20路', subtext: '南京东路', color: '#93c5fd', subColor: '#ffffff', fontSize: 56, subFontSize: 28,
  });
  const adBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 1.55, 0.9),
    new THREE.MeshBasicMaterial({ map: adTex })
  );
  adBox.position.set(0.34, 1.15, 1.05);
  shelter.add(adBox);
  shelter.position.set(11.2, 0.12, -2.6);
  group.add(shelter);

  // --- Warm Amber Shanghai Streetlamps (Strong warm contrast vs cool underground!) ---
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.4, metalness: 0.78 });
  const warmBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd280 });

  const lampConfigs = [
    { x: -9.0, z: 3.1, rotY: 0 },
    { x: -5.4, z: 3.1, rotY: 0 },
    { x: 3.1, z: -6.8, rotY: Math.PI / 2 },
    { x: 10.9, z: 1.4, rotY: -Math.PI / 2 },
    { x: -3.6, z: 10.9, rotY: Math.PI },
  ];

  lampConfigs.forEach(({ x, z, rotY }, idx) => {
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8), poleMat);
    pole.position.y = 2.2;
    lamp.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.25), poleMat);
    arm.position.set(0, 4.35, 0.55);
    lamp.add(arm);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.48), warmBulbMat);
    head.position.set(0, 4.28, 1.08);
    lamp.add(head);

    lamp.position.set(x, 0.12, z);
    lamp.rotation.y = rotY;
    group.add(lamp);

    // Warm sodium-amber PointLights casting pools on the wet street
    if (idx < 4) {
      const worldTip = new THREE.Vector3(0, 4.0, 1.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
      const pl = new THREE.PointLight(0xffa43b, 14.0, 13.5, 1.45);
      pl.position.set(x + worldTip.x, 4.1, z + worldTip.z);
      group.add(pl);
    }
  });

  // Extra warm shopfront spill light on Nanjing Road sidewalk
  const shopSpill = new THREE.PointLight(0xffb55a, 11.0, 12.0, 1.5);
  shopSpill.position.set(-5.8, 2.2, -1.2);
  group.add(shopSpill);

  const fmSpill = new THREE.PointLight(0xffe0b2, 8.5, 10.0, 1.5);
  fmSpill.position.set(0.2, 2.2, -1.8);
  group.add(fmSpill);

  // =========================================================================
  // 6. 4-WAY TRAFFIC SIGNALS & PEDESTRIAN SIGNALS
  // =========================================================================
  const trafficMaterials = {
    ewRed: new THREE.MeshBasicMaterial({ color: 0x330808 }),
    ewYellow: new THREE.MeshBasicMaterial({ color: 0x332605 }),
    ewGreen: new THREE.MeshBasicMaterial({ color: 0x22ff66 }),
    nsRed: new THREE.MeshBasicMaterial({ color: 0xff2a2a }),
    nsYellow: new THREE.MeshBasicMaterial({ color: 0x332605 }),
    nsGreen: new THREE.MeshBasicMaterial({ color: 0x083316 }),
    pedEw: new THREE.MeshBasicMaterial({ color: 0x22ff66 }),
    pedNs: new THREE.MeshBasicMaterial({ color: 0xff2a2a }),
  };

  const buildTrafficPole = (x, z, rotY, phaseGroup) => {
    const tf = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.1, 8), poleMat);
    post.position.y = 2.05;
    tf.add(post);

    const boom = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 0.1), poleMat);
    boom.position.set(1.25, 3.95, 0);
    tf.add(boom);

    // Signal housing box on boom
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.24), poleMat);
    box.position.set(1.8, 3.85, 0);
    tf.add(box);

    const rMat = phaseGroup === 'ew' ? trafficMaterials.ewRed : trafficMaterials.nsRed;
    const yMat = phaseGroup === 'ew' ? trafficMaterials.ewYellow : trafficMaterials.nsYellow;
    const gMat = phaseGroup === 'ew' ? trafficMaterials.ewGreen : trafficMaterials.nsGreen;

    [
      [-0.28, rMat],
      [0.0, yMat],
      [0.28, gMat],
    ].forEach(([ox, mat]) => {
      const lensF = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), mat);
      lensF.position.set(1.8 + ox, 3.85, 0.126);
      tf.add(lensF);
      const lensB = lensF.clone();
      lensB.rotation.y = Math.PI;
      lensB.position.z = -0.126;
      tf.add(lensB);
    });

    // Pedestrian crossing indicator light lower on pole
    const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.24), poleMat);
    pedBox.position.set(0, 2.35, 0);
    tf.add(pedBox);
    const pedLens = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.22),
      phaseGroup === 'ew' ? trafficMaterials.pedEw : trafficMaterials.pedNs
    );
    pedLens.position.set(0, 2.35, 0.13);
    tf.add(pedLens);

    tf.position.set(x, 0.12, z);
    tf.rotation.y = rotY;
    group.add(tf);
  };

  // Place traffic gantries at NW and SE/NE corners of the intersection
  buildTrafficPole(3.05, 3.05, Math.PI / 2, 'ew');    // Controls EW traffic
  buildTrafficPole(3.05, 10.95, 0, 'ns');             // Controls NS traffic
  buildTrafficPole(10.95, 3.05, Math.PI, 'ns');       // Controls NS traffic opposite

  return {
    group,
    trafficMaterials,
  };
}
