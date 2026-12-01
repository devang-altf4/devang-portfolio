import * as THREE from "three";
import { type Module } from "@/content/site";
import { chipX, randomSource, stations } from "./pipelineBoard";
import { previews } from "./pipelinePreviews";
import { holoFragment, planeVertex, sparkFragment, sparkVertex } from "./pipelineShaders";

function box(width: number, height: number, depth: number, material: THREE.Material) {
  return new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
}

function chipLabel(label: string, color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext("2d")!;
  context.strokeStyle = color;
  context.globalAlpha = 0.42;
  context.lineWidth = 3;
  context.strokeRect(44, 35, 424, 186);
  for (let x = 56; x < 460; x += 17) {
    context.fillStyle = color;
    context.fillRect(x, 48, 7, 4);
    context.fillRect(x, 204, 7, 4);
  }
  context.globalAlpha = 1;
  context.font = 'bold 39px "Chakra Petch", monospace';
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label.toUpperCase(), 256, 129, 391);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d")!;
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.12, "rgba(255,255,255,.7)");
  gradient.addColorStop(0.35, "rgba(255,255,255,.22)");
  gradient.addColorStop(0.68, "rgba(255,255,255,.045)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export function makeGlow(texture: THREE.Texture, color: THREE.ColorRepresentation, opacity: number) {
  return new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture, color, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
}

export function makeChip(
  scene: THREE.Scene, module: Module, index: number, glowMap: THREE.Texture, blank: THREE.Texture,
) {
  const x = chipX[index];
  const z = -stations[index];
  const color = new THREE.Color(module.color);
  const root = new THREE.Group();
  root.position.set(x, 0, z);
  scene.add(root);

  const socketMaterial = new THREE.MeshStandardMaterial({ color: "#201a32", roughness: 0.73, metalness: 0.34 });
  const pinMaterial = new THREE.MeshStandardMaterial({ color: "#a4916f", emissive: color, emissiveIntensity: 0.04, metalness: 0.6, roughness: 0.27 });
  const edgeMaterial = new THREE.MeshBasicMaterial({ color, opacity: 0.12, transparent: true, depthWrite: false });
  const lidMaterial = new THREE.MeshStandardMaterial({ color: "#282237", roughness: 0.51, metalness: 0.55 });
  const socket = box(2.93, 0.15, 2.47, socketMaterial);
  socket.position.y = 0.09;
  const base = box(2.63, 0.36, 2.13, socketMaterial);
  base.position.y = 0.27;
  const seam = box(2.67, 0.028, 2.17, edgeMaterial);
  seam.position.y = 0.457;
  root.add(socket, base, seam);

  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(), pinMaterial, 30);
  const pin = new THREE.Object3D();
  let pinIndex = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      pin.position.set(side * 1.48, 0.098, (i - 3.5) * 0.26);
      pin.scale.set(0.63, 0.095, 0.105);
      pin.updateMatrix();
      pins.setMatrixAt(pinIndex++, pin.matrix);
    }
    for (let i = 0; i < 7; i++) {
      pin.position.set((i - 3) * 0.32, 0.098, side * 1.24);
      pin.scale.set(0.118, 0.095, 0.46);
      pin.updateMatrix();
      pins.setMatrixAt(pinIndex++, pin.matrix);
    }
  }
  root.add(pins);

  const lid = new THREE.Group();
  lid.position.set(0, 0.47, -1.08);
  const cap = box(2.67, 0.16, 2.17, lidMaterial);
  cap.position.set(0, 0.09, 1.08);
  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(2.35, 1.88).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: chipLabel(module.label, module.color), transparent: true, depthWrite: false, opacity: 0.77 }),
  );
  label.position.set(0, 0.177, 1.08);
  lid.add(cap, label);
  root.add(lid);

  const aura = makeGlow(glowMap, color, 0);
  aura.position.set(0, 0.33, 0.7);
  aura.scale.set(5, 2.4, 1);
  aura.renderOrder = 3;
  root.add(aura);

  const glowGround = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: glowMap, color, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  glowGround.position.y = 0.043;
  root.add(glowGround);

  const preview = previews[module.slug];
  const screenSize = module.slug === "mobile" ? [1.47, 2.67] : [3.49, 2.22];
  const [width, height] = screenSize;
  const display = new THREE.Group();
  display.position.set(0, 1.8, 0.86);
  display.rotation.y = 0.22;
  display.visible = false;
  root.add(display);

  const screenMaterial = new THREE.ShaderMaterial({
    vertexShader: planeVertex, fragmentShader: holoFragment,
    uniforms: {
      capture: { value: blank }, tint: { value: color }, strength: { value: 0 },
      phase: { value: 0 }, time: { value: 0 }, screenAspect: { value: width / height }, imageAspect: { value: preview.aspect },
    },
    side: THREE.DoubleSide, transparent: true, toneMapped: false, depthWrite: false,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMaterial);
  screen.renderOrder = 5;
  display.add(screen);
  const borderMaterial = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  for (const side of [-1, 1]) {
    const horizontal = box(width + 0.17, 0.026, 0.046, borderMaterial);
    horizontal.position.y = side * (height / 2 + 0.08);
    const vertical = box(0.022, height + 0.17, 0.046, borderMaterial);
    vertical.position.x = side * (width / 2 + 0.08);
    display.add(horizontal, vertical);
  }

  const count = 33;
  const particlePositions = new Float32Array(count * 3);
  const particleEnergy = new Float32Array(count);
  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3).setUsage(THREE.DynamicDrawUsage));
  particleGeometry.setAttribute("strength", new THREE.BufferAttribute(particleEnergy, 1).setUsage(THREE.DynamicDrawUsage));
  const sparkMaterial = new THREE.ShaderMaterial({
    vertexShader: sparkVertex, fragmentShader: sparkFragment,
    uniforms: { tint: { value: color }, density: { value: 1 } },
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
  });
  const sparks = new THREE.Points(particleGeometry, sparkMaterial);
  sparks.frustumCulled = false;
  sparks.renderOrder = 4;
  sparks.visible = false;
  root.add(sparks);
  const random = randomSource(672 + index);
  const velocities = Array.from({ length: count }, (_, i) => {
    const angle = i / count * Math.PI * 2 + random() * 0.9;
    return { angle, speed: 0.9 + random() * 2.6, rise: 0.6 + random() * 2.8, life: 0.3 + random() * 0.56 };
  });

  return {
    x, z, preview, lid, aura, display, screenSize, screenMaterial, borderMaterial, edgeMaterial, pinMaterial, glowGround,
    sparks, sparkMaterial, particleGeometry, particlePositions, particleEnergy, velocities,
    poster: null as THREE.Texture | null,
    video: null as HTMLVideoElement | null,
    videoTexture: null as THREE.VideoTexture | null,
    opening: 0,
    sparkedAt: -Infinity,
  };
}
