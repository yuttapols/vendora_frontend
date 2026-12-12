import {
  CanvasTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Raycaster,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from 'three';
import { CARD_STYLES, drawCard, type CardLabels } from './card-art';
import { cardAt, cardProgress, dropOffset, easeShare, fanPose, lerp, sectionProgress } from './pose';

const W = 1.586;
const H = 1;
const THICK = 0.022;
const FOV = 28;
const CAMERA_Z = 12;
/** World height the camera sees at z = 0. */
const VIEW_H = 2 * CAMERA_Z * Math.tan((FOV * Math.PI) / 360);

/** How much room each layout needs, in card units, and how the whole group is turned. */
const STACK = { wide: 2.15, high: 3.7, rx: 0.5, ry: -0.62, rz: 0.05 };
const FAN = { wide: 4.55, high: 2.6, rx: -0.06, ry: -0.16, rz: 0 };

function roundedCard(): Shape {
  const r = 0.075;
  const [x, y] = [-W / 2, -H / 2];
  const s = new Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + W - r, y).quadraticCurveTo(x + W, y, x + W, y + r);
  s.lineTo(x + W, y + H - r).quadraticCurveTo(x + W, y + H, x + W - r, y + H);
  s.lineTo(x + r, y + H).quadraticCurveTo(x, y + H, x, y + H - r);
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return s;
}

export interface SceneOptions {
  canvas: HTMLCanvasElement;
  /** The two places in the page the cards sit in: hero, then section 01. */
  slots: [HTMLElement, HTMLElement];
  labels: CardLabels;
  /** Reduced motion: each layout is a still picture that changes at the halfway point. */
  still: boolean;
}

