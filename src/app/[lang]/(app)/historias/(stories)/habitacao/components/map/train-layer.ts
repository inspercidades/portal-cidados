import mapboxgl, {
  type CustomLayerInterface,
  type Map as MapboxMap,
} from "mapbox-gl";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import {
  TRAIN_ALTITUDE,
  TRAIN_FADE_MS,
  TRAIN_LAYER_ID,
  TRAIN_LENGTH_M,
  TRAIN_MODEL_SCALE,
  TRAIN_MODEL_URL,
  trainCenterProgress,
} from "./map-config";
import type { Route } from "./rail-path";

export type TrainLayer = CustomLayerInterface & {
  setVisible: (visible: boolean) => void;
  setProgress: (progress: number) => void;
  /**
   * Altitude of the middle of the model, in metres. The camera aims there
   * so the train, flying above the zones, sits in the middle of the frame.
   */
  focusAltitude: () => number;
};

export function createTrainLayer(map: MapboxMap, route: Route): TrainLayer {
  const camera = new THREE.Camera();
  const scene = new THREE.Scene();
  let renderer: THREE.WebGLRenderer | null = null;
  let progress = 0;
  let modelHeight = 0;
  const materials: THREE.Material[] = [];

  const anchor = mapboxgl.MercatorCoordinate.fromLngLat(
    route.pointAt(0),
    TRAIN_ALTITUDE,
  );
  const meters = anchor.meterInMercatorCoordinateUnits();
  const local = new THREE.Matrix4()
    .makeTranslation(anchor.x, anchor.y, anchor.z ?? 0)
    .scale(new THREE.Vector3(meters, -meters, meters))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));

  const pivot = new THREE.Group();
  scene.add(pivot);

  const focusAltitude = () =>
    TRAIN_ALTITUDE + (modelHeight ? modelHeight / 2 : 250);
  const applyProgress = () => {
    const along = trainCenterProgress(progress);
    const coord = mapboxgl.MercatorCoordinate.fromLngLat(
      route.pointAt(along),
      TRAIN_ALTITUDE,
    );
    pivot.position.set(
      (coord.x - anchor.x) / meters,
      0,
      (coord.y - anchor.y) / meters,
    );
    // directionAt is [east, north]; the local frame has +x east and +z south.
    const [east, north] = route.directionAt(along);
    pivot.rotation.y = Math.atan2(north, east);
  };
  applyProgress();

  // Fade in and out instead of popping.
  let opacity = 0;
  let target = 0;
  let fadeRaf = 0;
  let last = 0;
  const applyOpacity = () => {
    for (const material of materials) material.opacity = opacity;
  };
  const fade = (now: number) => {
    const dt = last ? Math.min(100, now - last) : 16;
    last = now;
    const step = dt / TRAIN_FADE_MS;
    opacity =
      target > opacity
        ? Math.min(target, opacity + step)
        : Math.max(target, opacity - step);
    applyOpacity();
    map.triggerRepaint();
    if (opacity !== target) {
      fadeRaf = requestAnimationFrame(fade);
    } else {
      fadeRaf = 0;
      last = 0;
    }
  };

  return {
    id: TRAIN_LAYER_ID,
    type: "custom",
    renderingMode: "3d",
    setVisible(next: boolean) {
      const value = next ? 1 : 0;
      if (value === target) return;
      target = value;
      if (!fadeRaf) fadeRaf = requestAnimationFrame(fade);
    },
    setProgress(next: number) {
      if (next === progress) return;
      progress = next;
      applyProgress();
      if (opacity > 0) map.triggerRepaint();
    },
    focusAltitude,
    onAdd(_map, gl) {
      scene.add(new THREE.AmbientLight(0xffffff, 1.8));
      const light = new THREE.DirectionalLight(0xffffff, 2.4);
      light.position.set(0.5, 1, 0.8);
      scene.add(light);

      new GLTFLoader().load(TRAIN_MODEL_URL, (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const factor =
          (TRAIN_LENGTH_M / Math.max(size.x, size.y, size.z)) *
          TRAIN_MODEL_SCALE;
        model.scale.setScalar(factor);
        if (size.z > size.x) model.rotation.y = Math.PI / 2;
        const fitted = new THREE.Box3().setFromObject(model);
        model.position.x -= (fitted.min.x + fitted.max.x) / 2;
        model.position.z -= (fitted.min.z + fitted.max.z) / 2;
        model.position.y -= fitted.min.y;
        modelHeight = fitted.max.y - fitted.min.y;
        applyProgress();
        model.traverse((node) => {
          const mesh = node as THREE.Mesh;
          if (!mesh.isMesh) return;
          const list = Array.isArray(mesh.material)
            ? mesh.material
            : [mesh.material];
          for (const material of list) {
            material.transparent = true;
            materials.push(material);
          }
        });
        applyOpacity();
        pivot.add(model);
        map.triggerRepaint();
      });

      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true,
      });
      renderer.autoClear = false;
    },
    onRemove() {
      cancelAnimationFrame(fadeRaf);
    },
    render(_gl, matrix) {
      if (!renderer || opacity <= 0) return;
      const projection = new THREE.Matrix4().fromArray(matrix);
      camera.projectionMatrix = projection.multiply(local);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
}
