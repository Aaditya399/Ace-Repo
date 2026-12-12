import React, { useEffect, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { PHOTO, Vec3 } from './calibration';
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

const CameraRig: React.FC<{ still: boolean }> = ({ still }) => {
  useFrame(({ camera, pointer, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const tx = still ? 0 : pointer.x * 0.05;
    const ty = still ? 0 : pointer.y * 0.03;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 4, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 4, dt);
    camera.position.z = 0;
    camera.rotation.set(0, 0, 0);

    // Fill the window like CSS "cover", with a small margin for head movement.
    const scale = Math.max(size.width / PHOTO.width, size.height / PHOTO.height) * 1.03;
    const w = size.width / scale;
    const h = size.height / scale;
    const x0 = PHOTO.width / 2 - w / 2;
    const y0 = PHOTO.height / 2 - h / 2;
    const near = 0.1;
    const k = near / PHOTO.focal;
    // Keep the desk (about 1.3 away) anchored while the far room shifts behind it.
    const sx = (-camera.position.x * near) / 1.3;
    const sy = (-camera.position.y * near) / 1.3;
    camera.projectionMatrix.makePerspective(
      (x0 - PHOTO.cx) * k + sx,
      (x0 + w - PHOTO.cx) * k + sx,
      (PHOTO.cy - y0) * k + sy,
      (PHOTO.cy - y0 - h) * k + sy,
      near,
      30
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  });
  return null;
};

export const PhotoRoom: React.FC<{ still?: boolean }> = ({ still = false }) => {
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
      <CameraRig still={still} />
      {Object.entries({ ...SHELL, ...DESK }).map(([id, points]) => (
        <Surface key={id} points={points} map={background} mask={mask} />
      ))}
      {STANDEES.map((s) => (
        <StandeeSurface key={s.id} standee={s} map={photo} mask={mask} />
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
