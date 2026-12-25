import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Pencil,
  Shirt,
  Sparkles,
  User,
  Wind,
  X,
} from 'lucide-react';
import { CARE_STAGE_MAP } from '../lib/constants.js';
import { formatLastWorn } from '../lib/imageUtils.js';
import {
  build3DGarment,
  createFabricLibrary,
  extractPhotoStyle,
  updateClothVertices,
} from '../lib/garment3D.js';
import { buildMaleFittingModel } from '../lib/maleModel3D.js';

const CARE_HEX = {
  dirty: '#c94c38',
  washed: '#3678a4',
  dried: '#c28a21',
  ironed: '#2d734e',
};

const SHELF_CATEGORIES = new Set(['shoes', 'caps', 'bags']);

function getModelSlot(category) {
  if (category === 'caps') return 'head';
  if (category === 'shoes') return 'shoes';
  if (category === 'bags' || category === 'accessories') return 'bag';
  if (category === 'bottoms') return 'bottoms';
  // tops, outerwear, dresses ALL share the single exclusive 'body' slot (zero overlapping layers!)
  return 'body';
}

function createWoodHanger(width, isPants, woodMat, brassMat) {
  const group = new THREE.Group();
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(0, 0.14, 0),
    new THREE.Vector3(0, 0.25, -0.026),
    new THREE.Vector3(0, 0.31, 0.022),
    new THREE.Vector3(0, 0.25, 0.072),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 18, 0.012, 8, false), brassMat));

  const armGeo = new THREE.BoxGeometry(width * 0.56, 0.048, 0.044);
  const leftArm = new THREE.Mesh(armGeo, woodMat);
  leftArm.position.set(-width * 0.24, -0.072, 0);
  leftArm.rotation.z = 0.28;
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, woodMat);
  rightArm.position.set(width * 0.24, -0.072, 0);
  rightArm.rotation.z = -0.28;
  rightArm.castShadow = true;
  group.add(rightArm);

  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.048), woodMat);
  neck.position.set(0, -0.008, 0);
  group.add(neck);

  if (isPants) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, width * 0.96, 12), brassMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, -0.18, 0);
    group.add(bar);
  }
  return group;
}

function createStarBadge(mat) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.064 : 0.028;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: false });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

function normalizeAngle(rad) {
  const twoPi = Math.PI * 2;
  return ((rad % twoPi) + twoPi) % twoPi;
}

function shortestAngleDiff(from, to) {
  const twoPi = Math.PI * 2;
  let diff = ((to - from + Math.PI) % twoPi) - Math.PI;
  if (diff < -Math.PI) diff += twoPi;
  return diff;
}

