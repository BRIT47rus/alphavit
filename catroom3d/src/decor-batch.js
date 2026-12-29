import { InstancedMesh } from 'three';

// Three.js подбирает разные шейдеры для Mesh и InstancedMesh. Если один
// материал чередуется между ними, движок заново выбирает программу в кадре.
const instanced = new WeakMap();
function decorMaterial(source) {
  if (!instanced.has(source)) {
    const material = source.clone();
    material.color = source.color;
    instanced.set(source, material);
  }
  return instanced.get(source);
}

// Только неподвижные детали одного родителя. Родитель по-прежнему может
// перемещаться, менять масштаб и участвовать в проверке нажатий.
export function batchDecor(parent, geometry) {
  const batches = new Map();
  for (const mesh of parent.children) {
    if (mesh.geometry !== geometry || !mesh.isMesh || mesh.isInstancedMesh ||
        mesh.children.length || !mesh.visible || mesh.material.transparent ||
        mesh.userData.interactive || mesh.userData.noHit) continue;
    if (!batches.has(mesh.material)) batches.set(mesh.material, []);
    batches.get(mesh.material).push(mesh);
  }
  for (const [material, meshes] of batches) {
    if (meshes.length < 3) continue;
    const batch = new InstancedMesh(geometry, decorMaterial(material), meshes.length);
    meshes.forEach((mesh, i) => {
      mesh.updateMatrix();
      batch.setMatrixAt(i, mesh.matrix);
      parent.remove(mesh);
    });
    parent.add(batch);
  }
}
