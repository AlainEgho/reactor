// One mirror for the whole game: the wet road while driving, the bay in the menu. It draws the scene again from below the surface, at lower size.
import * as THREE from 'three';

export class Mirror {
  constructor(size = .5) {
    this.size = size; this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 0 });
    this.camera = new THREE.PerspectiveCamera(); this.matrix = { value: new THREE.Matrix4() }; this.map = { value: this.rt.texture }; this.hide = []; this.plane = new THREE.Plane(); this.clip = new THREE.Vector4(); this.q = new THREE.Vector4();
  }
  resize(w, h) { this.rt.setSize(Math.max(8, Math.round(w * this.size)), Math.max(8, Math.round(h * this.size))); }
  draw(renderer, scene, camera, y = 0) {
    const c = this.camera, m = camera.matrixWorld.elements; camera.updateMatrixWorld();
    // The camera, turned upside down below the plane. Reflecting flips left and right too, which the picture matrix undoes.
    const pos = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), look = new THREE.Vector3(-m[8], -m[9], -m[10]).add(pos), up = new THREE.Vector3(m[4], m[5], m[6]);
    c.position.set(pos.x, 2 * y - pos.y, pos.z); c.up.set(up.x, -up.y, up.z).multiplyScalar(-1); c.lookAt(look.x, 2 * y - look.y, look.z); c.far = camera.far; c.updateMatrixWorld(); c.projectionMatrix.copy(camera.projectionMatrix);
    this.matrix.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // Nothing below the surface may show: lay the near plane along it.
    this.plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, y - .02, 0)).applyMatrix4(c.matrixWorldInverse);
    const k = this.clip.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant), p = c.projectionMatrix.elements, q = this.q;
    q.set((Math.sign(k.x) + p[8]) / p[0], (Math.sign(k.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); k.multiplyScalar(2 / k.dot(q)); p[2] = k.x; p[6] = k.y; p[10] = k.z + 1; p[14] = k.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const was = this.hide.map(o => o.visible); this.hide.forEach(o => { o.visible = false; });
    const auto = renderer.shadowMap.autoUpdate, tone = renderer.toneMapping, target = renderer.getRenderTarget(); renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(target); renderer.shadowMap.autoUpdate = auto; renderer.toneMapping = tone; this.hide.forEach((o, i) => { o.visible = was[i]; });
  }
}