export default function WardrobeRack3D({
  items,
  onEditItem,
  onToggleFavorite,
  onCycleCare,
  onQuickWear,
}) {
  const containerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cameraMode, setCameraMode] = useState('studio'); // 'studio' | 'rack' | 'model'
  const [wornBySlot, setWornBySlot] = useState({}); // { head, body, bottoms, shoes, bag }
  const [webglError, setWebglError] = useState(false);

  const itemsRef = useRef(items);
  itemsRef.current = items;

  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;

  const wornRef = useRef(wornBySlot);
  wornRef.current = wornBySlot;

  const rebuildModelOutfitRef = useRef(null);

  const stateRef = useRef({
    currentAngle: 0,
    targetAngle: 0,
    modelAngle: -0.22,
    targetModelAngle: -0.22,
    velocity: 0,
    isDragging: false,
    dragKind: null, // 'rack' | 'model'
    lastX: 0,
    dragDistance: 0,
    camX: 0.85,
    camY: 2.15,
    camZ: 10.6,
    lookX: 0.55,
    lookY: 1.38,
    lastReportedIndex: 0,
    lastRackAngle: 0,
    sway: 0,
    swayVel: 0,
    breeze: 0,
    snapTimeout: null,
    suitPulse: 0,
  });

  const safeIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;
  const activeItem = items[safeIndex] || null;

  // Instant ONE-CLICK SUIT UP (strictly non-overlapping single body slot!)
  const suitUpItem = useCallback((item) => {
    if (!item) return;
    const slot = getModelSlot(item.category);
    setWornBySlot((prev) => {
      const next = { ...prev };
      // Clicking the exact same already-worn item takes it off!
      if (next[slot]?.id === item.id) {
        delete next[slot];
        return next;
      }
      // Strictly avoid overlapping garments on the model:
      // - Dresses clear bottoms (full-body dress alone)
      // - Switching to a top/outerwear leaves pants untouched
      // - Tops, outerwear, and dresses NEVER overlap each other because they share 'body'
      if (item.category === 'dresses') {
        delete next.bottoms;
      } else if (item.category === 'bottoms' && next.body?.category === 'dresses') {
        delete next.body;
      }
      next[slot] = item;
      return next;
    });
    stateRef.current.breeze = Math.max(stateRef.current.breeze, 0.55);
    stateRef.current.suitPulse = 1.0;
  }, []);

  const removeSlotFromModel = useCallback((slot) => {
    setWornBySlot((prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    });
  }, []);

  const clearModel = useCallback(() => {
    setWornBySlot({});
  }, []);

  useEffect(() => {
    rebuildModelOutfitRef.current?.(wornBySlot);
  }, [wornBySlot]);

  useEffect(() => {
    if (activeIndex >= items.length && items.length > 0) {
      setActiveIndex(0);
      stateRef.current.lastReportedIndex = 0;
      stateRef.current.targetAngle = 0;
    }
  }, [items.length, activeIndex]);

  const stepToIndex = (nextIdx) => {
    const count = itemsRef.current.length;
    if (count === 0) return;
    const wrapped = ((nextIdx % count) + count) % count;
    const desired = -(wrapped / count) * Math.PI * 2;
    const diff = shortestAngleDiff(stateRef.current.targetAngle, desired);
    stateRef.current.targetAngle += diff;
    stateRef.current.velocity = 0;
    setActiveIndex(wrapped);
    stateRef.current.lastReportedIndex = wrapped;
  };

  const triggerBreeze = () => {
    stateRef.current.breeze = 1.0;
    stateRef.current.swayVel += 0.09;
  };

  const isItemWorn = useCallback(
    (item) => {
      if (!item) return false;
      const slot = getModelSlot(item.category);
      return wornBySlot[slot]?.id === item.id;
    },
    [wornBySlot]
  );

  const itemsSignature = useMemo(
    () =>
      items
        .map(
          (i) =>
            `${i.id}:${i.name}:${i.category}:${i.colorHex}:${i.careStatus}:${i.favorite ? 1 : 0}:${
              (i.photoDataUrl || '').length
            }`
        )
        .join('|'),
    [items]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || items.length === 0) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eee9df');
    scene.fog = new THREE.Fog('#eee9df', 15, 30);

    // Split hanging items (rail) vs shelf items (shoes, caps, bags) so NOTHING EVER OVERLAPS!
    const hangingEntries = items.filter((item) => !SHELF_CATEGORIES.has(item.category));
    const shelfEntries = items.filter((item) => SHELF_CATEGORIES.has(item.category));

    const hangCount = Math.max(1, hangingEntries.length);
    const shelfCount = Math.max(1, shelfEntries.length);

    // Generous per-garment arc spacing (1.62 units per hanger, 1.38 per shelf display!)
    const rackRadius = Math.min(
      3.95,
      Math.max(2.35, (hangCount * 1.62) / (Math.PI * 2), (shelfCount * 1.38) / (Math.PI * 2))
    );
    const railY = 2.72;
    const rackX = -(rackRadius * 0.62 + 0.72);
    const modelX = rackRadius * 0.52 + 1.55;

    const camera = new THREE.PerspectiveCamera(width < 560 ? 48 : 39, width / height, 0.1, 60);
    camera.position.set(stateRef.current.camX, stateRef.current.camY, stateRef.current.camZ);

    // Rich boutique studio lighting
    scene.add(new THREE.HemisphereLight('#fffdf8', '#d2c6b4', 1.24));

    const keyLight = new THREE.DirectionalLight('#fff8eb', 1.72);
    keyLight.position.set(5.5, 8.6, 7.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 30;
    const sb = rackRadius + 5.5;
    keyLight.shadow.camera.left = -sb;
    keyLight.shadow.camera.right = sb;
    keyLight.shadow.camera.top = sb;
    keyLight.shadow.camera.bottom = -sb;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#ffe4c2', 1.15);
    rimLight.position.set(-4.8, 4.8, -6.4);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight('#f4efe7', 0.65);
    fillLight.position.set(-6.5, 2.2, 5.2);
    scene.add(fillLight);

    const fabricLibrary = createFabricLibrary();

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#c9a66b',
      metalness: 0.88,
      roughness: 0.24,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#755136',
      roughness: 0.52,
      metalness: 0.08,
    });
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#f5f0e7',
      roughness: 0.84,
      metalness: 0.02,
    });
    const shelfMat = new THREE.MeshStandardMaterial({
      color: '#e7dfd1',
      roughness: 0.78,
      metalness: 0.03,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#ece6db',
      roughness: 0.94,
      metalness: 0.0,
    });
    const buttonMat = new THREE.MeshStandardMaterial({
      color: '#3f2e22',
      roughness: 0.35,
      metalness: 0.15,
    });
    const pearlBtnMat = new THREE.MeshStandardMaterial({
      color: '#faf6ee',
      roughness: 0.22,
      metalness: 0.12,
    });
    const sashMat = new THREE.MeshStandardMaterial({
      color: '#5a4636',
      roughness: 0.62,
      metalness: 0.06,
    });
    const favGoldMat = new THREE.MeshStandardMaterial({
      color: '#e09a3e',
      metalness: 0.78,
      roughness: 0.22,
    });

    const sharedMats = { brassMat, woodMat, buttonMat, pearlBtnMat, sashMat };

    const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 72), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Subtle boutique curved backdrop wall
    const backdrop = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16, 8, 48, 1, true, Math.PI * 0.66, Math.PI * 0.68),
      new THREE.MeshStandardMaterial({
        color: '#e8e1d5',
        roughness: 0.96,
        side: THREE.BackSide,
      })
    );
    backdrop.position.set(0.6, 4.0, -1.8);
    scene.add(backdrop);

    // === LEFT: Generously Spaced Two-Tier Circular Rack ===
    const rackRoot = new THREE.Group();
    rackRoot.position.set(rackX, 0, 0);
    scene.add(rackRoot);

    const carousel = new THREE.Group();
    rackRoot.add(carousel);

    const baseMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(rackRadius + 0.72, rackRadius + 0.78, 0.14, 72),
      pedestalMat
    );
    baseMesh.position.y = 0.07;
    baseMesh.receiveShadow = true;
    baseMesh.castShadow = true;
    carousel.add(baseMesh);

    const baseTrim = new THREE.Mesh(
      new THREE.TorusGeometry(rackRadius + 0.74, 0.02, 12, 96),
      brassMat
    );
    baseTrim.rotation.x = Math.PI / 2;
    baseTrim.position.y = 0.14;
    carousel.add(baseTrim);

    // Dedicated lower circular display shelf for Shoes, Caps & Bags
    const shelfRadius = rackRadius + 0.34;
    const shoeShelf = new THREE.Mesh(
      new THREE.CylinderGeometry(shelfRadius, shelfRadius + 0.06, 0.12, 72),
      shelfMat
    );
    shoeShelf.position.y = 0.2;
    shoeShelf.receiveShadow = true;
    shoeShelf.castShadow = true;
    carousel.add(shoeShelf);

    const shoeRim = new THREE.Mesh(
      new THREE.TorusGeometry(shelfRadius, 0.015, 10, 96),
      brassMat
    );
    shoeRim.rotation.x = Math.PI / 2;
    shoeRim.position.y = 0.26;
    carousel.add(shoeRim);

    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.095, railY + 0.24, 24),
      brassMat
    );
    column.position.y = (railY + 0.24) / 2;
    column.castShadow = true;
    carousel.add(column);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.23, 0.14, 28), brassMat);
    collar.position.y = 0.33;
    carousel.add(collar);

    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), brassMat);
    hub.position.y = railY;
    carousel.add(hub);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), brassMat);
    finial.position.y = railY + 0.26;
    carousel.add(finial);

    const rail = new THREE.Mesh(new THREE.TorusGeometry(rackRadius, 0.036, 18, 120), brassMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = railY;
    rail.castShadow = true;
    carousel.add(rail);

    for (let s = 0; s < 4; s++) {
      const a = (s * Math.PI) / 2;
      const spoke = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, rackRadius, 12),
        brassMat
      );
      spoke.rotation.z = Math.PI / 2;
      spoke.rotation.y = -a;
      spoke.position.set(Math.cos(a) * (rackRadius / 2), railY, Math.sin(a) * (rackRadius / 2));
      carousel.add(spoke);
    }

    // === RIGHT: Realistic Full-Body Male Fitting Model ===
    const model = buildMaleFittingModel(sharedMats);
    model.root.position.set(modelX, 0, 0.35);
    scene.add(model.root);

    const modelWornEntries = [];
    let isDisposed = false;

    const clearModelSlots = () => {
      Object.values(model.slots).forEach((slotGroup) => {
        while (slotGroup.children.length > 0) {
          const child = slotGroup.children.pop();
          child.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach((m) => {
                if (
                  m.map &&
                  m.map !== fabricLibrary.textures.linenGrain &&
                  m.map !== fabricLibrary.textures.twillGrain &&
                  m.map !== fabricLibrary.textures.knitGrain
                ) {
                  m.map.dispose();
                }
                m.dispose();
              });
            }
          });
        }
      });
      modelWornEntries.length = 0;
    };

    const rebuildModelOutfit = (slotMap) => {
      clearModelSlots();
      Object.entries(slotMap || {}).forEach(([slot, item], idx) => {
        if (!item || !model.slots[slot]) return;
        const built = build3DGarment(item, fabricLibrary, sharedMats, { forModel: true });
        model.slots[slot].add(built.group);

        if (item.photoDataUrl) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            if (isDisposed) return;
            const style = extractPhotoStyle(img, item.colorHex || '#e5ded2');
            built.applyColor(style.color, style.isPatterned, img);
          };
          img.src = item.photoDataUrl;
        }

        if (!built.isShoe && item.category !== 'caps' && item.category !== 'bags') {
          modelWornEntries.push({
            ...built,
            phase: idx * 0.9 + 0.4,
          });
        }
      });
    };

    rebuildModelOutfitRef.current = rebuildModelOutfit;
    rebuildModelOutfit(wornRef.current);

    // Build non-overlapping Hanging Rail Ring & Lower Display Shelf Ring!
    const pickableMeshes = [];
    const garmentEntries = [];
    const starMeshes = [];
    const angleByIndex = new Array(items.length).fill(0);

    const placeItem = (item, tierAngle, isShelfTier) => {
      const globalIndex = items.findIndex((i) => i.id === item.id);
      angleByIndex[globalIndex] = tierAngle;

      const isShoe = item.category === 'shoes';
      const isCap = item.category === 'caps';
      const isBag = item.category === 'bags' || item.category === 'accessories';
      const isPants = item.category === 'bottoms';
      const placeRadius = isShelfTier ? shelfRadius - 0.14 : rackRadius;

      const anchor = new THREE.Group();
      anchor.position.set(
        Math.sin(tierAngle) * placeRadius,
        isShelfTier ? 0.26 : railY,
        Math.cos(tierAngle) * placeRadius
      );
      anchor.rotation.y = tierAngle;
      carousel.add(anchor);

      const built = build3DGarment(item, fabricLibrary, sharedMats);
      built.hitTarget.userData = { index: globalIndex, itemId: item.id };
      pickableMeshes.push(built.hitTarget);

      if (item.photoDataUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          if (isDisposed) return;
          const style = extractPhotoStyle(img, item.colorHex || '#e5ded2');
          built.applyColor(style.color, style.isPatterned, img);
        };
        img.src = item.photoDataUrl;
      }

      const stageColor = CARE_HEX[item.careStatus] || '#2d734e';
      const statusBeadMat = new THREE.MeshStandardMaterial({
        color: stageColor,
        roughness: 0.3,
        metalness: 0.14,
        emissive: stageColor,
        emissiveIntensity: 0.22,
      });

      if (isShelfTier) {
        // Dedicated circular display puck on the lower shelf for Shoes, Caps & Bags!
        const puck = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.5, 0.085, 36),
          pedestalMat
        );
        puck.position.y = 0.042;
        puck.receiveShadow = true;
        puck.castShadow = true;
        anchor.add(puck);

        const puckTrim = new THREE.Mesh(
          new THREE.TorusGeometry(0.47, 0.011, 10, 48),
          brassMat
        );
        puckTrim.rotation.x = Math.PI / 2;
        puckTrim.position.y = 0.085;
        anchor.add(puckTrim);

        if (isBag) {
          built.group.position.set(0, 0.72, 0);
          built.group.scale.setScalar(0.95);
        } else if (isCap) {
          built.group.position.set(0, 0.1, 0);
          built.group.scale.setScalar(1.08);
        } else if (isShoe) {
          built.group.position.set(0, 0.088, 0);
        }
        anchor.add(built.group);

        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.04, 14, 12), statusBeadMat);
        bead.position.set(0.38, 0.13, 0.24);
        anchor.add(bead);

        if (item.favorite) {
          const star = createStarBadge(favGoldMat);
          star.position.set(-0.36, isBag ? 0.86 : 0.44, 0.16);
          anchor.add(star);
          starMeshes.push(star);
        }
      } else {
        // Upper hanging rail — strictly non-overlapping spaced wooden hangers!
        const pivot = new THREE.Group();
        pivot.position.set(0, -0.02, 0);
        anchor.add(pivot);

        const hangerWidth = item.category === 'outerwear' ? 0.88 : 0.78;
        const hanger = createWoodHanger(hangerWidth, isPants, woodMat, brassMat);
        hanger.position.y = -0.22;
        pivot.add(hanger);

        const garmentTopY = isPants ? -0.4 : -0.25;
        built.group.position.set(0, garmentTopY, 0);
        pivot.add(built.group);

        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), statusBeadMat);
        bead.position.set(0.42, garmentTopY + 0.03, 0.12);
        pivot.add(bead);

        if (item.favorite) {
          const star = createStarBadge(favGoldMat);
          star.position.set(-0.42, garmentTopY + 0.04, 0.14);
          pivot.add(star);
          starMeshes.push(star);
        }

        garmentEntries.push({
          ...built,
          pivot,
          phase: globalIndex * 1.29,
        });
      }
    };

    hangingEntries.forEach((item, i) => {
      const a = (i / hangingEntries.length) * Math.PI * 2;
      placeItem(item, a, false);
    });

    // Offset shelf items by half a step so shoes/caps/bags sit gracefully between hanging hems!
    shelfEntries.forEach((item, i) => {
      const a = ((i + 0.5) / shelfEntries.length) * Math.PI * 2;
      placeItem(item, a, true);
    });

    // Store angles map for clean stepping
    stateRef.current.angleByIndex = angleByIndex;

    // === Pointer Controls: Swipe to spin, Click ANY garment to SUIT UP! ===
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dom = renderer.domElement;

    const getClosestIndexFromAngle = (ang) => {
      const norm = normalizeAngle(-ang);
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < angleByIndex.length; i++) {
        const d = Math.abs(shortestAngleDiff(norm, angleByIndex[i]));
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      return bestIdx;
    };

    const setPointerFromEvent = (e) => {
      const rect = dom.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e) => {
      const s = stateRef.current;
      s.isDragging = true;
      s.lastX = e.clientX;
      s.dragDistance = 0;
      s.velocity = 0;
      setPointerFromEvent(e);
      dom.setPointerCapture?.(e.pointerId);

      raycaster.setFromCamera(pointer, camera);
      if (cameraModeRef.current === 'model') {
        s.dragKind = 'model';
        return;
      }
      if (cameraModeRef.current === 'studio') {
        const mHits = raycaster.intersectObject(model.hitTarget, false);
        if (mHits.length > 0) {
          s.dragKind = 'model';
          return;
        }
      }
      s.dragKind = 'rack';
    };

    const onPointerMove = (e) => {
      const s = stateRef.current;
      if (!s.isDragging) return;
      const dx = e.clientX - s.lastX;
      s.dragDistance += Math.abs(dx);
      s.lastX = e.clientX;

      if (s.dragKind === 'model') {
        s.targetModelAngle += dx * 0.011;
        return;
      }
      const sensitivity = width < 560 ? 0.0085 : 0.0062;
      s.targetAngle += dx * sensitivity;
      s.currentAngle += dx * sensitivity * 0.92;
      s.velocity = dx * sensitivity;
    };

    const onPointerUp = (e) => {
      const s = stateRef.current;
      if (!s.isDragging) return;
      s.isDragging = false;
      dom.releasePointerCapture?.(e.pointerId);

      // Click / Tap ANY garment directly on the rack -> centers it AND SUITS IT UP on the model!
      if (s.dragDistance < 9 && s.dragKind !== 'model') {
        setPointerFromEvent(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pickableMeshes, false);
        if (hits.length > 0) {
          const hitIndex = hits[0].object.userData.index;
          const clickedItem = itemsRef.current[hitIndex];
          if (clickedItem) {
            const desired = -angleByIndex[hitIndex];
            s.targetAngle += shortestAngleDiff(s.targetAngle, desired);
            s.lastReportedIndex = hitIndex;
            setActiveIndex(hitIndex);
            suitUpItem(clickedItem);
          }
          s.dragKind = null;
          return;
        }
      }

      if (s.dragKind === 'rack') {
        const projected = s.targetAngle + s.velocity * 9;
        const nearest = getClosestIndexFromAngle(projected);
        const snapTarget = -angleByIndex[nearest];
        s.targetAngle += shortestAngleDiff(s.targetAngle, snapTarget);
      }
      s.dragKind = null;
    };

    const onWheel = (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY * 0.65;
      if (Math.abs(delta) < 1) return;
      e.preventDefault();
      const s = stateRef.current;
      if (cameraModeRef.current === 'model') {
        s.targetModelAngle -= delta * 0.004;
      } else {
        s.targetAngle -= delta * 0.003;
        if (s.snapTimeout) clearTimeout(s.snapTimeout);
        s.snapTimeout = setTimeout(() => {
          const nearest = getClosestIndexFromAngle(s.targetAngle);
          const snapTarget = -angleByIndex[nearest];
          s.targetAngle += shortestAngleDiff(s.targetAngle, snapTarget);
        }, 220);
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointercancel', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = Math.max(1, entry.contentRect.width);
        const nh = Math.max(1, entry.contentRect.height);
        camera.aspect = nw / nh;
        camera.fov = nw < 560 ? 48 : 39;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (isDisposed) return;
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;
      const isNarrow = container.clientWidth < 560;

      // Smoothly frame Studio (wide rack + realistic model), Rack closeup, or Model 360°
      let goalCamX = (rackX + modelX) * 0.5 + 0.35;
      let goalCamY = 2.18;
      let goalCamZ = rackRadius * 1.45 + (isNarrow ? 7.6 : 6.4);
      let goalLookX = (rackX + modelX) * 0.5 + 0.15;
      let goalLookY = 1.42;

      if (cameraModeRef.current === 'rack') {
        goalCamX = rackX;
        goalCamY = 1.98;
        goalCamZ = rackRadius + (isNarrow ? 4.8 : 4.15);
        goalLookX = rackX;
        goalLookY = 1.32;
      } else if (cameraModeRef.current === 'model') {
        goalCamX = modelX;
        goalCamY = 1.82;
        goalCamZ = isNarrow ? 4.9 : 4.45;
        goalLookX = modelX;
        goalLookY = 1.46;
      }

      s.camX += (goalCamX - s.camX) * 0.08;
      s.camY += (goalCamY - s.camY) * 0.08;
      s.camZ += (goalCamZ - s.camZ) * 0.08;
      s.lookX += (goalLookX - s.lookX) * 0.08;
      s.lookY += (goalLookY - s.lookY) * 0.08;
      camera.position.set(s.camX, s.camY, s.camZ);
      camera.lookAt(s.lookX, s.lookY, 0);

      s.currentAngle += (s.targetAngle - s.currentAngle) * (s.isDragging && s.dragKind === 'rack' ? 0.36 : 0.11);
      carousel.rotation.y = s.currentAngle;

      s.modelAngle += (s.targetModelAngle - s.modelAngle) * 0.12;
      model.bodyGroup.rotation.y = s.modelAngle;
      model.headGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.06;
      const breath = 1 + Math.sin(elapsed * 1.45) * 0.007;
      model.bodyGroup.scale.set(1, breath, 1);

      s.suitPulse *= 0.91;
      model.dropRingMat.opacity = s.suitPulse * 0.72;

      const angDelta = s.currentAngle - s.lastRackAngle;
      s.lastRackAngle = s.currentAngle;
      const clampedVel = THREE.MathUtils.clamp(angDelta * 22, -1.6, 1.6);

      s.breeze *= 0.965;
      if (s.breeze < 0.005) s.breeze = 0;

      const swayImpulse = THREE.MathUtils.clamp(angDelta * 2.5, -0.26, 0.26);
      s.swayVel += (swayImpulse - s.sway) * 0.16;
      s.swayVel *= 0.84;
      s.sway += s.swayVel;

      const centrifugal = Math.min(0.65, clampedVel * clampedVel * 0.4 + s.breeze * 0.24);
      const trailForce = THREE.MathUtils.clamp(-clampedVel * 0.26, -0.34, 0.34);

      for (const entry of garmentEntries) {
        const w = entry.weightProfile;
        const gentleSway = Math.sin(elapsed * (w.waveFreq * 0.5) + entry.phase) * (0.014 + s.breeze * 0.06);
        entry.pivot.rotation.z = s.sway * w.bendFactor * 0.7 + gentleSway;
        entry.pivot.rotation.x = centrifugal * w.flareFactor * 0.22 + Math.cos(elapsed * 0.9 + entry.phase) * 0.01;
        updateClothVertices(entry, trailForce, centrifugal, s.breeze, entry.phase, elapsed);
      }

      for (const mEntry of modelWornEntries) {
        updateClothVertices(mEntry, 0, s.breeze * 0.14, s.breeze * 0.52 + 0.035, mEntry.phase, elapsed);
      }

      for (const star of starMeshes) {
        star.rotation.y = elapsed * 0.95;
      }

      const closest = getClosestIndexFromAngle(s.currentAngle);
      if (closest !== s.lastReportedIndex) {
        s.lastReportedIndex = closest;
        setActiveIndex(closest);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      if (stateRef.current.snapTimeout) clearTimeout(stateRef.current.snapTimeout);
      resizeObserver.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('wheel', onWheel);

      clearModelSlots();
      model.dispose();
      fabricLibrary.dispose();
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        }
      });
      renderer.dispose();
    };
  }, [itemsSignature, suitUpItem]);

  if (webglError) {
    return (
      <div className="empty-state" style={{ marginTop: 12 }}>
        <div className="empty-icon">
          <Shirt size={24} />
        </div>
        <h2 className="empty-title">3D Studio unavailable on this device</h2>
        <p className="empty-copy">
          Your browser couldn’t start WebGL. Switch to Grid view above to browse your clothes normally.
        </p>
      </div>
    );
  }

  const stage = activeItem
    ? CARE_STAGE_MAP[activeItem.careStatus] || CARE_STAGE_MAP.ironed
    : CARE_STAGE_MAP.ironed;
  const wornEntries = Object.entries(wornBySlot);
  const activeIsWorn = isItemWorn(activeItem);

  return (
    <div className="rack3d-wrapper">
      <div className="rack3d-card">
        <div className="rack3d-stage rack3d-studio-stage">
          <div
            ref={containerRef}
            className="rack3d-canvas"
            aria-label="3D circular wardrobe rack and realistic male fitting model"
          />

          <div className="rack3d-top-hud">
            <div className="rack3d-cam-pills" role="group" aria-label="Camera view">
              <button
                type="button"
                className={`rack3d-cam-pill ${cameraMode === 'studio' ? 'active' : ''}`}
                onClick={() => setCameraMode('studio')}
              >
                Studio
              </button>
              <button
                type="button"
                className={`rack3d-cam-pill ${cameraMode === 'rack' ? 'active' : ''}`}
                onClick={() => setCameraMode('rack')}
              >
                Rack
              </button>
              <button
                type="button"
                className={`rack3d-cam-pill ${cameraMode === 'model' ? 'active' : ''}`}
                onClick={() => setCameraMode('model')}
              >
                <User size={12} /> Model
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'auto' }}>
              <button
                type="button"
                className="rack3d-breeze-btn"
                onClick={triggerBreeze}
                aria-label="Send a breeze through the rack"
              >
                <Wind size={13} /> Breeze
              </button>
            </div>
          </div>

          <div className="rack3d-bottom-hud">
            <span className="rack3d-hint">
              {cameraMode === 'model'
                ? 'Drag left/right to spin model 360°'
                : 'Tap any piece on the rack to suit up model · Swipe to spin'}
            </span>
          </div>

          {items.length > 1 && cameraMode !== 'model' && (
            <>
              <button
                type="button"
                className="rack3d-nav-btn left"
                onClick={() => stepToIndex(safeIndex - 1)}
                aria-label="Previous garment"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                className="rack3d-nav-btn right"
                onClick={() => stepToIndex(safeIndex + 1)}
                aria-label="Next garment"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>

        {/* Currently Suited-Up Tray */}
        {wornEntries.length > 0 && (
          <div className="model-worn-tray">
            <span className="model-worn-label">
              <User size={13} /> Wearing:
            </span>
            <div className="model-worn-chips">
              {wornEntries.map(([slot, wItem]) => (
                <button
                  key={slot}
                  type="button"
                  className="model-worn-chip"
                  onClick={() => removeSlotFromModel(slot)}
                  title={`Take off ${wItem.name}`}
                >
                  <span>{wItem.name}</span>
                  <X size={12} />
                </button>
              ))}
              <button type="button" className="model-clear-btn" onClick={clearModel}>
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Active Piece Dock */}
        {activeItem && (
          <div className="rack3d-dock">
            <div className="rack3d-dock-top">
              <div
                className="rack3d-dock-thumb"
                onClick={() => onEditItem(activeItem)}
                style={{ cursor: 'pointer' }}
              >
                {activeItem.photoDataUrl ? (
                  <img src={activeItem.photoDataUrl} alt={activeItem.name} />
                ) : (
                  <span
                    className="swatch-disc"
                    style={{
                      width: 28,
                      height: 28,
                      backgroundColor: activeItem.colorHex || '#d8c8b0',
                    }}
                  />
                )}
              </div>

              <div className="rack3d-dock-info" onClick={() => onEditItem(activeItem)}>
                <div className="rack3d-dock-name">{activeItem.name}</div>
                <div className="rack3d-dock-meta">
                  <span style={{ textTransform: 'capitalize' }}>
                    {activeItem.category} · {activeItem.color}
                  </span>
                  <span>
                    · {activeItem.wearCount || 0}× worn · {formatLastWorn(activeItem.lastWornAt)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className={`rack3d-fav-btn ${activeItem.favorite ? 'is-fav' : ''}`}
                onClick={() => onToggleFavorite(activeItem)}
                aria-label={activeItem.favorite ? 'Remove favorite' : 'Favorite piece'}
              >
                <Heart size={18} fill={activeItem.favorite ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="rack3d-dock-actions" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`care-pill ${stage.id}`}
                onClick={() => onCycleCare(activeItem)}
                title="Tap to advance care stage"
              >
                <span className={`status-dot ${stage.id}`} />
                {stage.label}
              </button>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${activeIsWorn ? 'btn-danger' : 'btn-primary'}`}
                  onClick={() => suitUpItem(activeItem)}
                >
                  <User size={13} /> {activeIsWorn ? 'Take Off' : 'Suit Up'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onQuickWear(activeItem)}
                >
                  <Sparkles size={13} /> +1 Wear
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onEditItem(activeItem)}
                >
                  <Pencil size={13} /> Edit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
