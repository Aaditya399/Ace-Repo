/**
 * Every clickable thing in the room. Edit text here; the 3D code reads this file.
 * rect = [left, top, right, bottom] in reference-photo pixels, z = distance from the eye.
 */
export interface RoomObject {
  id: string;
  label: string;
  rect: [number, number, number, number];
  z: number;
}

export const ROOM_OBJECTS: RoomObject[] = [
  { id: 'astronaut', label: 'Aaditya Acharya', rect: [835, 340, 910, 462], z: 1.547 },
  { id: 'glasses', label: 'Glasses', rect: [245, 525, 605, 695], z: 0.66 },
  { id: 'notebook', label: 'Notebook', rect: [0, 495, 335, 615], z: 0.83 },
  { id: 'telescope', label: 'Telescope', rect: [690, 270, 805, 445], z: 5.0 },
  { id: 'window', label: 'Window', rect: [390, 130, 640, 355], z: 5.5 },
  { id: 'phone', label: 'Phone', rect: [690, 445, 830, 488], z: 1.4 },
  { id: 'mug', label: 'Mug', rect: [515, 405, 650, 518], z: 1.15 },
  { id: 'rocket', label: 'Rocket poster', rect: [1008, 62, 1152, 310], z: 1.92 },
  { id: 'starchart', label: 'Star chart', rect: [1188, 0, 1344, 318], z: 1.54 },
  { id: 'bookshelf', label: 'Bookshelf', rect: [762, 135, 940, 262], z: 4.9 },
  { id: 'keyboard', label: 'Keyboard', rect: [640, 465, 1110, 630], z: 1.0 },
  { id: 'mouse', label: 'Mouse', rect: [1065, 465, 1220, 530], z: 1.1 },
  { id: 'lamp', label: 'Moon lamp', rect: [285, 295, 480, 518], z: 1.16 },
  { id: 'pens', label: 'Pen cup', rect: [910, 345, 980, 452], z: 1.64 },
];

/**
 * Developer overview shown by the astronaut. Empty lists and strings are hidden,
 * so nothing appears here that has not been confirmed.
 */
export const DEVELOPER_EXTRAS = {
  skills: [] as string[],
  education: '',
  location: '',
  lookingFor: '',
  /** Stack of this website, taken from package.json. */
  siteStack: ['React', 'TypeScript', 'Vite', 'Three.js', 'React Three Fiber', 'GSAP', 'Tailwind CSS'],
};
