import { CEIL_Y, FLOOR_Y, atDepth, onDesk, room, Vec3 } from './calibration';

const LEFT_U = -0.46;
const SHELF_U = 3.08;
const POSTER_U = 1.68;
const BACK_W = 5.07;
const STEP_W = 1.76;
const NEAR_W = -2;

const wallU = (u: number, w0: number, w1: number): Vec3[] => [
  room(u, w0, FLOOR_Y), room(u, w1, FLOOR_Y), room(u, w1, CEIL_Y), room(u, w0, CEIL_Y),
];
const wallW = (w: number, u0: number, u1: number): Vec3[] => [
  room(u0, w, FLOOR_Y), room(u1, w, FLOOR_Y), room(u1, w, CEIL_Y), room(u0, w, CEIL_Y),
];
const slab = (y: number): Vec3[] => [
  room(LEFT_U, NEAR_W, y), room(SHELF_U, NEAR_W, y), room(SHELF_U, BACK_W, y), room(LEFT_U, BACK_W, y),
];

/** Flat surfaces, as convex polygons. */
export const SHELL: Record<string, Vec3[]> = {
  floor: slab(FLOOR_Y),
  ceiling: slab(CEIL_Y),
  windowWall: wallW(BACK_W, LEFT_U, SHELF_U),
  leftWall: wallU(LEFT_U, NEAR_W, BACK_W),
  shelfWall: wallU(SHELF_U, NEAR_W, BACK_W),
  posterWallSide: wallW(STEP_W, POSTER_U, SHELF_U),
  posterWall: wallU(POSTER_U, NEAR_W, STEP_W),
};

const toFloor = ([x, , z]: Vec3): Vec3 => [x, FLOOR_Y, z];

const deskTop = [
  onDesk(-60, 507), onDesk(1000, 418), onDesk(1420, 481.5),
  onDesk(1420, 566), onDesk(700, 854), onDesk(-60, 854),
];

export const DESK: Record<string, Vec3[]> = {
  top: deskTop,
  frontRight: [deskTop[3], deskTop[4], toFloor(deskTop[4]), toFloor(deskTop[3])],
};

/** Upright objects: photo rectangle + distance, cut out by one channel of cutouts.png. */
export const STANDEES = [
  { id: 'lamp', rect: [285, 288, 480, 520], z: 1.164, channel: [1, 0, 0] },
  { id: 'mug', rect: [515, 405, 655, 520], z: 1.153, channel: [0, 1, 0] },
  { id: 'astronaut', rect: [830, 340, 910, 463], z: 1.547, channel: [0, 1, 0] },
  { id: 'pens', rect: [905, 345, 980, 454], z: 1.638, channel: [0, 1, 0] },
  { id: 'telescope', rect: [678, 265, 808, 450], z: 5.0, channel: [0, 0, 1] },
] as const;

export const standeeCorners = ([x0, y0, x1, y1]: readonly number[], z: number): Vec3[] => [
  atDepth(x0, y1, z), atDepth(x1, y1, z), atDepth(x1, y0, z), atDepth(x0, y0, z),
];
