import * as THREE from 'three';

/**
 * Builds a significantly more realistic, anatomically contoured full-body 3D
 * male fitting model using smooth LatheGeometry curves for the torso, limbs,
 * and facial silhouette, warm matte skin-tone shading, realistic layered hair,
 * sculpted hands, and dedicated non-overlapping outfit slots:
 * - head (caps)
 * - body (strictly ONE of: tops | outerwear | dresses)
 * - bottoms (cleared automatically when wearing a dress)
 * - shoes
 * - bag (bags / accessories)
 */
export function buildMaleFittingModel(sharedMats) {
  const root = new THREE.Group();

  // Warm realistic human skin-like matte atelier finish with soft sheen
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: '#d4ab8d',
    roughness: 0.62,
    metalness: 0.01,
    sheen: 0.28,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#ffdfc9'),
    clearcoat: 0.04,
    clearcoatRoughness: 0.85,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: '#2b221b',
    roughness: 0.76,
    metalness: 0.05,
    sheen: 0.4,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#6b5848'),
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: '#34271e',
    roughness: 0.85,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: '#241c17',
    roughness: 0.18,
    metalness: 0.1,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: '#f2ece5',
    roughness: 0.25,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    color: '#b8826e',
    roughness: 0.65,
  });
  const baseBriefsMat = new THREE.MeshStandardMaterial({
    color: '#2b2a29',
    roughness: 0.78,
    metalness: 0.04,
  });
  const podiumMat = new THREE.MeshStandardMaterial({
    color: '#f5f0e7',
    roughness: 0.78,
    metalness: 0.03,
  });

  // Circular Fitting Podium
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.2, 0.16, 64), podiumMat);
  podium.position.y = 0.08;
  podium.receiveShadow = true;
  podium.castShadow = true;
  root.add(podium);

  const podiumRim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.022, 12, 80), sharedMats.brassMat);
  podiumRim.rotation.x = Math.PI / 2;
  podiumRim.position.y = 0.16;
  root.add(podiumRim);

  // Subtle highlight halo that pulses smoothly when a new garment suits up!
  const dropRingMat = new THREE.MeshBasicMaterial({
    color: '#2d734e',
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
  });
  const dropRing = new THREE.Mesh(new THREE.RingGeometry(1.18, 1.4, 64), dropRingMat);
  dropRing.rotation.x = -Math.PI / 2;
  dropRing.position.y = 0.165;
  root.add(dropRing);

  // Rotating full-body container (360° inspectable)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.16;
  root.add(bodyGroup);

  // === Smooth Anatomical Torso (LatheGeometry from hips -> waist -> ribs -> chest -> neck base) ===
  const torsoProfile = [
    new THREE.Vector2(0.0, 1.18),
    new THREE.Vector2(0.22, 1.2),
    new THREE.Vector2(0.255, 1.32), // hip fullness
    new THREE.Vector2(0.23, 1.48), // natural waist taper
    new THREE.Vector2(0.245, 1.66), // lower ribcage
    new THREE.Vector2(0.295, 1.88), // lats & chest
    new THREE.Vector2(0.325, 2.04), // upper chest
    new THREE.Vector2(0.31, 2.16), // shoulder ridge
    new THREE.Vector2(0.18, 2.21), // trapezius slope
    new THREE.Vector2(0.098, 2.24), // neck base
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 40);
  torsoGeo.scale(1.04, 1, 0.62);
  const torso = new THREE.Mesh(torsoGeo, skinMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Sculpted pectoral contour + collarbone ridge
  for (const side of [-1, 1]) {
    const pec = new THREE.Mesh(new THREE.SphereGeometry(0.142, 22, 16), skinMat);
    pec.scale.set(1.04, 0.72, 0.62);
    pec.position.set(side * 0.122, 1.98, 0.105);
    bodyGroup.add(pec);

    const clavicle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.21, 10), skinMat);
    clavicle.rotation.z = Math.PI / 2 + side * 0.12;
    clavicle.position.set(side * 0.135, 2.155, 0.105);
    bodyGroup.add(clavicle);
  }

  // Fitted dark compression base shorts so model looks clean even without pants on
  const briefsProfile = [
    new THREE.Vector2(0.0, 1.13),
    new THREE.Vector2(0.23, 1.15),
    new THREE.Vector2(0.264, 1.29),
    new THREE.Vector2(0.256, 1.44),
    new THREE.Vector2(0.0, 1.44),
  ];
  const briefsGeo = new THREE.LatheGeometry(briefsProfile, 36);
  briefsGeo.scale(1.04, 1, 0.64);
  const briefs = new THREE.Mesh(briefsGeo, baseBriefsMat);
  briefs.castShadow = true;
  bodyGroup.add(briefs);

  // === Sculpted Anatomical Legs (LatheGeometry thigh -> knee -> calf -> ankle) ===
  const legProfile = [
    new THREE.Vector2(0.056, 0.06), // ankle
    new THREE.Vector2(0.066, 0.2), // lower calf
    new THREE.Vector2(0.094, 0.42), // gastrocnemius calf muscle
    new THREE.Vector2(0.084, 0.58), // knee taper
    new THREE.Vector2(0.09, 0.66), // knee cap level
    new THREE.Vector2(0.112, 0.88), // mid quad
    new THREE.Vector2(0.126, 1.14), // upper thigh
    new THREE.Vector2(0.095, 1.22), // hip socket
  ];
  for (const side of [-1, 1]) {
    const legGeo = new THREE.LatheGeometry(legProfile, 28);
    legGeo.scale(0.95, 1, 1.04);
    const leg = new THREE.Mesh(legGeo, skinMat);
    leg.position.set(side * 0.142, 0, 0);
    leg.rotation.z = side * -0.015;
    leg.castShadow = true;
    leg.receiveShadow = true;
    bodyGroup.add(leg);

    // Subtle bare foot (neatly seated inside sneakers when shoes are worn)
    const footGeo = new THREE.SphereGeometry(0.075, 18, 12);
    footGeo.scale(0.92, 0.52, 1.9);
    const foot = new THREE.Mesh(footGeo, skinMat);
    foot.position.set(side * 0.155, 0.042, 0.078);
    foot.rotation.y = side * -0.14;
    foot.castShadow = true;
    bodyGroup.add(foot);
  }

  // === Sculpted Muscular Arms + Realistic Hands ===
  const armProfile = [
    new THREE.Vector2(0.048, 0.0), // wrist
    new THREE.Vector2(0.062, 0.22), // forearm
    new THREE.Vector2(0.074, 0.4), // elbow
    new THREE.Vector2(0.086, 0.62), // bicep/tricep peak
    new THREE.Vector2(0.095, 0.8), // deltoid shoulder cap
    new THREE.Vector2(0.04, 0.88),
  ];
  for (const side of [-1, 1]) {
    const armGeo = new THREE.LatheGeometry(armProfile, 24);
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.345, 2.13, 0);
    armPivot.rotation.z = side * 0.11;
    armPivot.rotation.x = -0.04;
    const arm = new THREE.Mesh(armGeo, skinMat);
    arm.position.y = -0.84;
    arm.castShadow = true;
    armPivot.add(arm);

    // Rounded deltoid cap blending seamlessly into shoulder
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.106, 20, 16), skinMat);
    cap.position.set(0, -0.02, 0);
    cap.castShadow = true;
    armPivot.add(cap);

    // Sculpted hand + thumb silhouette
    const palmGeo = new THREE.SphereGeometry(0.056, 16, 12);
    palmGeo.scale(0.68, 1.38, 0.84);
    const palm = new THREE.Mesh(palmGeo, skinMat);
    palm.position.set(side * 0.008, -0.92, 0.015);
    armPivot.add(palm);

    const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.075, 10), skinMat);
    thumb.position.set(side * -0.024, -0.895, 0.046);
    thumb.rotation.z = side * 0.48;
    thumb.rotation.x = 0.28;
    armPivot.add(thumb);

    bodyGroup.add(armPivot);
  }

  // === Sculpted Neck & Realistic Male Head ===
  const neckProfile = [
    new THREE.Vector2(0.108, 0.0),
    new THREE.Vector2(0.094, 0.1),
    new THREE.Vector2(0.092, 0.21),
    new THREE.Vector2(0.098, 0.24),
  ];
  const neck = new THREE.Mesh(new THREE.LatheGeometry(neckProfile, 24), skinMat);
  neck.position.set(0, 2.2, 0.01);
  neck.castShadow = true;
  bodyGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.58, 0.02);
  bodyGroup.add(headGroup);

  // Smooth cranium + tapered facial plane
  const craniumGeo = new THREE.SphereGeometry(0.168, 32, 24);
  craniumGeo.scale(0.86, 1.12, 0.98);
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Sculpted jawline & defined chin
  const jaw = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.074, 0.14, 24), skinMat);
  jaw.scale.set(0.95, 1, 1.02);
  jaw.position.set(0, -0.125, 0.036);
  headGroup.add(jaw);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinMat);
    ear.scale.set(0.45, 1.25, 0.72);
    ear.position.set(side * 0.142, 0.0, -0.01);
    headGroup.add(ear);
  }

  // Realistic subtle facial features (eyes, brows, nose bridge, lips)
  const noseBridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.072, 0.044), skinMat);
  noseBridge.position.set(0, -0.008, 0.158);
  noseBridge.rotation.x = 0.2;
  headGroup.add(noseBridge);

  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), skinMat);
  noseTip.position.set(0, -0.042, 0.174);
  headGroup.add(noseTip);

  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), scleraMat);
    sclera.scale.set(1.25, 0.75, 0.6);
    sclera.position.set(side * 0.052, 0.032, 0.142);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), eyeMat);
    iris.position.set(side * 0.052, 0.032, 0.151);
    headGroup.add(iris);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.016), browMat);
    brow.position.set(side * 0.054, 0.068, 0.145);
    brow.rotation.z = side * -0.08;
    headGroup.add(brow);
  }

  const lips = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), lipMat);
  lips.scale.set(1.25, 0.34, 0.55);
  lips.position.set(0, -0.095, 0.146);
  headGroup.add(lips);

  // Layered modern sculpted haircut (swept volume crown + tapered sides)
  const hairTopGeo = new THREE.SphereGeometry(0.174, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54);
  hairTopGeo.scale(0.9, 1.08, 1.02);
  const hairTop = new THREE.Mesh(hairTopGeo, hairMat);
  hairTop.position.set(0, 0.052, -0.018);
  hairTop.rotation.x = -0.22;
  hairTop.castShadow = true;
  headGroup.add(hairTop);

  const hairQuiff = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), hairMat);
  hairQuiff.scale.set(1.22, 0.52, 0.92);
  hairQuiff.position.set(0.015, 0.175, 0.075);
  hairQuiff.rotation.x = 0.25;
  hairQuiff.rotation.z = -0.14;
  headGroup.add(hairQuiff);

  // Raycast hit cylinder (for spinning the model directly)
  const hitTarget = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.12, 3.0, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitTarget.position.set(0, 1.5, 0);
  hitTarget.userData = { isModelArea: true };
  root.add(hitTarget);

  // === Non-overlapping Outfit Slots ===
  // - head: caps
  // - body: strictly ONE of tops | outerwear | dresses (never layered on top of each other!)
  // - bottoms: pants/jeans (auto-cleared when a dress is suited up)
  // - shoes: sneakers resting cleanly on feet
  // - bag: tote / crossbody bag held beside right hand
  const slots = {
    head: new THREE.Group(),
    body: new THREE.Group(),
    bottoms: new THREE.Group(),
    shoes: new THREE.Group(),
    bag: new THREE.Group(),
  };

  // Exact head attachment inside headGroup so cap moves with subtle head turn!
  slots.head.position.set(0, 0.1, 0.005);
  slots.head.scale.set(0.92, 0.92, 0.92);
  headGroup.add(slots.head);

  slots.body.position.set(0, 2.21, 0);
  slots.body.scale.set(1.06, 1.04, 1.06);
  bodyGroup.add(slots.body);

  slots.bottoms.position.set(0, 1.38, 0);
  slots.bottoms.scale.set(1.08, 1.05, 1.08);
  bodyGroup.add(slots.bottoms);

  slots.shoes.position.set(0, 0.0, 0.06);
  slots.shoes.scale.set(0.84, 0.84, 0.84);
  bodyGroup.add(slots.shoes);

  slots.bag.position.set(0.49, 1.18, 0.08);
  slots.bag.rotation.y = Math.PI / 2;
  slots.bag.scale.set(0.74, 0.74, 0.74);
  bodyGroup.add(slots.bag);

  return {
    root,
    bodyGroup,
    headGroup,
    slots,
    hitTarget,
    dropRing,
    dropRingMat,
    dispose() {
      root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
          ms.forEach((m) => m.dispose());
        }
      });
    },
  };
}
