import * as THREE from "three";
import { modules } from "@/content/site";
import { planeVertex, stripFragment } from "./pipelineShaders";

export const volt = new THREE.Color("#facc15");
export const busX = 1.72;
export const stations = [0, 12, 24, 36];
export const chipX = [-0.65, -0.22, -0.72, -0.38];

type Point = [x: number, z: number];
type Part = { x: number; y: number; z: number; sx: number; sy: number; sz: number };

export function makeTrace(paths: Point[][], width: number, material: THREE.Material, y = 0.024) {
  const vertices: number[] = [];
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [ax, az] = path[i - 1];
      const [bx, bz] = path[i];
      const radius = width / (2 * Math.hypot(bx - ax, bz - az));
      const x = (bz - az) * radius;
      const z = (ax - bx) * radius;
      vertices.push(
        ax - x, y, az - z, bx + x, y, bz + z, bx - x, y, bz - z,
        ax - x, y, az - z, ax + x, y, az + z, bx + x, y, bz + z,
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  return new THREE.Mesh(geometry, material);
}

function instances(geometry: THREE.BufferGeometry, material: THREE.Material, parts: Part[]) {
  const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
  const transform = new THREE.Object3D();
  parts.forEach(({ x, y, z, sx, sy, sz }, index) => {
    transform.position.set(x, y, z);
    transform.scale.set(sx, sy, sz);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  return mesh;
}

export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function makeBoard(scene: THREE.Scene) {
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(16.8, 0.38, 58),
    new THREE.MeshStandardMaterial({ color: "#121022", roughness: 0.72, metalness: 0.36 }),
  );
  board.position.set(0, -0.23, -18);
  scene.add(board);

  const grid = new THREE.GridHelper(58, 116, "#1a1730", "#1a1730");
  grid.scale.x = 16.7 / 58;
  grid.position.set(0, -0.034, -18);
  grid.material.transparent = true;
  grid.material.opacity = 0.36;
  scene.add(grid);

  const dullTrace = new THREE.MeshBasicMaterial({ color: "#2b2542", side: THREE.DoubleSide });
  const copperTrace = new THREE.MeshBasicMaterial({ color: "#55452d", side: THREE.DoubleSide });
  const busTrace = new THREE.MeshBasicMaterial({ color: "#604a20", side: THREE.DoubleSide });
  const routes: Point[][] = [];
  const copper: Point[][] = [];
  const pads: Part[] = [];
  const blocks: Part[] = [];
  const terminals: Part[] = [];
  const random = randomSource(7021);
  const addPad = (x: number, z: number, scale: number) => {
    pads.push({ x, y: 0.029, z, sx: scale, sy: 1, sz: scale });
  };

  for (const side of [-1, 1]) {
    const first: Point = [side * 7.95, 9.4];
    const last: Point = [side * 7.95, -45.4];
    copper.push([first, last]);
    routes.push([[side * 7.72, 8.6], [side * 7.72, -44.8]]);
    for (let i = 0; i < 40; i++) {
      const z = 8.2 - i * 1.32 + random() * 0.44;
      const x = (7.56 - random() * 0.52) * side;
      const inner = (2.64 + random() * 2.45) * side;
      const path: Point[] = [[x, z], [x - side * 0.53, z], [x - side * 1.18, z - 0.65], [inner + side * 0.7, z - 0.65], [inner, z - 1.35]];
      (i % 4 === 0 ? copper : routes).push(path);
      addPad(x, z, 0.7 + random() * 0.56);
      addPad(inner, z - 1.35, 0.58 + random() * 0.68);
      addPad(inner + side * 0.34, z - 0.36, 0.40);
      for (let row = 0; row < 2; row++) {
        const px = (2.62 + random() * 4.62) * side;
        const pz = z + row * 0.44;
        const sx = 0.12 + random() * 0.35;
        const sz = 0.15 + random() * 0.24;
        const sy = 0.045 + random() * 0.17;
        blocks.push({ x: px, y: sy / 2, z: pz, sx, sy, sz });
        for (const end of [-1, 1]) {
          terminals.push({ x: px + sx * 0.47 * end, y: sy * 0.45, z: pz, sx: sx * 0.21, sy, sz: sz * 1.06 });
        }
      }
    }
  }

  const padGeometry = new THREE.RingGeometry(0.041, 0.111, 12).rotateX(-Math.PI / 2);
  scene.add(
    makeTrace(routes, 0.031, dullTrace),
    makeTrace(copper, 0.038, copperTrace),
    instances(padGeometry, new THREE.MeshBasicMaterial({ color: "#7b6545", side: THREE.DoubleSide }), pads),
    instances(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: "#29233b", roughness: 0.7 }), blocks),
    instances(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: "#887666", metalness: 0.6 }), terminals),
    makeTrace([[[busX, 10], [busX, -46.6]]], 0.135, busTrace),
    makeTrace([[[busX + 0.25, 10], [busX + 0.25, -46.6]], [[busX - 0.25, 10], [busX - 0.25, -46.6]]], 0.026, copperTrace),
  );

  const liveBus = new THREE.Mesh(
    new THREE.PlaneGeometry(0.121, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: volt, opacity: 0.31, transparent: true, depthWrite: false }),
  );
  liveBus.position.set(busX, 0.034, 0);
  scene.add(liveBus);

  const branches = stations.map((station, index) => {
    const z = -station;
    const x = chipX[index];
    const paths: Point[][] = [
      [[busX, z], [busX - 0.37, z], [busX - 0.72, z + 0.35], [x, z + 0.35]],
      [[busX - 0.25, z - 0.24], [busX - 0.63, z - 0.24], [busX - 0.88, z - 0.49], [x, z - 0.49]],
    ];
    scene.add(makeTrace(paths, 0.052, copperTrace, 0.03));
    const material = new THREE.MeshBasicMaterial({
      color: modules[index].color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide,
    });
    scene.add(makeTrace(paths, 0.058, material, 0.039));
    return material;
  });

  const tailMaterial = new THREE.ShaderMaterial({
    vertexShader: planeVertex,
    fragmentShader: stripFragment,
    uniforms: { tint: { value: volt }, strength: { value: 1.25 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(1.57, 9).rotateX(-Math.PI / 2), tailMaterial);
  tail.position.set(busX, 0.055, 0);
  tail.renderOrder = 2;
  scene.add(tail);

  return { liveBus, branches, tail };
}