/** One set of cards behind the page that follows its slots as the page scrolls. Returns the clean-up. */
export function startScene({ canvas, slots, labels, still }: SceneOptions): () => void {
  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 50);
  camera.position.z = CAMERA_Z;

  scene.add(new HemisphereLight('#f2efff', '#2a1f55', 1.5));
  const key = new DirectionalLight('#ffffff', 2.6);
  key.position.set(-3, 6, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6;
  key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 20 });
  const rim = new PointLight('#8d7bff', 26, 20);
  rim.position.set(4, 1, -3);
  scene.add(key, rim);

  const count = window.innerWidth < 768 ? 6 : 9;
  const shape = roundedCard();
  const body = new ExtrudeGeometry(shape, {
    depth: THICK,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  body.translate(0, 0, -THICK / 2);
  const face = new ShapeGeometry(shape, 8);
  const uv = face.attributes.uv!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + 0.5, uv.getY(i) / H + 0.5);
  face.translate(0, 0, THICK / 2 + 0.0075);

  const materials = CARD_STYLES.map((style) => {
    const map = new CanvasTexture(drawCard(style, labels));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const surface = { metalness: style.metalness * 0.5, roughness: style.roughness };
    return {
      face: new MeshStandardMaterial({ map, ...surface }),
      body: new MeshStandardMaterial({ color: style.base, ...surface }),
    };
  });

  const group = new Group();
  scene.add(group);
  const cards = Array.from({ length: count }, (_, i) => {
    const m = materials[i % materials.length]!;
    const card = new Group();
    const bodyMesh = new Mesh(body, m.body);
    const faceMesh = new Mesh(face, m.face);
    bodyMesh.castShadow = bodyMesh.receiveShadow = faceMesh.receiveShadow = true;
    bodyMesh.userData.index = faceMesh.userData.index = i;
    card.add(bodyMesh, faceMesh);
    group.add(card);
    return { card, fanTurn: fanPose(i, count).rz, raise: 0 };
  });

  // Pointer: hover lifts one card, dragging turns them all and lets go gently.
  const pointer = new Vector2(2, 2);
  const ray = new Raycaster();
  let hovered = -1;
  let drag: { x: number; turn: number } | null = null;
  let turn = 0;
  const onMove = (e: PointerEvent) => {
    if (drag) turn = drag.turn + (e.clientX - drag.x) * 0.008;
    if (e.pointerType === 'mouse') pointer.set((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2);
  };
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, turn };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onUp = () => {
    drag = null;
  };
  const onLeave = () => {
    pointer.set(2, 2);
    hovered = -1;
  };
  const listeners = {
    pointermove: onMove,
    pointerdown: onDown,
    pointerup: onUp,
    pointercancel: onUp,
    pointerleave: onLeave,
  };
  if (!still)
    for (const slot of slots)
      for (const [type, fn] of Object.entries(listeners)) slot.addEventListener(type, fn as EventListener);

  let width = 0;
  let height = 0;
  const resize = () => {
    // clientWidth leaves out the scrollbar and, unlike innerHeight, does not jump with a phone's address bar.
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(() => {
    resize();
    if (still) draw(0);
  });

  const started = performance.now();
  let previous = started;
  let blank = false;

  function draw(now: number) {
    const rects = slots.map((s) => s.getBoundingClientRect()) as [DOMRect, DOMRect];
    const [a, b] = rects.map((r) => ({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
      w: r.width,
      h: r.height,
    })) as [{ x: number; y: number; w: number; h: number }, { x: number; y: number; w: number; h: number }];
    let progress = sectionProgress(a.y, b.y, height / 2);
    if (still) progress = Math.round(progress);

    const gone = b.y + b.h < -height * 0.2;
    if (gone) {
      if (!blank) renderer.clear();
      blank = true;
      return;
    }
    blank = false;

    const elapsed = now - previous;
    previous = now;
    const ms = now - started;
    const t = still ? 0 : ms / 1000;
    const ease = (from: number, to: number, speed: number) => lerp(from, to, easeShare(speed, elapsed));

    const perPx = VIEW_H / height;
    const fit = (slot: { w: number; h: number }, need: { wide: number; high: number }) =>
      Math.min((slot.w * perPx) / need.wide, (slot.h * perPx) / need.high);
    group.position.set(
      (lerp(a.x, b.x, progress) - width / 2) * perPx,
      (height / 2 - lerp(a.y, b.y, progress)) * perPx,
      0,
    );
    group.scale.setScalar(lerp(fit(a, STACK), fit(b, FAN), progress));
    if (!drag) turn = ease(turn, Math.round(turn / (Math.PI * 2)) * Math.PI * 2, 2.2);
    group.rotation.set(
      lerp(STACK.rx, FAN.rx, progress),
      lerp(STACK.ry, FAN.ry, progress) + turn + Math.sin(t * 0.35) * 0.05,
      lerp(STACK.rz, FAN.rz, progress),
    );

    cards.forEach((entry, i) => {
      const { card, fanTurn } = entry;
      const p = cardProgress(progress, i, count);
      entry.raise = ease(entry.raise, i === hovered ? 1 : 0, 9);
      const drop = still ? 0 : dropOffset(ms, i, count);
      const float = still ? 0 : Math.sin(t * 0.9 + i * 0.4) * 0.022;
      const { at, turn: cardTurn } = cardAt(progress, i, count);
      card.visible = drop < 1;
      card.quaternion.copy(cardTurn);
      // A raised card slides towards the viewer in the stack, and outwards in the fan.
      card.position.set(
        at.x - Math.sin(fanTurn) * entry.raise * 0.25 * p,
        at.y + drop * 5 + float + entry.raise * 0.2 * p,
        at.z + entry.raise * 0.42 * (1 - p),
      );
    });

    if (!still && !drag && pointer.x <= 1) {
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(group.children, true)[0];
      hovered = hit ? (hit.object.userData.index as number) : -1;
    }
    renderer.render(scene, camera);
  }

  resize();
  observer.observe(canvas);
  let frame = 0;
  const loop = (now: number) => {
    // A hidden tab gets no frames, so nothing is drawn there.
    frame = requestAnimationFrame(loop);
    draw(now);
  };
  const onScroll = () => draw(0);
  if (still) {
    draw(0);
    window.addEventListener('scroll', onScroll, { passive: true });
  } else frame = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', onScroll);
    observer.disconnect();
    for (const slot of slots)
      for (const [type, fn] of Object.entries(listeners)) slot.removeEventListener(type, fn as EventListener);
    for (const m of materials) {
      m.face.map?.dispose();
      m.face.dispose();
      m.body.dispose();
    }
    body.dispose();
    face.dispose();
    key.dispose();
    renderer.dispose();
  };
}
