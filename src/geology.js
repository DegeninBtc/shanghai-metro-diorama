import * as THREE from 'three';
import { createSoilStrataTexture, createConcreteTexture } from './textures.js';

export function buildGeology() {
  const group = new THREE.Group();
  group.name = 'GeologyAndCutaway';

  const soilTex = createSoilStrataTexture();
  const concreteTex = createConcreteTexture('#5e646c', true);
  const darkConcreteTex = createConcreteTexture('#3c4148', false);

  const soilMat = new THREE.MeshStandardMaterial({
    map: soilTex,
    roughness: 0.92,
    metalness: 0.04,
  });

  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    roughness: 0.85,
    metalness: 0.08,
  });

  const darkCutMat = new THREE.MeshStandardMaterial({
    color: 0x161a22,
    roughness: 0.72,
    metalness: 0.22,
  });

  const addBox = (w, h, d, x, y, z, mat = soilMat, cast = false, receive = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    group.add(mesh);
    return mesh;
  };

  // --- 1. Museum-grade dark obsidian floating diorama base plinth (Y = -13.65 to -13.2) ---
  addBox(24.24, 0.45, 24.24, 0, -13.425, 0, darkCutMat, false, true);
  // Subtle metallic bevel trim around base
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2c3442,
    roughness: 0.4,
    metalness: 0.65,
  });
  addBox(24.34, 0.08, 24.34, 0, -13.18, 0, trimMat, false, false);

  // --- 2. Solid earth mass behind B1 & B2 (Back block: Z from -12.0 to -1.5, Y from -13.2 to -0.35) ---
  // Note: leaves B3 tunnel corridor open at X in [+5.2, +12.0], Y in [-13.2, -8.5]
  // Upper-back earth (Y = -8.5 to -0.35, Z = -12 to -1.5, full X = -12 to +12)
  addBox(24.0, 8.15, 10.5, 0, -4.425, -6.75, soilMat, true, true);

  // Lower-back earth left of B3 tunnel (X = -12 to +5.1, Y = -13.2 to -8.5, Z = -12 to -1.5)
  addBox(17.1, 4.7, 10.5, -3.45, -10.85, -6.75, soilMat, true, true);

  // --- 3. Lower earth mass beneath B2 (Y = -13.2 to -8.5, Z = -1.5 to +12.0) ---
  // Left of B3 tunnel: X = -12.0 to +5.1
  addBox(17.1, 4.7, 13.5, -3.45, -10.85, 5.25, soilMat, true, true);
  // Thin right rim cap at bottom of B3 (Y = -13.2 to -12.95, X = +5.1 to +12.0, Z = -12 to +12)
  addBox(6.9, 0.25, 24.0, 8.55, -13.075, 0, concreteMat, false, true);

  // --- 4. Left cutaway retaining earth & diaphragm wall (X = -12.0 to -10.8, Z = -1.5 to +12.0) ---
  // For B1 height (Y = -4.4 to -0.35)
  addBox(1.2, 4.05, 13.5, -11.4, -2.375, 5.25, soilMat, true, true);
  // For B2 height behind track (Z = -1.5 to +7.3, Y = -8.5 to -4.4)
  addBox(1.2, 4.1, 8.8, -11.4, -6.45, 2.9, soilMat, true, true);
  // Left tunnel portal frame above/below Line 2 track (Z = +7.3 to +12.0)
  addBox(1.2, 0.7, 4.7, -11.4, -4.75, 9.65, concreteMat, false, true);
  addBox(1.2, 4.1, 0.8, -11.4, -6.45, 11.6, concreteMat, false, true);

  // --- 5. Right cutaway retaining earth & diaphragm wall (X = +10.8 to +12.0) ---
  // B1 right cutaway wall (partially open in front Z = +4.0..+11.4 so you see into B1 from +X too!)
  addBox(1.2, 4.05, 5.6, 11.4, -2.375, 1.3, soilMat, true, true);
  // Corner structural concrete column at front-right B1
  addBox(0.85, 4.05, 0.85, 11.55, -2.375, 11.55, concreteMat, true, true);
  // B2 right cutaway wall behind track (Z = -1.5 to +7.3)
  addBox(1.2, 4.1, 8.8, 11.4, -6.45, 2.9, soilMat, true, true);
  // Right tunnel portal frame for Line 2 (Z = +7.3 to +12.0)
  addBox(1.2, 0.7, 4.7, 11.4, -4.75, 9.65, concreteMat, false, true);
  addBox(1.2, 4.1, 0.8, 11.4, -6.45, 11.6, concreteMat, false, true);

  // --- 6. Structural concrete slabs visible on the front cutaway (+Z = +12.0) ---
  // Street deck front cutaway fascia (Y = -0.7 to -0.35)
  addBox(24.0, 0.35, 13.5, 0, -0.525, 5.25, concreteMat, false, true);
  // B1/B2 separator slab (Y = -4.4 to -4.0, Z = -1.5 to +11.95)
  // Leave stairwell opening for B1->B2 escalator at X in [+1.6, +7.6], Z in [+2.0, +4.4]
  addBox(13.6, 0.4, 13.45, -5.2, -4.2, 5.225, concreteMat, false, true); // left of opening
  addBox(4.4, 0.4, 13.45, 9.8, -4.2, 5.225, concreteMat, false, true);   // right of opening
  addBox(6.0, 0.4, 3.5, 4.6, -4.2, 0.25, concreteMat, false, true);      // behind opening
  addBox(6.0, 0.4, 7.55, 4.6, -4.2, 8.175, concreteMat, false, true);    // in front of opening

  // B2/B3 separator slab (Y = -8.5 to -8.1, Z = -1.5 to +12.0)
  addBox(24.0, 0.4, 13.5, 0, -8.3, 5.25, concreteMat, false, true);

  // Concrete diaphragm wall strips on the +Z cutaway left/right edges
  addBox(0.32, 12.85, 0.32, -11.86, -6.775, 11.86, darkConcreteTex ? concreteMat : darkCutMat);
  addBox(0.32, 12.85, 0.32, 11.86, -6.775, 11.86, concreteMat);

  // --- 7. Underground Utility Pipes & Cable Conduits in Cutaway Walls ---
  const pipeMaterials = {
    water: new THREE.MeshStandardMaterial({ color: 0x2674b8, roughness: 0.38, metalness: 0.55 }),
    sewer: new THREE.MeshStandardMaterial({ color: 0x7b8087, roughness: 0.82, metalness: 0.12 }),
    gas: new THREE.MeshStandardMaterial({ color: 0xe3a81e, roughness: 0.42, metalness: 0.35 }),
    power: new THREE.MeshStandardMaterial({ color: 0xd94b2b, roughness: 0.45, metalness: 0.3 }),
    telecom: new THREE.MeshStandardMaterial({ color: 0x3b4452, roughness: 0.5, metalness: 0.45 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xd98c4a, roughness: 0.3, metalness: 0.85 }),
    interiorDark: new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.9 }),
  };

  /**
   * Helper: creates a cutaway pipe protruding slightly from a soil face, with a dark hollow bore or cable cores
   */
  const addCutawayPipe = (axis, x, y, z, radius, length, mat, isCable = false) => {
    const pGroup = new THREE.Group();
    const geom = new THREE.CylinderGeometry(radius, radius, length, 18);
    const mesh = new THREE.Mesh(geom, mat);
    mesh.castShadow = true;
    pGroup.add(mesh);

    // Flanged collar ring near the cut end
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.18, radius * 1.18, 0.12, 18),
      mat
    );
    ring.position.y = length * 0.42;
    pGroup.add(ring);

    if (isCable) {
      // 3 glowing copper cores inside the conduit cross-section
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const core = new THREE.Mesh(
          new THREE.CylinderGeometry(radius * 0.25, radius * 0.25, 0.08, 10),
          pipeMaterials.copper
        );
        core.position.set(Math.cos(a) * radius * 0.4, length * 0.5 + 0.01, Math.sin(a) * radius * 0.4);
        pGroup.add(core);
      }
    } else {
      // Hollow bore dark cap
      const bore = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.78, radius * 0.78, 0.05, 16),
        pipeMaterials.interiorDark
      );
      bore.position.y = length * 0.5 + 0.01;
      pGroup.add(bore);
    }

    if (axis === 'z') {
      pGroup.rotation.x = Math.PI / 2;
    } else if (axis === 'x') {
      pGroup.rotation.z = -Math.PI / 2;
    } else if (axis === '-x') {
      pGroup.rotation.z = Math.PI / 2;
    } else if (axis === '-z') {
      pGroup.rotation.x = -Math.PI / 2;
    }
    pGroup.position.set(x, y, z);
    group.add(pGroup);
  };

  // Front cutaway (+Z = +12.0) lower soil bank (X = -11 to +4.5, Y = -12.6 to -8.9):
  // Exposed deep utility mains & drainage pipes running along Z!
  addCutawayPipe('z', -8.8, -9.6, 11.75, 0.52, 0.75, pipeMaterials.sewer, false);  // Main storm sewer
  addCutawayPipe('z', -6.6, -9.4, 11.75, 0.28, 0.82, pipeMaterials.water, false);  // Blue pressurized water main
  addCutawayPipe('z', -5.4, -10.3, 11.75, 0.22, 0.85, pipeMaterials.gas, false);   // Yellow gas pipe
  // Red/orange HV power cable conduit cluster
  addCutawayPipe('z', -2.8, -9.5, 11.78, 0.15, 0.82, pipeMaterials.power, true);
  addCutawayPipe('z', -2.4, -9.5, 11.78, 0.15, 0.82, pipeMaterials.power, true);
  addCutawayPipe('z', -2.6, -9.85, 11.78, 0.15, 0.82, pipeMaterials.power, true);
  // Telecom fiber bundle
  addCutawayPipe('z', 0.4, -9.8, 11.78, 0.18, 0.78, pipeMaterials.telecom, true);
  addCutawayPipe('z', 0.85, -9.8, 11.78, 0.18, 0.78, pipeMaterials.telecom, true);
  // Secondary deep drainage pipe
  addCutawayPipe('z', 2.8, -11.4, 11.75, 0.36, 0.75, pipeMaterials.sewer, false);

  // Right cutaway (+X = +12.0) upper soil wall (Z = -11.5 to +3.5, Y = -8.0 to -0.8):
  // Pipes running along X under Nanjing East Road!
  addCutawayPipe('x', 11.75, -1.55, -8.5, 0.32, 0.82, pipeMaterials.water, false);
  addCutawayPipe('x', 11.75, -1.45, -6.2, 0.24, 0.82, pipeMaterials.gas, false);
  addCutawayPipe('x', 11.75, -2.55, -7.2, 0.48, 0.75, pipeMaterials.sewer, false);
  addCutawayPipe('x', 11.78, -1.4, -3.5, 0.14, 0.82, pipeMaterials.power, true);
  addCutawayPipe('x', 11.78, -1.4, -3.1, 0.14, 0.82, pipeMaterials.power, true);
  addCutawayPipe('x', 11.78, -1.75, -3.3, 0.14, 0.82, pipeMaterials.power, true);
  addCutawayPipe('x', 11.75, -5.8, -4.8, 0.38, 0.76, pipeMaterials.sewer, false);
  addCutawayPipe('x', 11.75, -6.2, -2.2, 0.26, 0.8, pipeMaterials.water, false);
  addCutawayPipe('x', 11.75, -2.1, 1.4, 0.22, 0.8, pipeMaterials.telecom, true);

  // Left cutaway (-X = -12.0) soil wall (visible when orbiting 360°!)
  addCutawayPipe('-x', -11.75, -1.6, -7.5, 0.34, 0.8, pipeMaterials.water, false);
  addCutawayPipe('-x', -11.75, -2.7, -5.0, 0.5, 0.75, pipeMaterials.sewer, false);
  addCutawayPipe('-x', -11.75, -1.5, -2.5, 0.22, 0.8, pipeMaterials.gas, false);
  addCutawayPipe('-x', -11.78, -1.7, 1.5, 0.15, 0.8, pipeMaterials.power, true);
  addCutawayPipe('-x', -11.78, -1.7, 1.9, 0.15, 0.8, pipeMaterials.power, true);
  addCutawayPipe('-x', -11.75, -10.4, 2.0, 0.42, 0.75, pipeMaterials.sewer, false);
  addCutawayPipe('-x', -11.75, -10.8, -4.5, 0.28, 0.78, pipeMaterials.water, false);

  // Back cutaway (-Z = -12.0) soil wall (visible when orbiting behind!)
  addCutawayPipe('-z', -6.2, -2.0, -11.75, 0.44, 0.75, pipeMaterials.sewer, false);
  addCutawayPipe('-z', -4.2, -1.5, -11.75, 0.26, 0.8, pipeMaterials.water, false);
  addCutawayPipe('-z', -2.5, -1.6, -11.75, 0.2, 0.8, pipeMaterials.gas, false);
  addCutawayPipe('-z', 1.8, -1.8, -11.78, 0.15, 0.8, pipeMaterials.power, true);
  addCutawayPipe('-z', 2.2, -1.8, -11.78, 0.15, 0.8, pipeMaterials.power, true);
  addCutawayPipe('-z', -1.5, -10.5, -11.75, 0.38, 0.75, pipeMaterials.sewer, false);

  // Exposed horizontal utility pipe run along the B1 ceiling soffit (cool industrial detail)
  const ceilingPipe1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 21.0, 12),
    pipeMaterials.water
  );
  ceilingPipe1.rotation.z = Math.PI / 2;
  ceilingPipe1.position.set(0, -0.88, -1.2);
  group.add(ceilingPipe1);

  const ceilingPipe2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 21.0, 12),
    pipeMaterials.power
  );
  ceilingPipe2.rotation.z = Math.PI / 2;
  ceilingPipe2.position.set(0, -0.88, -0.92);
  group.add(ceilingPipe2);

  return group;
}
