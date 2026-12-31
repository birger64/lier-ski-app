export type Size = { width: number; height: number };
export type Zoom = { scale: number; x: number; y: number };
export const original: Zoom = { scale: 1, x: 0, y: 0 };

export function moveImage(frame: Size, image: Size, zoom: Zoom, from: Zoom, to: Zoom): Zoom {
  const scale = Math.max(1, Math.min(5, zoom.scale * to.scale / from.scale));
  if (scale === 1) return original;

  // Keep the point between the fingers stationary, accounting for resizeMode="contain".
  const fit = Math.min(frame.width / image.width, frame.height / image.height);
  function offset(axis: 'x' | 'y', size: 'width' | 'height') {
    const limit = Math.max(0, (image[size] * fit * scale - frame[size]) / 2);
    if (!limit) return 0;
    const next = to[axis] + (zoom[axis] - from[axis]) * scale / zoom.scale;
    return Math.max(-limit, Math.min(limit, next));
  }
  return { scale, x: offset('x', 'width'), y: offset('y', 'height') };
}
