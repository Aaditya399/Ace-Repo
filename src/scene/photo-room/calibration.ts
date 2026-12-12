/**
 * Camera of the reference photo, recovered from its vanishing points.
 * World space = that camera's space: eye at the origin, looking down -Z.
 */
export const PHOTO = { width: 1344, height: 756, focal: 830, cx: 672, cy: 300 };

/** Room axes: the walls are turned about 26 degrees from the view direction. */
const DEPTH = [-0.431, -0.902]; // [x, z] towards the far end of the room
const RIGHT = [0.902, -0.431];

/** Room heights, relative to the eye. */
export const DESK_Y = -0.3;
export const FLOOR_Y = -1.05;
export const CEIL_Y = 1.45;

export type Vec3 = [number, number, number];

/** Point given in room terms: u = sideways, w = depth into the room. */
export const room = (u: number, w: number, y: number): Vec3 => [
  RIGHT[0] * u + DEPTH[0] * w,
  y,
  RIGHT[1] * u + DEPTH[1] * w,
];

/** Photo pixel (px, py) placed at distance z in front of the eye. */
export const atDepth = (px: number, py: number, z: number): Vec3 => [
  ((px - PHOTO.cx) / PHOTO.focal) * z,
  ((PHOTO.cy - py) / PHOTO.focal) * z,
  -z,
];

/** Photo pixel (below the horizon) dropped onto the desk top. */
export const onDesk = (px: number, py: number): Vec3 =>
  atDepth(px, py, (PHOTO.focal * -DESK_Y) / (py - PHOTO.cy));
