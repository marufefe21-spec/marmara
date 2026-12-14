import * as T from "three";

// Independent rear-facing views. Only paint glass visible from the driver's seat.
export function rearViews(parent) {
  const views = [],
    frustum = new T.Frustum(),
    projection = new T.Matrix4();
  function add(side, x, y, z, width, height, yaw) {
    const ratio = width / height;
    const camera = new T.PerspectiveCamera(side ? 33 : 18, ratio, 0.13, 1550);
    const material = new T.MeshBasicMaterial({
      color: 0xe4f3ff,
      toneMapped: false,
    });
    const pane = new T.Mesh(new T.PlaneGeometry(width, height), material);
    pane.position.set(x, y, z);
    pane.rotation.y = yaw;
    pane.userData.mirror = true;
    parent.add(pane);
    const origin = new T.Vector3(x, y, side ? z : 2.28);
    const rotation = new T.Quaternion().setFromEuler(
      new T.Euler(side ? 0.108 : 0.126, Math.PI + side * 0.32, 0, "YXZ"),
    );
    views.push({
      camera,
      pane,
      origin,
      rotation,
      ratio,
      material,
      last: -Infinity,
    });
  }
  add(0, 0, 1.316, -0.42, 0.207, 0.052, 0);
  for (const s of [-1, 1])
    add(s, s * 0.941, 1.02, -0.692, 0.216, 0.102, -s * 0.38);

  return function renderMirrors(renderer, scene, driver, root, quality) {
    const now = performance.now();
    frustum.setFromProjectionMatrix(
      projection.multiplyMatrices(
        driver.projectionMatrix,
        driver.matrixWorldInverse,
      ),
    );
    const visible = views.filter((v) => frustum.intersectsObject(v.pane));
    const width = [128, 192, 288][quality];
    const due = visible
      .filter(
        (v) =>
          v.target?.width !== width || now - v.last >= [100, 62, 40][quality],
      )
      .sort((a, b) => a.last - b.last);
    if (!due.length) return;
    const previous = renderer.getRenderTarget(),
      shadow = renderer.shadowMap.needsUpdate;
    root.visible = false;
    renderer.shadowMap.needsUpdate = false;
    try {
      // Stagger updates on phones; initialize newly visible mirrors immediately.
      for (const [i, v] of due.entries()) {
        if (i > 0 && quality < 2 && v.target) continue;
        if (v.target?.width !== width) {
          v.target?.dispose();
          v.target = new T.WebGLRenderTarget(
            width,
            Math.round(width / v.ratio),
          );
          const tex = v.target.texture;
          tex.repeat.x = -1;
          tex.offset.x = 1;
          v.material.map = tex;
          v.material.needsUpdate = true;
        }
        v.camera.position.copy(v.origin).applyMatrix4(root.matrixWorld);
        v.camera.quaternion.copy(root.quaternion).multiply(v.rotation);
        renderer.setRenderTarget(v.target);
        renderer.render(scene, v.camera);
        v.last = now;
      }
    } finally {
      renderer.setRenderTarget(previous);
      renderer.shadowMap.needsUpdate = shadow;
      root.visible = true;
    }
  };
}
