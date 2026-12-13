import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { PHOTO, Vec3, atDepth } from './calibration';
import Astronaut from './Astronaut';
import { ROOM_OBJECTS, RoomObject } from '../../data/roomObjects';
import { DESK, SHELL, STANDEES, standeeCorners } from './roomLayout';

/** Every surface samples the photo as if projected from the original camera. */
const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform sampler2D mask;
  uniform vec3 channel;
  varying vec3 vWorld;
  void main() {
    float z = max(-vWorld.z, 0.05);
    vec2 px = vec2(${PHOTO.cx}.0 + ${PHOTO.focal}.0 * vWorld.x / z,
                   ${PHOTO.cy}.0 - ${PHOTO.focal}.0 * vWorld.y / z);
    vec2 uv = vec2(px.x / ${PHOTO.width}.0, 1.0 - px.y / ${PHOTO.height}.0);
    float alpha = 1.0;
    if (dot(channel, channel) > 0.0) {
      alpha = dot(texture2D(mask, uv).rgb, channel);
      if (alpha < 0.02) discard;
    }
    gl_FragColor = vec4(texture2D(map, uv).rgb, alpha);
  }
`;

function polygon(points: Vec3[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex(points.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
  return geometry;
}

const Surface: React.FC<{
  points: Vec3[];
  map: THREE.Texture;
  mask: THREE.Texture;
  channel?: readonly number[];
}> = ({ points, map, mask, channel }) => {
  const geometry = useMemo(() => polygon(points), [points]);
  const uniforms = useMemo(
    () => ({
      map: { value: map },
      mask: { value: mask },
      channel: { value: new THREE.Vector3(...(channel ?? [0, 0, 0])) },
    }),
    [map, mask, channel]
  );
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.DoubleSide}
        transparent={!!channel}
      />
    </mesh>
  );
};

/** Glides between the full photo view and a close view of one object. */
const CameraRig: React.FC<{ still: boolean; focus: RoomObject | null }> = ({ still, focus }) => {
  const view = useRef<number[] | null>(null);

  useFrame(({ camera, pointer, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const aspect = size.width / size.height;

    // Full view: fill the window like CSS "cover", with a small margin for head movement.
    const scale = Math.max(size.width / PHOTO.width, size.height / PHOTO.height) * 1.03;
    let w = size.width / scale;
    let h = size.height / scale;
    let cx = PHOTO.width / 2;
    let cy = PHOTO.height / 2;
    // [centre x, centre y, width, height, distance of that window, eye x, eye y, eye z]
    let goal = [cx, cy, w, h, 1.3, 0, 0, 0];

    if (focus) {
      const [x0, y0, x1, y1] = focus.rect;
      const ox = (x0 + x1) / 2;
      const oy = (y0 + y1) / 2;
      const wide = size.width >= 800;
      h = THREE.MathUtils.clamp((y1 - y0) * (wide ? 2.1 : 3.2), 230, 600);
      w = Math.max(h * aspect, (x1 - x0) * (wide ? 1.9 : 1.2));
      h = w / aspect;
      // Leave room for the page: on the right on wide screens, below on narrow ones.
      cx = ox + (wide ? w * 0.2 : 0);
      cy = oy + (wide ? 0 : h * 0.22);
      // Never move far enough to pass the nearer objects, which would leave holes.
      const travel = Math.min(0.22, 0.25 / focus.z);
      const [ex, ey, ez] = atDepth(ox, oy, focus.z);
      goal = [cx, cy, w, h, focus.z, ex * travel, ey * travel, ez * travel];
    }

    if (!view.current || still) view.current = goal;
    else view.current = view.current.map((v, i) => THREE.MathUtils.damp(v, goal[i], 3.2, dt));
    const [vx, vy, vw, vh, dist, ex, ey, ez] = view.current;

    const sway = still ? 0 : focus ? 0.3 : 1;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, ex + pointer.x * 0.05 * sway, 5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ey + pointer.y * 0.03 * sway, 5, dt);
    camera.position.z = ez;
    camera.rotation.set(0, 0, 0);

    // Off-axis frustum: the chosen window stays put while nearer and farther things shift.
    const near = 0.05;
    const k = near / Math.max(dist + ez, 0.2);
    const toX = (px: number) => (((px - PHOTO.cx) / PHOTO.focal) * dist - camera.position.x) * k;
    const toY = (py: number) => (((PHOTO.cy - py) / PHOTO.focal) * dist - camera.position.y) * k;
    camera.projectionMatrix.makePerspective(
      toX(vx - vw / 2), toX(vx + vw / 2), toY(vy - vh / 2), toY(vy + vh / 2), near, 30
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  });
  return null;
};

/** Invisible click target over one object. */
const Hotspot: React.FC<{
  object: RoomObject;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}> = ({ object, onHover, onSelect }) => {
  const geometry = useMemo(
    () => polygon(standeeCorners(object.rect, object.z)),
    [object]
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh
      geometry={geometry}
      frustumCulled={false}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(object.id);
      }}
      onPointerOut={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(object.id);
      }}
    >
      <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
};

interface PhotoRoomProps {
  still?: boolean;
  focusId: string | null;
  hoverId: string | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

export const PhotoRoom: React.FC<PhotoRoomProps> = ({
  still = false,
  focusId,
  hoverId,
  onHover,
  onSelect,
}) => {
  const focus = ROOM_OBJECTS.find((o) => o.id === focusId) ?? null;
  const base = `${import.meta.env.BASE_URL}room/`;
  const [photo, background, mask] = useLoader(THREE.TextureLoader, [
    `${base}photo.jpg`,
    `${base}background.jpg`,
    `${base}cutouts.png`,
  ]);

  useMemo(() => {
    for (const t of [photo, background, mask]) {
      t.colorSpace = THREE.NoColorSpace; // shown exactly as stored
      t.generateMipmaps = false;
      t.minFilter = THREE.LinearFilter;
      t.needsUpdate = true;
    }
  }, [photo, background, mask]);

  return (
    <>
      <CameraRig still={still} focus={focus} />
      {Object.entries({ ...SHELL, ...DESK }).map(([id, points]) => (
        <Surface key={id} points={points} map={background} mask={mask} />
      ))}
      {STANDEES.map((s) => (
        <StandeeSurface key={s.id} standee={s} map={photo} mask={mask} />
      ))}
      <Astronaut
        name={ROOM_OBJECTS[0].label}
        active={focusId === 'astronaut' || hoverId === 'astronaut'}
        showTag={!focusId}
        still={still}
      />
      {ROOM_OBJECTS.map((o) => (
        <Hotspot key={o.id} object={o} onHover={onHover} onSelect={onSelect} />
      ))}
    </>
  );
};

const StandeeSurface: React.FC<{
  standee: (typeof STANDEES)[number];
  map: THREE.Texture;
  mask: THREE.Texture;
}> = ({ standee, map, mask }) => {
  const points = useMemo(() => standeeCorners(standee.rect, standee.z), [standee]);
  return <Surface points={points} map={map} mask={mask} channel={standee.channel} />;
};

export default PhotoRoom;
