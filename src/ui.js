export function addCrispText(scene, x, y, text, style) {
  const resolution = Math.max(1, globalThis.devicePixelRatio || 1);
  return scene.add.text(x, y, text, { ...style, resolution });
}
