
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

let scene;
let camera;
let renderer;
let controls;
let connection;
let containerRef;
let resizeObserver;

const blochGroups = [];
const VECTOR_EPSILON = 0.00001;

export function createBlochScene(container) {
  // Clean up an existing scene before creating another one.
  disposeBlochScene();

  containerRef = container;
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#090d16");

  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);

  camera = new THREE.PerspectiveCamera(
    45,
    width / height,
    0.1,
    100
  );

  camera.position.set(0, 1.3, 6);

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4;
  controls.maxDistance = 10;

  // Lighting
  scene.add(new THREE.AmbientLight(0xffffff, 1.5));

  const light = new THREE.PointLight(0x65cfff, 30);
  light.position.set(2, 4, 5);
  scene.add(light);

  // Two Bloch spheres
  createSphere(-1.6, 0x00d6b2);
  createSphere(1.6, 0x4ca8ff);

  // ZZ interaction indicator
  const connectionGeometry =
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.5, 0, 0),
      new THREE.Vector3(0.5, 0, 0)
    ]);

  connection = new THREE.Line(
    connectionGeometry,
    new THREE.LineBasicMaterial({
      color: 0xf0b84c,
      transparent: true,
      opacity: 0.2
    })
  );

  scene.add(connection);

  // Resize handling
  resizeObserver = new ResizeObserver(() => {
    if (!containerRef || !camera || !renderer) return;

    const newWidth = Math.max(containerRef.clientWidth, 1);
    const newHeight = Math.max(containerRef.clientHeight, 1);

    camera.aspect = newWidth / newHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(newWidth, newHeight);
  });

  resizeObserver.observe(container);

  // Rendering loop.
  // This loop intentionally continues; circuit animation is controlled
  // separately by main.js.
  function render() {
    if (!renderer || !scene || !camera) return;

    renderer.setAnimationLoop(() => {
      controls?.update();
      renderer.render(scene, camera);
    });
  }

  render();
}

function createSphere(x, color) {
  const group = new THREE.Group();
  group.position.x = x;

  // Wireframe sphere
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 48),
    new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity: 0.3
    })
  );

  group.add(sphere);

  // Equatorial ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1, 0.008, 8, 100),
    new THREE.MeshBasicMaterial({ color })
  );

  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  // X, Y and Z axes
  const axes = [
    {
      start: [-1.2, 0, 0],
      end: [1.2, 0, 0],
      color: 0xef6666
    },
    {
      start: [0, -1.2, 0],
      end: [0, 1.2, 0],
      color: 0x61d99d
    },
    {
      start: [0, 0, -1.2],
      end: [0, 0, 1.2],
      color: 0x60aaff
    }
  ];

  axes.forEach(axis => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...axis.start),
      new THREE.Vector3(...axis.end)
    ]);

    const line = new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({ color: axis.color })
    );

    group.add(line);
  });

  // Axis and basis-state labels
  addLabel(group, "X", 1.25, 0, 0);
  addLabel(group, "Y", 0, 1.25, 0);
  addLabel(group, "Z", 0, 0, 1.25);
  addLabel(group, "|0⟩", 0, 0, 1.4);
  addLabel(group, "|1⟩", 0, 0, -1.4);

  scene.add(group);

  blochGroups.push({
    group,
    color
  });
}

function addLabel(group, text, x, y, z) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;

  const ctx = canvas.getContext("2d");

  ctx.font = "bold 54px Arial";
  ctx.fillStyle = "#e0e8f2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 64);

  const texture = new THREE.CanvasTexture(canvas);

  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    })
  );

  sprite.position.set(x, y, z);
  sprite.scale.set(0.42, 0.21, 1);

  group.add(sprite);
}

// Update the two displayed Bloch vectors.
export function updateBlochVectors(vector1, vector2) {
  const vectors = [vector1, vector2];

  vectors.forEach((vector, index) => {
    const item = blochGroups[index];

    if (!item || !vector) return;

    const oldArrow = item.group.getObjectByName("stateVector");

    if (oldArrow) {
      item.group.remove(oldArrow);

      oldArrow.traverse(object => {
        object.geometry?.dispose();

        if (Array.isArray(object.material)) {
          object.material.forEach(material => material.dispose());
        } else {
          object.material?.dispose();
        }
      });
    }

    const direction = new THREE.Vector3(
      Number(vector.x) || 0,
      Number(vector.y) || 0,
      Number(vector.z) || 0
    );

    const length = direction.length();

    if (length < VECTOR_EPSILON) return;

    const arrow = new THREE.ArrowHelper(
      direction.clone().normalize(),
      new THREE.Vector3(0, 0, 0),
      Math.min(length, 1),
      item.color,
      0.16,
      0.09
    );

    arrow.name = "stateVector";
    item.group.add(arrow);
  });
}

// Update the visual indicator for the ZZ interaction.
export function updateInteraction(gamma) {
  if (!connection) return;

  const angle = Number(gamma);

  if (!Number.isFinite(angle)) return;

  const strength = Math.abs(Math.sin(angle));

  connection.material.opacity = 0.2 + strength * 0.8;

  connection.material.color.setHSL(
    0.12,
    0.9,
    0.5 + strength * 0.15
  );
}

// Dispose of the scene when leaving or recreating the level.
export function disposeBlochScene() {
  if (renderer) {
    renderer.setAnimationLoop(null);
  }

  resizeObserver?.disconnect();
  resizeObserver = null;

  controls?.dispose();
  controls = null;

  if (scene) {
    scene.traverse(object => {
      object.geometry?.dispose();

      if (Array.isArray(object.material)) {
        object.material.forEach(material => {
          material.map?.dispose();
          material.dispose();
        });
      } else if (object.material) {
        object.material.map?.dispose();
        object.material.dispose();
      }
    });
  }

  if (renderer) {
    renderer.dispose();

    if (renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }
  }

  renderer = null;
  camera = null;
  scene = null;
  connection = null;
  containerRef = null;

  blochGroups.length = 0;
}
