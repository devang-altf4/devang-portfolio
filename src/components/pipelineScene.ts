import * as THREE from "three";
import { modules } from "@/content/site";
import { busX, makeBoard, stations, volt } from "./pipelineBoard";
import { glowTexture, makeChip, makeGlow } from "./pipelineChip";

export type PipelineMotion = {
  progress: number;
  active: number;
  opening: number | null;
  openingTime: number;
};

export function createPipelineScene(
  canvas: HTMLCanvasElement,
  motion: PipelineMotion,
  onLost: () => void,
) {
  const context = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!context || context.isContextLost()) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: false });
  renderer.setClearColor("#080611");
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#080611", 0.052);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 70);
  const light = new THREE.DirectionalLight("#f0dcff", 2.1);
  light.position.set(2, 10, 5);
  const rim = new THREE.DirectionalLight("#a78bfa", 1.45);
  rim.position.set(-5, 7, -3);
  scene.add(new THREE.HemisphereLight("#cfb6ff", "#160c1c", 1.7), light, rim);

  const glowMap = glowTexture();
  const blank = new THREE.DataTexture(new Uint8Array([12, 9, 22, 255]), 1, 1);
  blank.needsUpdate = true;
  const loader = new THREE.TextureLoader();
  const { liveBus, branches, tail } = makeBoard(scene);
  const chips = modules.map((module, index) => makeChip(scene, module, index, glowMap, blank));
  const head = makeGlow(glowMap, volt, 1);
  const core = makeGlow(glowMap, "#fff9c9", 0.94);
  head.renderOrder = core.renderOrder = 6;
  scene.add(head, core);

  const clamp = THREE.MathUtils.clamp;
  const lerp = THREE.MathUtils.lerp;
  const projection = new THREE.Vector3();
  let snapToProgress = true;
  let distance = 0;
  let previous = 0;
  let frame = 0;
  let active = -1;
  const header = document.querySelector(".site-header");
  let mobile = false;
  let visible = false;
  let disposed = false;
  let headerHeight = -1;
  let viewObserver: IntersectionObserver | undefined;

  function setVideo(chip: (typeof chips)[number], play: boolean) {
    if (!chip.preview.video) return;
    if (!chip.video && play) {
      const video = document.createElement("video");
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = "none";
      video.src = chip.preview.video;
      chip.video = video;
    }
    if (!chip.video) return;
    if (play) {
      void chip.video.play().catch(() => {});
    } else {
      chip.video.pause();
    }
  }

  function loadPoster(chip: (typeof chips)[number]) {
    if (chip.poster) return;
    chip.poster = loader.load(chip.preview.poster, (texture) => {
      if (disposed) {
        texture.dispose();
        return;
      }
      const image = texture.image as HTMLImageElement;
      if (image.naturalHeight) chip.screenMaterial.uniforms.imageAspect.value = image.naturalWidth / image.naturalHeight;
    }, undefined, () => {});
    chip.poster.colorSpace = THREE.SRGBColorSpace;
  }

  function updateChip(chip: (typeof chips)[number], index: number, now: number, dt: number, surge: number) {
    const selected = active === index;
    const passed = motion.progress * stations.at(-1)! >= stations[index] - 0.25;
    const power = selected ? 1 : passed ? 0.19 : 0.045;
    chip.opening = lerp(chip.opening, selected ? 1 : 0, 1 - Math.exp(-dt * 6.3));
    const opening = chip.opening;
    const age = now - chip.sparkedAt;
    const reveal = clamp((age - 0.09) / 0.55, 0, 1);

    chip.pinMaterial.emissiveIntensity = lerp(chip.pinMaterial.emissiveIntensity, 0.085 + power * 1.12 + surge * 1.6, 1 - Math.exp(-dt * 9));
    chip.edgeMaterial.opacity = 0.09 + power * 0.72;
    chip.lid.rotation.x = -opening * 1.15;
    chip.lid.position.y = 0.47 + opening * 0.1;
    chip.display.visible = opening > 0.016;
    chip.display.position.y = 0.48 + opening * (chip.screenSize[1] / 2 + 0.94);
    chip.display.scale.setScalar(0.82 + opening * 0.18);
    chip.borderMaterial.opacity = opening * (0.71 + surge * 0.26);
    chip.aura.material.opacity = power * 0.48 + surge * 0.55;
    chip.glowGround.material.opacity = power * 0.57 + surge * 0.36;
    branches[index].opacity = power * 0.75 + surge * 0.25;

    const uniforms = chip.screenMaterial.uniforms;
    uniforms.strength.value = opening * (0.98 - (1 - reveal) * (0.065 + 0.05 * Math.sin(now * 92)));
    uniforms.phase.value = reveal;
    uniforms.time.value = now;
    if (chip.video && chip.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      if (!chip.videoTexture) {
        chip.videoTexture = new THREE.VideoTexture(chip.video);
        chip.videoTexture.colorSpace = THREE.SRGBColorSpace;
      }
      uniforms.capture.value = chip.videoTexture;
      if (chip.video.videoHeight) uniforms.imageAspect.value = chip.video.videoWidth / chip.video.videoHeight;
    } else if (chip.poster?.image) {
      uniforms.capture.value = chip.poster;
    }

    chip.sparks.visible = age >= 0 && age < 0.9;
    if (chip.sparks.visible) {
      chip.velocities.forEach(({ angle, speed, rise, life }, particle) => {
        const at = particle * 3;
        chip.particlePositions[at] = Math.cos(angle) * (0.42 + age * speed);
        chip.particlePositions[at + 1] = Math.max(0.06, 0.38 + rise * age - 2.7 * age * age);
        chip.particlePositions[at + 2] = Math.sin(angle) * (0.44 + age * speed);
        chip.particleEnergy[particle] = Math.max(0, 1 - age / life);
      });
      chip.particleGeometry.attributes.position.needsUpdate = true;
      chip.particleGeometry.attributes.strength.needsUpdate = true;
    }
  }

  function render(timestamp: number) {
    frame = 0;
    if (disposed || !visible || document.hidden) return;
    const now = timestamp / 1000;
    const dt = previous ? Math.min(0.06, now - previous) : 1 / 60;
    previous = now;
    const target = motion.progress * stations.at(-1)!;
    distance = snapToProgress ? target : lerp(distance, target, 1 - Math.exp(-dt * 13));
    snapToProgress = false;

    const energized = motion.opening ?? (Math.abs(target - stations[motion.active]) < 2.2 ? motion.active : -1);
    if (active !== energized) {
      if (active >= 0) setVideo(chips[active], false);
      active = energized;
      if (active >= 0) {
        const chip = chips[active];
        chip.sparkedAt = now;
        loadPoster(chip);
        setVideo(chip, true);
      }
    }

    const opening = motion.opening === null ? 0 : clamp((now * 1000 - motion.openingTime) / 280, 0, 1);
    chips.forEach((chip, index) => updateChip(chip, index, now, dt, motion.opening === index ? opening : 0));

    const chip = chips[motion.opening ?? motion.active];
    const pulseOffset = opening ? (chip.x - busX) * opening : 0;
    head.position.set(busX + pulseOffset, 0.24 + opening * 0.44, -target);
    core.position.set(busX + pulseOffset, 0.19 + opening * 0.44, -target);
    head.scale.setScalar(2.16 + Math.sin(now * 8.3) * 0.16 + opening * 3.6);
    core.scale.setScalar(0.49 + opening * 0.64);
    liveBus.position.z = (9.8 - target) / 2;
    liveBus.scale.z = target + 9.8;
    tail.position.z = -target + 4.5;
    tail.material.uniforms.strength.value = 1.24 + opening * 1.8;

    const drift = Math.sin(now * 0.53) * 0.055;
    camera.position.set(mobile ? 3.12 : 4.85, mobile ? 4.31 : 5.06, -distance + (mobile ? 6.7 : 7.23) - opening * 0.7);
    camera.lookAt(mobile ? -0.28 : -0.41, (mobile ? 1.13 : 1.26) + opening * 0.27 + drift, -distance - (mobile ? 0.46 : 0.8));
    renderer.render(scene, camera);
    frame = requestAnimationFrame(render);
  }

  function wake() {
    if (disposed) return;
    if (!visible || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      chips.forEach((chip) => setVideo(chip, false));
    } else if (!frame) {
      if (active >= 0 && active === motion.active) setVideo(chips[active], true);
      frame = requestAnimationFrame(render);
    }
  }

  function resize() {
    const coverage = Math.round(header?.getBoundingClientRect().height ?? 0);
    if (coverage !== headerHeight) {
      headerHeight = coverage;
      viewObserver?.disconnect();
      viewObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        wake();
      }, { rootMargin: `-${headerHeight}px 0px 0px` });
      viewObserver.observe(canvas);
    }

    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    mobile = window.matchMedia("(max-width: 760px)").matches;
    const density = Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.5);
    camera.aspect = width / height;
    camera.fov = mobile ? 37 : 38;
    const offsetX = width * (mobile ? -0.065 : 0.13);
    const offsetY = mobile ? 0 : -height * 0.08;
    camera.setViewOffset(width, height, offsetX, offsetY, width, height);
    renderer.setDrawingBufferSize(width, height, density);
    chips.forEach((chip) => { chip.sparkMaterial.uniforms.density.value = density; });
  }

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(canvas);
  document.addEventListener("visibilitychange", wake);
  const lost = (event: Event) => {
    event.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);
  resize();

  return {
    synchronize() { snapToProgress = true; },
    screenBounds(index: number) {
      const chip = chips[index];
      const rect = canvas.getBoundingClientRect();
      chip.display.updateWorldMatrix(true, false);
      const [width, height] = chip.screenSize;
      const points = [-1, 1].flatMap((x) => [-1, 1].map((y) => {
        projection.set(x * width / 2, y * height / 2, 0).applyMatrix4(chip.display.matrixWorld).project(camera);
        return {
          x: rect.left + (projection.x + 1) * rect.width / 2,
          y: rect.top + (1 - projection.y) * rect.height / 2,
        };
      }));
      const left = Math.min(...points.map(({ x }) => x));
      const top = Math.min(...points.map(({ y }) => y));
      return {
        left, top,
        width: Math.max(...points.map(({ x }) => x)) - left,
        height: Math.max(...points.map(({ y }) => y)) - top,
      };
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      viewObserver?.disconnect();
      document.removeEventListener("visibilitychange", wake);
      canvas.removeEventListener("webglcontextlost", lost);
      const materials = new Set<THREE.Material>();
      const geometries = new Set<THREE.BufferGeometry>();
      const textures = new Set<THREE.Texture>([blank, glowMap]);
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments || object instanceof THREE.Points || object instanceof THREE.Sprite) {
          geometries.add(object.geometry);
          const items = Array.isArray(object.material) ? object.material : [object.material];
          items.forEach((material) => {
            materials.add(material);
            if ("map" in material && material.map instanceof THREE.Texture) textures.add(material.map);
          });
          if (object instanceof THREE.InstancedMesh) object.dispose();
        }
      });
      chips.forEach((chip) => {
        if (chip.poster) textures.add(chip.poster);
        if (chip.videoTexture) textures.add(chip.videoTexture);
        if (chip.video) {
          chip.video.pause();
          chip.video.removeAttribute("src");
          chip.video.load();
        }
      });
      textures.forEach((texture) => texture.dispose());
      materials.forEach((material) => material.dispose());
      geometries.forEach((geometry) => geometry.dispose());
      renderer.dispose();
    },
  };
}
