import mapboxgl, { type CustomLayerInterface, type Map as MapboxMap } from "mapbox-gl";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import {
  LINHA6_ROUTE,
  TRAIN_ALTITUDE,
  TRAIN_LAYER_ID,
  TRAIN_LENGTH_M,
  TRAIN_MODEL_URL,
} from "./map-config";

export type TrainLayer = CustomLayerInterface & {
  setVisible: (visible: boolean) => void;
  setProgress: (progress: number) => void;
};

export function createTrainLayer(map: MapboxMap): TrainLayer {
  const camera = new THREE.Camera();
  const scene = new THREE.Scene();
  let renderer: THREE.WebGLRenderer | null = null;
  let visible = false;
  let progress = 0;

  const anchor = mapboxgl.MercatorCoordinate.fromLngLat(
    LINHA6_ROUTE[0],
    TRAIN_ALTITUDE,
  );
  const meters = anchor.meterInMercatorCoordinateUnits();
  const local = new THREE.Matrix4()
    .makeTranslation(anchor.x, anchor.y, anchor.z ?? 0)
    .scale(new THREE.Vector3(meters, -meters, meters))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));

  const points = LINHA6_ROUTE.map(([lng, lat]) => {
    const coord = mapboxgl.MercatorCoordinate.fromLngLat(
      [lng, lat],
      TRAIN_ALTITUDE,
    );
    return { x: (coord.x - anchor.x) / meters, z: (coord.y - anchor.y) / meters };
  });
  const cumulative: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dz = points[i].z - points[i - 1].z;
    cumulative.push(cumulative[i - 1] + Math.hypot(dx, dz));
  }
  const total = cumulative[cumulative.length - 1] || 1;

  const pointAt = (p: number) => {
    const distance = Math.max(0, Math.min(1, p)) * total;
    let i = 1;
    while (i < cumulative.length - 1 && cumulative[i] < distance) i++;
    const span = cumulative[i] - cumulative[i - 1] || 1;
    const t = (distance - cumulative[i - 1]) / span;
    const a = points[i - 1];
    const b = points[i];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    return {
      x: a.x + dx * t,
      z: a.z + dz * t,
      dx: dx / len,
      dz: dz / len,
    };
  };

  const pivot = new THREE.Group();
  scene.add(pivot);

  const applyProgress = () => {
    const point = pointAt(progress);
    pivot.position.set(point.x, 0, point.z);
    pivot.rotation.y = Math.atan2(-point.dz, point.dx);
  };

  return {
    id: TRAIN_LAYER_ID,
    type: "custom",
    renderingMode: "3d",
    setVisible(next: boolean) {
      visible = next;
      map.triggerRepaint();
    },
    setProgress(next: number) {
      if (next === progress) return;
      progress = next;
      applyProgress();
      if (visible) map.triggerRepaint();
    },
    onAdd(_map, gl) {
      scene.add(new THREE.AmbientLight(0xffffff, 1.8));
      const light = new THREE.DirectionalLight(0xffffff, 2.4);
      light.position.set(0.5, 1, 0.8);
      scene.add(light);

      new GLTFLoader().load(TRAIN_MODEL_URL, (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const factor = TRAIN_LENGTH_M / Math.max(size.x, size.y, size.z);
        model.scale.setScalar(factor);
        if (size.z > size.x) model.rotation.y = Math.PI / 2;
        const fitted = new THREE.Box3().setFromObject(model);
        model.position.x -= (fitted.min.x + fitted.max.x) / 2;
        model.position.z -= (fitted.min.z + fitted.max.z) / 2;
        model.position.y -= fitted.min.y;
        pivot.add(model);
        applyProgress();
        map.triggerRepaint();
      });

      renderer = new THREE.WebGLRenderer({
        canvas: map.getCanvas(),
        context: gl,
        antialias: true,
      });
      renderer.autoClear = false;
    },
    render(_gl, matrix) {
      if (!renderer || !visible) return;
      const projection = new THREE.Matrix4().fromArray(matrix);
      camera.projectionMatrix = projection.multiply(local);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };
}
