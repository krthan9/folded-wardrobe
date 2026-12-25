import * as THREE from 'three';

/**
 * Generates high-resolution tileable procedural PBR fabric maps (bump + roughness)
 * for tactile studio-quality textile realism: linen plain weave, diagonal denim
 * twill, chunky ribbed merino knit, brushed wool gabardine, silk satin sheen,
 * and full-grain pebbled leather.
 */
export function createFabricLibrary() {
  const makeTexture = (drawFn, size = 256, repeat = 4, isColor = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    drawFn(ctx, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 4;
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Crisp linen / cotton plain weave + subtle slub threads
  const linenBump = makeTexture((ctx, s) => {
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      for (let x = 0; x < s; x += 4) {
        const alt = ((x + y) / 4) % 2 === 0;
        const v = alt ? 168 : 96;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 3, alt ? 2 : 3);
      }
    }
    for (let i = 0; i < 950; i++) {
      const v = 100 + Math.floor(Math.random() * 80);
      ctx.fillStyle = `rgba(${v},${v},${v},0.32)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 3 + Math.random() * 14, 1);
    }
  }, 256, 4);

  // Subtle neutral albedo variation so woven fabric feels alive under studio lights
  const linenGrain = makeTexture((ctx, s) => {
    ctx.fillStyle = '#f8f8f8';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(0,0,0,0.032)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, y, s, 2);
    }
    for (let x = 0; x < s; x += 4) {
      ctx.fillStyle = x % 8 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(x, 0, 2, s);
    }
  }, 256, 4, true);

  // Diagonal indigo denim twill weave
  const twillBump = makeTexture((ctx, s) => {
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(220,220,220,0.62)';
    ctx.lineWidth = 2;
    for (let i = -s; i < s * 2; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(42,42,42,0.42)';
    ctx.lineWidth = 1.2;
    for (let i = -s; i < s * 2; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i + 2.5, 0);
      ctx.lineTo(i + s + 2.5, s);
      ctx.stroke();
    }
    for (let i = 0; i < 650; i++) {
      const v = 90 + Math.floor(Math.random() * 85);
      ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 2, 6 + Math.random() * 14);
    }
  }, 256, 4);

  const twillGrain = makeTexture((ctx, s) => {
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    for (let i = -s; i < s * 2; i += 5) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + s, s);
      ctx.stroke();
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 1.5, 8);
    }
  }, 256, 4, true);

  // Chunky ribbed merino knit
  const knitBump = makeTexture((ctx, s) => {
    ctx.fillStyle = '#555555';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 12) {
      const g = ctx.createLinearGradient(x, 0, x + 12, 0);
      g.addColorStop(0, '#363636');
      g.addColorStop(0.5, '#f4f4f4');
      g.addColorStop(1, '#363636');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 12, s);
    }
    for (let y = 0; y < s; y += 8) {
      ctx.fillStyle = 'rgba(30,30,30,0.28)';
      ctx.fillRect(0, y, s, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(0, y + 2, s, 2);
    }
  }, 256, 3);

  const knitGrain = makeTexture((ctx, s) => {
    ctx.fillStyle = '#f6f6f6';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 12) {
      const g = ctx.createLinearGradient(x, 0, x + 12, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.09)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0.09)');
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 12, s);
    }
  }, 256, 3, true);

  // Brushed wool gabardine for tailored coats & trenches
  const woolBump = makeTexture((ctx, s) => {
    ctx.fillStyle = '#7e7e7e';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 3200; i++) {
      const v = 80 + Math.floor(Math.random() * 98);
      ctx.fillStyle = `rgba(${v},${v},${v},0.26)`;
      ctx.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 2 + Math.random() * 4);
    }
    ctx.strokeStyle = 'rgba(218,218,218,0.22)';
    for (let i = -s; i < s * 2; i += 4) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - s * 0.5, s);
      ctx.stroke();
    }
  }, 256, 3);

  // Fine satin silk sheen micro-weave for flowing dresses
  const silkBump = makeTexture((ctx, s) => {
    ctx.fillStyle = '#848484';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      const v = 124 + Math.round(Math.sin(y * 0.45) * 14);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, s, 2);
    }
    for (let x = 0; x < s; x += 6) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x, 0, 2, s);
    }
  }, 256, 5);

  // Full-grain pebbled leather
  const leatherBump = makeTexture((ctx, s) => {
    ctx.fillStyle = '#747474';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const r = 1.4 + Math.random() * 2.8;
      ctx.fillStyle = Math.random() > 0.4 ? 'rgba(220,220,220,0.28)' : 'rgba(55,55,55,0.24)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 256, 3);

  const all = [
    linenBump,
    linenGrain,
    twillBump,
    twillGrain,
    knitBump,
    knitGrain,
    woolBump,
    silkBump,
    leatherBump,
  ];

  return {
    textures: {
      linenBump,
      linenGrain,
      twillBump,
      twillGrain,
      knitBump,
      knitGrain,
      woolBump,
      silkBump,
      leatherBump,
    },
    dispose() {
      all.forEach((t) => t.dispose());
    },
  };
}

/**
 * Samples the center garment area of a user's uploaded photo (ignoring outer
 * background borders) to extract true dominant fabric color and pattern variance.
 */
export function extractPhotoStyle(imgEl, fallbackHex = '#dcd6ca') {
  try {
    const sampleSize = 56;
    const canvas = document.createElement('canvas');
    canvas.width = sampleSize;
    canvas.height = sampleSize;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { color: new THREE.Color(fallbackHex), variance: 0, isPatterned: false };

    ctx.drawImage(imgEl, 0, 0, sampleSize, sampleSize);

    const x0 = Math.floor(sampleSize * 0.28);
    const y0 = Math.floor(sampleSize * 0.26);
    const x1 = Math.floor(sampleSize * 0.72);
    const y1 = Math.floor(sampleSize * 0.72);
    const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    const pixels = [];

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 180) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      rSum += r;
      gSum += g;
      bSum += b;
      pixels.push([r, g, b]);
      count += 1;
    }

    if (count === 0) {
      return { color: new THREE.Color(fallbackHex), variance: 0, isPatterned: false };
    }

    const rAvg = rSum / count;
    const gAvg = gSum / count;
    const bAvg = bSum / count;

    let varSum = 0;
    for (const [r, g, b] of pixels) {
      varSum += (r - rAvg) ** 2 + (g - gAvg) ** 2 + (b - bAvg) ** 2;
    }
    const stdDev = Math.sqrt(varSum / (count * 3));

    return {
      color: new THREE.Color(rAvg / 255, gAvg / 255, bAvg / 255),
      variance: stdDev,
      isPatterned: stdDev > 46,
    };
  } catch {
    return { color: new THREE.Color(fallbackHex), variance: 0, isPatterned: false };
  }
}

/**
 * Builds a closed, sculpted 3D cloth mesh with baked fold ambient occlusion in
 * vertex colors so pleats, waist nips, and inner collars show lush photographic depth.
 */
function buildSculptedTubeGeometry({
  height,
  radialSegs = 32,
  heightSegs = 22,
  profileFn,
  aoFn = null,
}) {
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs;
    const y = -v * height;
    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;
      const pt = profileFn(u, v, theta);
      positions.push(pt.x, y + (pt.dy || 0), pt.z);
      uvs.push(u, 1 - v);

      const shade = aoFn ? aoFn(u, v, theta, pt) : 1.0;
      const clamped = Math.max(0.62, Math.min(1.04, shade));
      colors.push(clamped, clamped, clamped);
    }
  }

  const stride = radialSegs + 1;
  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  geo.userData = {
    basePositions: new Float32Array(positions),
    height,
    heightSegs,
  };
  return geo;
}

function buildSleeveGeometry(side, length, topR, botR, curveOut = 0.14) {
  return buildSculptedTubeGeometry({
    height: length,
    radialSegs: 18,
    heightSegs: 14,
    profileFn: (_u, v, theta) => {
      const rx = THREE.MathUtils.lerp(topR, botR, v);
      const rz = rx * THREE.MathUtils.lerp(0.88, 0.96, v);
      const elbowCrease = Math.exp(-((v - 0.52) ** 2) * 45) * Math.sin(theta * 3) * 0.011;
      const cuffTuck = v > 0.88 ? -0.008 * ((v - 0.88) / 0.12) : 0;
      const xOffset = side * (v * curveOut + Math.sin(v * Math.PI * 0.72) * 0.048);
      const zOffset = Math.sin(v * Math.PI) * 0.022;
      return {
        x: Math.cos(theta) * (rx + elbowCrease + cuffTuck) + xOffset,
        z: Math.sin(theta) * (rz + elbowCrease + cuffTuck) + zOffset,
      };
    },
    aoFn: (_u, v, theta) => {
      const crease = Math.sin(theta * 3) * 0.04 * v;
      const underArm = v < 0.25 && Math.sin(theta) < 0 ? -0.08 : 0;
      return 0.97 + crease + underArm - v * 0.04;
    },
  });
}

function makeFabricMaterial(item, fabricLibrary) {
  const lower = `${item.name || ''} ${item.notes || ''}`.toLowerCase();
  const isKnit = /knit|sweater|wool|cardigan|pullover|rib/.test(lower);
  const isDenim = item.category === 'bottoms' || /denim|jean|twill/.test(lower);
  const isDress = item.category === 'dresses';
  const color = new THREE.Color(item.colorHex || '#e8e2d6');

  if (item.category === 'shoes' || item.category === 'bags' || item.category === 'accessories') {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.28,
      clearcoatRoughness: 0.42,
      bumpMap: fabricLibrary.textures.leatherBump,
      bumpScale: 0.011,
    });
  }

  if (item.category === 'caps') {
    return new THREE.MeshPhysicalMaterial({
      color,
      map: fabricLibrary.textures.twillGrain,
      roughness: 0.86,
      metalness: 0.0,
      sheen: 0.45,
      sheenRoughness: 0.78,
      sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.28),
      bumpMap: fabricLibrary.textures.twillBump,
      bumpScale: 0.02,
      side: THREE.DoubleSide,
    });
  }

  if (isKnit) {
    return new THREE.MeshPhysicalMaterial({
      color,
      map: fabricLibrary.textures.knitGrain,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      sheen: 0.62,
      sheenRoughness: 0.86,
      sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.34),
      bumpMap: fabricLibrary.textures.knitBump,
      bumpScale: 0.036,
      side: THREE.DoubleSide,
    });
  }

  if (isDenim) {
    return new THREE.MeshPhysicalMaterial({
      color,
      map: fabricLibrary.textures.twillGrain,
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.0,
      sheen: 0.42,
      sheenRoughness: 0.78,
      sheenColor: color.clone().lerp(new THREE.Color('#e3ecf7'), 0.4),
      bumpMap: fabricLibrary.textures.twillBump,
      bumpScale: 0.022,
      side: THREE.DoubleSide,
    });
  }

  if (item.category === 'outerwear') {
    return new THREE.MeshPhysicalMaterial({
      color,
      map: fabricLibrary.textures.linenGrain,
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.0,
      sheen: 0.52,
      sheenRoughness: 0.68,
      sheenColor: color.clone().lerp(new THREE.Color('#fff5e6'), 0.38),
      bumpMap: fabricLibrary.textures.woolBump,
      bumpScale: 0.02,
      side: THREE.DoubleSide,
    });
  }

  if (isDress) {
    return new THREE.MeshPhysicalMaterial({
      color,
      vertexColors: true,
      roughness: 0.38,
      metalness: 0.02,
      sheen: 0.92,
      sheenRoughness: 0.48,
      sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.55),
      iridescence: 0.24,
      iridescenceIOR: 1.32,
      clearcoat: 0.14,
      clearcoatRoughness: 0.58,
      bumpMap: fabricLibrary.textures.silkBump,
      bumpScale: 0.011,
      side: THREE.DoubleSide,
    });
  }

  return new THREE.MeshPhysicalMaterial({
    color,
    map: fabricLibrary.textures.linenGrain,
    vertexColors: true,
    roughness: 0.74,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.6,
    sheenColor: color.clone().lerp(new THREE.Color('#ffffff'), 0.48),
    bumpMap: fabricLibrary.textures.linenBump,
    bumpScale: 0.018,
    side: THREE.DoubleSide,
  });
}

function getWeightProfile(item) {
  const lower = `${item.name || ''}`.toLowerCase();
  const isHeavyKnit = /knit|sweater|wool/.test(lower);
  switch (item.category) {
    case 'dresses':
      return { stiffness: 0.12, damping: 0.89, bendFactor: 1.65, flareFactor: 0.52, waveAmp: 0.056, waveFreq: 3.0 };
    case 'outerwear':
      return { stiffness: 0.24, damping: 0.84, bendFactor: 0.86, flareFactor: 0.22, waveAmp: 0.024, waveFreq: 1.7 };
    case 'bottoms':
      return { stiffness: 0.26, damping: 0.84, bendFactor: 0.72, flareFactor: 0.14, waveAmp: 0.016, waveFreq: 1.5 };
    case 'accessories':
      return { stiffness: 0.36, damping: 0.82, bendFactor: 0.14, flareFactor: 0.04, waveAmp: 0.003, waveFreq: 1.1 };
    case 'tops':
    default:
      return isHeavyKnit
        ? { stiffness: 0.22, damping: 0.85, bendFactor: 0.92, flareFactor: 0.24, waveAmp: 0.026, waveFreq: 1.9 }
        : { stiffness: 0.16, damping: 0.87, bendFactor: 1.32, flareFactor: 0.36, waveAmp: 0.04, waveFreq: 2.5 };
  }
}

/**
 * Ultra-detailed sculpted 3D low-top sneaker pair with rounded rubber cupsole,
 * foxing band, stitched mudguard, metallic eyelets, heel tab, padded lining, and flat laces.
 */
export function build3DSneakerPair(mainMat, rubberMat, laceMat, brassMat) {
  const pair = new THREE.Group();
  const liningMat = new THREE.MeshStandardMaterial({ color: '#d4cabd', roughness: 0.92 });
  const accentTabMat = new THREE.MeshStandardMaterial({ color: '#9c7d5c', roughness: 0.55 });

  const makeOneShoe = (side) => {
    const shoe = new THREE.Group();

    const soleShape = new THREE.Shape();
    soleShape.moveTo(-0.142, -0.32);
    soleShape.quadraticCurveTo(-0.165, 0.02, -0.132, 0.28);
    soleShape.quadraticCurveTo(0, 0.415, 0.132, 0.28);
    soleShape.quadraticCurveTo(0.165, 0.02, 0.142, -0.32);
    soleShape.quadraticCurveTo(0, -0.38, -0.142, -0.32);

    const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
      depth: 0.078,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 4,
    });
    soleGeo.rotateX(-Math.PI / 2);
    const sole = new THREE.Mesh(soleGeo, rubberMat);
    sole.castShadow = true;
    sole.receiveShadow = true;
    shoe.add(sole);

    // Subtle cupsole foxing groove
    const foxing = new THREE.Mesh(
      new THREE.TorusGeometry(0.142, 0.006, 6, 32),
      liningMat
    );
    foxing.rotation.x = Math.PI / 2;
    foxing.scale.set(1.04, 2.38, 1);
    foxing.position.set(0, 0.064, 0.02);
    shoe.add(foxing);

    // Sculpted leather upper
    const upperGeo = new THREE.SphereGeometry(0.146, 26, 18);
    upperGeo.scale(0.94, 0.88, 2.26);
    const upper = new THREE.Mesh(upperGeo, mainMat);
    upper.position.set(0, 0.13, 0.02);
    upper.castShadow = true;
    upper.receiveShadow = true;
    shoe.add(upper);

    // Stitched toe-cap mudguard overlay
    const toeCapGeo = new THREE.SphereGeometry(0.136, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
    toeCapGeo.scale(1.02, 0.72, 1.32);
    const toeCap = new THREE.Mesh(toeCapGeo, mainMat);
    toeCap.position.set(0, 0.088, 0.185);
    shoe.add(toeCap);

    // Contoured ankle collar & heel tab
    const heel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.114, 0.128, 0.23, 24),
      mainMat
    );
    heel.scale.set(1.02, 1, 1.22);
    heel.position.set(0, 0.175, -0.185);
    heel.castShadow = true;
    shoe.add(heel);

    const heelTab = new THREE.Mesh(
      new THREE.BoxGeometry(0.085, 0.068, 0.032),
      accentTabMat
    );
    heelTab.position.set(0, 0.252, -0.322);
    shoe.add(heelTab);

    const opening = new THREE.Mesh(
      new THREE.CylinderGeometry(0.086, 0.086, 0.062, 20),
      liningMat
    );
    opening.position.set(0, 0.274, -0.172);
    shoe.add(opening);

    // Tongue
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.16, 0.028), mainMat);
    tongue.position.set(0, 0.252, -0.052);
    tongue.rotation.x = -0.36;
    shoe.add(tongue);

    // Eyestays + brass eyelets + flat crisscrossing laces
    for (const s of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.022, 0.22), mainMat);
      strip.position.set(s * 0.066, 0.195, 0.055);
      strip.rotation.x = 0.22;
      strip.rotation.z = s * -0.18;
      shoe.add(strip);
    }

    for (let i = 0; i < 4; i++) {
      const zPos = -0.015 + i * 0.052;
      const yPos = 0.22 - i * 0.018;
      const lace = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.012, 0.022), laceMat);
      lace.position.set(0, yPos, zPos);
      lace.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.18;
      shoe.add(lace);

      for (const s of [-1, 1]) {
        const eyelet = new THREE.Mesh(
          new THREE.TorusGeometry(0.0085, 0.0025, 6, 12),
          brassMat
        );
        eyelet.rotation.x = Math.PI / 2;
        eyelet.position.set(s * 0.066, yPos + 0.003, zPos);
        shoe.add(eyelet);
      }
    }

    shoe.position.set(side * 0.195, 0.012, side * 0.02);
    shoe.rotation.y = side * -0.18;
    return shoe;
  };

  pair.add(makeOneShoe(-1));
  pair.add(makeOneShoe(1));
  return pair;
}

/**
 * Builds a complete ultra-realistic 3D sculpted garment with tailored details
 * and real-time cloth vertex physics hooks.
 */
export function build3DGarment(item, fabricLibrary, sharedMats, opts = {}) {
  const { forModel = false } = opts;
  const group = new THREE.Group();
  const mainMat = makeFabricMaterial(item, fabricLibrary);
  const weightProfile = getWeightProfile(item);
  const clothMeshes = [];

  const registerCloth = (mesh, weightScale = 1) => {
    clothMeshes.push({ mesh, weightScale });
  };

  if (item.category === 'shoes') {
    const rubberMat = new THREE.MeshStandardMaterial({ color: '#ece5d8', roughness: 0.62 });
    const laceMat = new THREE.MeshStandardMaterial({ color: '#f9f6f0', roughness: 0.85 });
    const sneakers = build3DSneakerPair(mainMat, rubberMat, laceMat, sharedMats.brassMat);
    group.add(sneakers);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.55, 0.9),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, 0.28, 0);
    group.add(hitBox);

    return {
      group,
      hitTarget: hitBox,
      mainMat,
      clothMeshes,
      weightProfile,
      isShoe: true,
      applyColor(newColor) {
        mainMat.color.copy(newColor);
        mainMat.needsUpdate = true;
      },
    };
  }

  if (item.category === 'dresses') {
    // Ultra-realistic flowing multi-pleat satin/silk A-line dress with bust darts & waist bow
    const dressGeo = buildSculptedTubeGeometry({
      height: forModel ? 1.52 : 1.62,
      radialSegs: 48,
      heightSegs: 28,
      profileFn: (_u, v, theta) => {
        let rx;
        let rz;
        if (v < 0.34) {
          const t = v / 0.34;
          const bustCurve = Math.sin(t * Math.PI * 0.65) * 0.035;
          rx = THREE.MathUtils.lerp(forModel ? 0.26 : 0.285, 0.195, Math.pow(t, 0.88)) + bustCurve * 0.4;
          rz = THREE.MathUtils.lerp(0.13, 0.125, t) + bustCurve * (Math.sin(theta) > 0 ? 1.05 : 0.25);
        } else {
          const t = (v - 0.34) / 0.66;
          rx = THREE.MathUtils.lerp(0.195, 0.64, Math.pow(t, 0.85));
          rz = THREE.MathUtils.lerp(0.125, 0.38, Math.pow(t, 0.9));
        }

        const pleatWeight = Math.max(0, (v - 0.3) / 0.7);
        const deepPleat = Math.sin(theta * 14) * 0.058 * pleatWeight;
        const secondaryWave = Math.cos(theta * 6 + v * 1.4) * 0.028 * pleatWeight;
        const microRuffle = Math.sin(theta * 28) * 0.008 * Math.pow(pleatWeight, 1.5);
        const dy = Math.sin(theta * 8) * 0.022 * pleatWeight * pleatWeight;
        return {
          x: Math.cos(theta) * (rx + deepPleat + secondaryWave + microRuffle),
          z: Math.sin(theta) * (rz + (deepPleat + secondaryWave) * 0.72),
          dy,
        };
      },
      aoFn: (_u, v, theta) => {
        const pleatWeight = Math.max(0, (v - 0.3) / 0.7);
        const pleatAO = Math.sin(theta * 14) * 0.11 * pleatWeight;
        const waistCrease = Math.exp(-((v - 0.34) ** 2) * 180) * -0.1;
        return 0.98 + pleatAO + waistCrease;
      },
    });
    const dressMesh = new THREE.Mesh(dressGeo, mainMat);
    dressMesh.castShadow = true;
    dressMesh.receiveShadow = true;
    group.add(dressMesh);
    registerCloth(dressMesh, 1.0);

    // Delicate sweetheart inner trim / neckline piping
    const neckline = new THREE.Mesh(
      new THREE.TorusGeometry(0.185, 0.015, 10, 32),
      mainMat
    );
    neckline.rotation.x = Math.PI / 2;
    neckline.scale.set(1.22, 0.62, 1);
    neckline.position.set(0, -0.02, 0);
    group.add(neckline);

    // Shoulder straps (omitted when worn neatly on model shoulders? Keep slender straps!)
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.15, 0.02), mainMat);
      strap.position.set(side * 0.21, 0.055, 0);
      strap.rotation.z = side * -0.16;
      group.add(strap);
    }

    // Silk ribbon waist sash with subtle side knot & draping tails
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.205, 0.022, 12, 36),
      sharedMats.sashMat
    );
    sash.rotation.x = Math.PI / 2;
    sash.scale.set(1.06, 0.68, 1);
    sash.position.set(0, -0.52, 0);
    group.add(sash);

    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), sharedMats.sashMat);
    knot.position.set(0.06, -0.52, 0.145);
    group.add(knot);
    for (const s of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.01), sharedMats.sashMat);
      tail.position.set(0.06 + s * 0.025, -0.66, 0.148);
      tail.rotation.z = s * 0.18;
      group.add(tail);
    }

    const hitBox = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.64, 1.66, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, -0.82, 0);
    group.add(hitBox);

    return makeReturn(group, hitBox, mainMat, clothMeshes, weightProfile, false);
  }

  if (item.category === 'outerwear') {
    // Ultra-realistic double-breasted trench/overcoat with epaulettes, storm flap, lapels & belt tail
    const coatGeo = buildSculptedTubeGeometry({
      height: forModel ? 1.48 : 1.5,
      radialSegs: 40,
      heightSegs: 24,
      profileFn: (_u, v, theta) => {
        let rx;
        let rz;
        if (v < 0.4) {
          const t = v / 0.4;
          rx = THREE.MathUtils.lerp(forModel ? 0.36 : 0.39, 0.305, t);
          rz = THREE.MathUtils.lerp(0.165, 0.155, t);
        } else {
          const t = (v - 0.4) / 0.6;
          rx = THREE.MathUtils.lerp(0.305, 0.48, Math.pow(t, 1.02));
          rz = THREE.MathUtils.lerp(0.155, 0.24, t);
        }
        const waistPinch = Math.exp(-((v - 0.4) ** 2) * 100) * -0.02;
        const drape = Math.sin(theta * 10) * 0.022 * Math.pow(v, 1.15);
        return {
          x: Math.cos(theta) * (rx + waistPinch + drape),
          z: Math.sin(theta) * (rz + waistPinch * 0.6 + drape * 0.8),
        };
      },
      aoFn: (_u, v, theta) => {
        const pleatAO = Math.sin(theta * 10) * 0.055 * v;
        const beltAO = Math.exp(-((v - 0.42) ** 2) * 160) * -0.14;
        return 0.99 + pleatAO + beltAO;
      },
    });
    const coatMesh = new THREE.Mesh(coatGeo, mainMat);
    coatMesh.castShadow = true;
    coatMesh.receiveShadow = true;
    group.add(coatMesh);
    registerCloth(coatMesh, 1.0);

    // Sculpted sleeves with belted wrist cuffs
    for (const side of [-1, 1]) {
      const sleeveGeo = buildSleeveGeometry(
        side,
        forModel ? 0.92 : 0.98,
        0.132,
        0.098,
        forModel ? 0.11 : 0.17
      );
      const sleeve = new THREE.Mesh(sleeveGeo, mainMat);
      sleeve.position.set(side * (forModel ? 0.33 : 0.37), -0.055, 0);
      sleeve.rotation.z = side * (forModel ? 0.06 : 0.14);
      sleeve.castShadow = true;
      group.add(sleeve);
      registerCloth(sleeve, 0.78);

      // Shoulder epaulette + brass button
      const epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.022, 0.06), mainMat);
      epaulette.position.set(side * 0.25, 0.015, 0);
      epaulette.rotation.z = side * -0.18;
      group.add(epaulette);

      const eBtn = new THREE.Mesh(
        new THREE.CylinderGeometry(0.013, 0.013, 0.016, 10),
        sharedMats.buttonMat
      );
      eBtn.position.set(side * 0.185, 0.032, 0);
      group.add(eBtn);

      // Wrist strap belt
      const wristStrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.096, 0.014, 8, 20),
        mainMat
      );
      wristStrap.rotation.x = Math.PI / 2;
      wristStrap.position.set(
        side * (forModel ? 0.44 : 0.56),
        forModel ? -0.84 : -0.88,
        0
      );
      group.add(wristStrap);
    }

    // Layered storm flap yoke + notched double lapels + collar stand
    const standCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.145, 0.044, 10, 24),
      mainMat
    );
    standCollar.rotation.x = Math.PI / 2;
    standCollar.scale.set(1.16, 0.8, 1);
    standCollar.position.set(0, 0.018, 0);
    group.add(standCollar);

    const stormFlap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.024), mainMat);
    stormFlap.position.set(0.12, -0.18, 0.158);
    group.add(stormFlap);

    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.42, 0.03), mainMat);
      lapel.position.set(side * 0.09, -0.19, 0.168);
      lapel.rotation.z = side * 0.3;
      lapel.rotation.y = side * -0.18;
      group.add(lapel);
    }

    // Double-breasted horn buttons
    for (let row = 0; row < 3; row++) {
      for (const side of [-1, 1]) {
        const btn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.018, 14),
          sharedMats.buttonMat
        );
        btn.rotation.x = Math.PI / 2;
        btn.position.set(side * 0.082, -0.44 - row * 0.17, 0.172);
        group.add(btn);
      }
    }

    // Waist belt, brass buckle & dangling loose end
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.312, 0.028, 10, 36), mainMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.54, 1);
    belt.position.set(0, -0.62, 0);
    group.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.072, 0.022), sharedMats.brassMat);
    buckle.position.set(0, -0.62, 0.18);
    group.add(buckle);

    const beltTail = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.24, 0.016), mainMat);
    beltTail.position.set(-0.075, -0.73, 0.176);
    beltTail.rotation.z = 0.2;
    group.add(beltTail);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.56, 0.52),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, -0.74, 0);
    group.add(hitBox);

    return makeReturn(group, hitBox, mainMat, clothMeshes, weightProfile, false);
  }

  if (item.category === 'bottoms') {
    // Realistic trousers / selvedge jeans with waistband, belt loops, pocket seams & stacking creases
    const legLength = forModel ? 1.18 : 1.2;
    for (const side of [-1, 1]) {
      const legGeo = buildSculptedTubeGeometry({
        height: legLength,
        radialSegs: 22,
        heightSegs: 20,
        profileFn: (_u, v, theta) => {
          const rx = THREE.MathUtils.lerp(0.148, 0.114, v);
          const rz = THREE.MathUtils.lerp(0.132, 0.104, v);
          const kneeStack = Math.exp(-((v - 0.52) ** 2) * 55) * Math.sin(theta * 5) * 0.012;
          const ankleStack = Math.max(0, (v - 0.82) / 0.18) * Math.sin(v * 35) * 0.008;
          const outseam = Math.abs(Math.cos(theta)) > 0.94 ? 0.007 : 0;
          return {
            x: Math.cos(theta) * (rx + kneeStack + ankleStack + outseam),
            z: Math.sin(theta) * (rz + kneeStack + ankleStack),
          };
        },
        aoFn: (_u, v, theta) => {
          const innerShadow = Math.cos(theta) * side < -0.5 ? -0.07 : 0;
          return 0.98 + innerShadow - Math.abs(Math.sin(theta * 5)) * 0.03 * v;
        },
      });
      const leg = new THREE.Mesh(legGeo, mainMat);
      leg.position.set(side * (forModel ? 0.14 : 0.148), -0.02, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      group.add(leg);
      registerCloth(leg, 1.0);

      // Folded bottom ankle hem cuff
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.122, 0.122, 0.065, 22),
        mainMat
      );
      cuff.position.set(side * (forModel ? 0.14 : 0.148), -legLength + 0.015, 0);
      group.add(cuff);
    }

    // Structured curved waistband + belt loops + button fly
    const waist = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.12, 0.27),
      mainMat
    );
    waist.position.set(0, -0.01, 0);
    group.add(waist);

    for (const bx of [-0.21, -0.09, 0.09, 0.21]) {
      const loop = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.1, 0.018), mainMat);
      loop.position.set(bx, -0.01, 0.138);
      group.add(loop);
    }

    const rivet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.022, 12),
      sharedMats.brassMat
    );
    rivet.rotation.x = Math.PI / 2;
    rivet.position.set(0, -0.02, 0.142);
    group.add(rivet);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.28, 0.42),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, -0.62, 0);
    group.add(hitBox);

    return makeReturn(group, hitBox, mainMat, clothMeshes, weightProfile, false);
  }

  if (item.category === 'caps') {
    // Sculpted 6-panel brushed cotton twill baseball cap with curved visor, seam ribs & top button
    const crownGeo = new THREE.SphereGeometry(0.215, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54);
    crownGeo.scale(0.95, 0.84, 1.06);
    const crown = new THREE.Mesh(crownGeo, mainMat);
    crown.position.set(0, 0.04, 0);
    crown.castShadow = true;
    crown.receiveShadow = true;
    group.add(crown);

    // Subtle 6-panel raised stitching seams radiating from top button
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const seam = new THREE.Mesh(
        new THREE.TorusGeometry(0.205, 0.0045, 6, 20, Math.PI * 0.52),
        mainMat
      );
      seam.scale.set(0.96, 0.85, 1.05);
      seam.rotation.y = a;
      seam.position.set(0, 0.042, 0);
      group.add(seam);
    }

    // Fabric crown top button
    const topBtn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), mainMat);
    topBtn.scale.set(1, 0.55, 1);
    topBtn.position.set(0, 0.222, 0);
    group.add(topBtn);

    // Sculpted curved visor brim angled naturally forward (+Z)
    const brimShape = new THREE.Shape();
    brimShape.moveTo(-0.185, 0);
    brimShape.quadraticCurveTo(-0.2, 0.19, -0.09, 0.26);
    brimShape.quadraticCurveTo(0, 0.295, 0.09, 0.26);
    brimShape.quadraticCurveTo(0.2, 0.19, 0.185, 0);
    brimShape.quadraticCurveTo(0, 0.04, -0.185, 0);

    const brimGeo = new THREE.ExtrudeGeometry(brimShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    // Gently curve the visor downward at the edges like a real broken-in cap
    const bPos = brimGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const bx = bPos.getX(i);
      const bz = bPos.getY(i);
      const curveDown = -(bx * bx) * 1.45 - bz * 0.12;
      bPos.setZ(i, bPos.getZ(i) + curveDown);
    }
    brimGeo.computeVertexNormals();
    brimGeo.rotateX(Math.PI / 2);
    const brim = new THREE.Mesh(brimGeo, mainMat);
    brim.position.set(0, 0.052, 0.145);
    brim.castShadow = true;
    brim.receiveShadow = true;
    group.add(brim);

    // Rear brass clasp strap
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.02), mainMat);
    strap.position.set(0, 0.055, -0.215);
    group.add(strap);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.034, 0.024), sharedMats.brassMat);
    buckle.position.set(0, 0.055, -0.222);
    group.add(buckle);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.42, 0.68),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, 0.14, 0.08);
    group.add(hitBox);

    return makeReturn(group, hitBox, mainMat, clothMeshes, weightProfile, false);
  }

  if (item.category === 'bags' || item.category === 'accessories') {
    // Gusseted structured leather tote bag with rolled handles, feet & brass turn-lock hardware
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.19, 8, 6, 4), mainMat);
    body.position.set(0, -0.44, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.556, 0.032, 0.208), mainMat);
    rim.position.set(0, -0.22, 0);
    group.add(rim);

    // Brass protective bottom feet
    for (const fx of [-0.21, 0.21]) {
      for (const fz of [-0.06, 0.06]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.02, 10), sharedMats.brassMat);
        foot.position.set(fx, -0.668, fz);
        group.add(foot);
      }
    }

    for (const sz of [-0.052, 0.052]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.16, -0.22, sz),
        new THREE.Vector3(-0.13, 0.02, sz * 0.4),
        new THREE.Vector3(0, 0.115, 0),
        new THREE.Vector3(0.13, 0.02, sz * 0.4),
        new THREE.Vector3(0.16, -0.22, sz),
      ]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 22, 0.016, 8, false), mainMat));
    }

    for (const sx of [-0.16, 0.16]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 8, 16), sharedMats.brassMat);
      ring.position.set(sx, -0.21, 0);
      group.add(ring);
    }

    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.054, 0.026), sharedMats.brassMat);
    clasp.position.set(0, -0.34, 0.104);
    group.add(clasp);

    const hitBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.78, 0.36),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitBox.position.set(0, -0.38, 0);
    group.add(hitBox);

    return makeReturn(group, hitBox, mainMat, clothMeshes, weightProfile, false);
  }

  // Ultra-realistic tailored 3D Shirt / Knit Sweater with spread collar, yoke, cuffed sleeves & placket
  const torsoGeo = buildSculptedTubeGeometry({
    height: forModel ? 0.94 : 1.02,
    radialSegs: 40,
    heightSegs: 22,
    profileFn: (_u, v, theta) => {
      const rx = THREE.MathUtils.lerp(forModel ? 0.33 : 0.36, 0.315, Math.sin(v * Math.PI * 0.78)) + v * 0.032;
      const rz = THREE.MathUtils.lerp(0.145, 0.132, v * 0.5) + Math.sin(v * Math.PI) * 0.02;
      const drape = Math.sin(theta * 11) * 0.018 * Math.pow(v, 1.28);
      const dy = v > 0.85 ? -Math.abs(Math.sin(theta)) * 0.048 * ((v - 0.85) / 0.15) : 0;
      return {
        x: Math.cos(theta) * (rx + drape),
        z: Math.sin(theta) * (rz + drape * 0.72),
        dy,
      };
    },
    aoFn: (_u, v, theta) => {
      const foldAO = Math.sin(theta * 11) * 0.045 * v;
      const underCollar = v < 0.08 ? -0.08 : 0;
      return 0.99 + foldAO + underCollar;
    },
  });
  const torso = new THREE.Mesh(torsoGeo, mainMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  group.add(torso);
  registerCloth(torso, 1.0);

  // Draped long sleeves + wrist cuffs + pearl cuff buttons
  for (const side of [-1, 1]) {
    const sleeveGeo = buildSleeveGeometry(
      side,
      forModel ? 0.72 : 0.78,
      0.118,
      0.082,
      forModel ? 0.11 : 0.17
    );
    const sleeve = new THREE.Mesh(sleeveGeo, mainMat);
    sleeve.position.set(side * (forModel ? 0.305 : 0.34), -0.05, 0);
    sleeve.rotation.z = side * (forModel ? 0.07 : 0.17);
    sleeve.castShadow = true;
    group.add(sleeve);
    registerCloth(sleeve, 0.88);
  }

  // Spread collar stand + crisp folded collar wings
  const collarStand = new THREE.Mesh(
    new THREE.TorusGeometry(0.125, 0.036, 10, 26),
    mainMat
  );
  collarStand.rotation.x = Math.PI / 2;
  collarStand.scale.set(1.14, 0.84, 1);
  collarStand.position.set(0, 0.012, 0);
  group.add(collarStand);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.022), mainMat);
    wing.position.set(side * 0.085, -0.022, 0.118);
    wing.rotation.z = side * 0.42;
    wing.rotation.y = side * -0.25;
    group.add(wing);
  }

  // Tailored button placket + stitched pearl buttons
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.92, 0.024), mainMat);
  placket.position.set(0, -0.49, 0.148);
  group.add(placket);

  for (let i = 0; i < 5; i++) {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0125, 0.0125, 0.014, 12),
      sharedMats.pearlBtnMat
    );
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, -0.15 - i * 0.16, 0.162);
    group.add(btn);
  }

  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 1.1, 0.46),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitBox.position.set(0, -0.52, 0);
  group.add(hitBox);

  return makeReturn(group, hitBox, mainMat, clothMeshes, weightProfile, false);
}

function makeReturn(group, hitTarget, mainMat, clothMeshes, weightProfile, isShoe) {
  return {
    group,
    hitTarget,
    mainMat,
    clothMeshes,
    weightProfile,
    isShoe,
    applyColor(newColor, isPatterned, imgEl) {
      mainMat.color.copy(newColor);
      if (mainMat.sheenColor) {
        mainMat.sheenColor.copy(newColor).lerp(new THREE.Color('#ffffff'), 0.36);
      }
      if (isPatterned && imgEl) {
        const tex = new THREE.Texture(imgEl);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1.2, 1.0);
        tex.needsUpdate = true;
        mainMat.map = tex;
        mainMat.color.set('#ffffff');
      }
      mainMat.needsUpdate = true;
    },
  };
}

/**
 * Updates real-time weighted cloth vertex flow for every hanging or worn garment.
 */
export function updateClothVertices(entry, trailForce, centrifugalForce, breezeStrength, phase, elapsed) {
  const { clothMeshes, weightProfile } = entry;
  if (!clothMeshes || clothMeshes.length === 0) return;

  for (const { mesh, weightScale } of clothMeshes) {
    const geo = mesh.geometry;
    const base = geo.userData?.basePositions;
    const height = geo.userData?.height || 1.2;
    if (!base) continue;

    const posAttr = geo.attributes.position;
    const arr = posAttr.array;

    for (let i = 0; i < arr.length; i += 3) {
      const bx = base[i];
      const by = base[i + 1];
      const bz = base[i + 2];

      const v = Math.min(1, Math.max(0, -by / height));
      const flex = Math.pow(v, 1.6) * weightScale;

      const lagX = trailForce * weightProfile.bendFactor * flex;
      const flareScale = 1 + centrifugalForce * weightProfile.flareFactor * flex;

      const wave1 = Math.sin(elapsed * weightProfile.waveFreq + v * 4.4 + phase + bx * 3.4);
      const wave2 = Math.cos(elapsed * (weightProfile.waveFreq * 0.72) + v * 3.1 + phase * 1.3);
      const ripple = (weightProfile.waveAmp + breezeStrength * 0.088) * flex;

      arr[i] = bx * flareScale + lagX + wave2 * ripple * 0.76;
      arr[i + 1] = by;
      arr[i + 2] = bz * flareScale + wave1 * ripple + breezeStrength * 0.145 * flex;
    }

    posAttr.needsUpdate = true;
    geo.computeVertexNormals();
  }
}
