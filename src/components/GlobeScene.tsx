"use client";

import React, { useRef, useState } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { OrbitControls, Stars, Html, Line } from "@react-three/drei";
import * as THREE from "three";
import { NODES, LinkData, latLngToVector3, GLOBE_RADIUS } from "../utils/data";

function Earth() {
  const atlas = useLoader(THREE.TextureLoader, "/atlas.png");
  return (
    <>
      <mesh>
        <sphereGeometry args={[2, 128, 96]} />
        <meshBasicMaterial map={atlas} map-colorSpace={THREE.SRGBColorSpace} />
      </mesh>
      <mesh>
        <sphereGeometry args={[2.006, 128, 96]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          vertexShader="varying float rim; void main(){vec4 pos=modelViewMatrix*vec4(position,1.);rim=1.-max(0.,dot(normalMatrix*normal,normalize(-pos.xyz)));gl_Position=projectionMatrix*pos;}"
          fragmentShader="varying float rim; void main(){gl_FragColor=vec4(.35,.64,1.,pow(rim,3.)*.95);}"
        />
      </mesh>
    </>
  );
}
const positions = new Map(
  NODES.map((n) => [n.id, latLngToVector3(n.lat, n.lng, GLOBE_RADIUS + 0.055)]),
);
const paths = new Map<string, THREE.Vector3[]>();
function path(link: LinkData) {
  const key = link.source + "/" + link.target;
  const existing = paths.get(key);
  if (existing) return existing;
  const a = positions.get(link.source)!;
  const b = positions.get(link.target)!;
  const axis = a.clone().cross(b).normalize();
  const angle = a.angleTo(b);
  const points = Array.from({ length: 51 }, (_, i) =>
    a
      .clone()
      .applyAxisAngle(axis, (angle * i) / 50)
      .setLength(a.length() + Math.sin((Math.PI * i) / 50) * angle * 0.28),
  );
  paths.set(key, points);
  return points;
}
const colors = { normal: "#35ebc2", warning: "#ffbc54", critical: "#ff567a" };
function heat(ms: number) {
  return "hsl(" + Math.max(0, 160 - ms) + ",90%,55%)";
}
function Connection({ link, heatmap }: { link: LinkData; heatmap: boolean }) {
  const packet = useRef<THREE.Mesh>(null);
  const points = path(link);
  const color = heatmap ? heat(link.latency) : colors[link.status];
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * (link.status === "critical" ? 32 : 18)) % 50;
    const i = Math.floor(t);
    packet.current?.position.lerpVectors(points[i], points[i + 1], t - i);
  });
  return (
    <>
      <Line points={points} color={color} lineWidth={heatmap ? 3 : 2} />
      <mesh ref={packet}>
        <sphereGeometry args={[0.026, 8, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
    </>
  );
}

export default function GlobeScene({
  links,
  onNodeClick,
  theme,
  heatmapMode,
  showRegions,
}: {
  links: LinkData[];
  onNodeClick: (id: string) => void;
  theme: string;
  heatmapMode: boolean;
  showRegions: boolean;
}) {
  const [hovered, setHovered] = useState("");
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [4.2, 4.45, 1.5], fov: 48 }}
      fallback={<p>WebGL unavailable</p>}
    >
      <ambientLight intensity={1.4} />
      <directionalLight position={[5, 3, 5]} intensity={2} />
      {theme === "dark" && <Stars radius={100} count={950} factor={4} fade />}
      <React.Suspense fallback={null}>
        <Earth />
      </React.Suspense>
      {NODES.map((n) => {
        const routes = links.filter(
          (l) => l.source === n.id || l.target === n.id,
        );
        if (!routes.length || (!showRegions && n.type === "Region"))
          return null;
        const color = heatmapMode
          ? heat(Math.max(...routes.map((l) => l.latency)))
          : n.type === "Exchange"
            ? "#53dfff"
            : "#d294ff";
        return (
          <mesh
            key={n.id}
            position={positions.get(n.id)}
            onPointerOver={() => setHovered(n.id)}
            onPointerOut={() => setHovered("")}
            onClick={() => onNodeClick(n.id)}
          >
            <sphereGeometry args={[hovered === n.id ? 0.06 : 0.036, 16, 16]} />
            <meshBasicMaterial color={color} />
            {(hovered === n.id || n.type === "Exchange") && (
              <Html
                center
                occlude
                zIndexRange={[4, 1]}
                position={positions
                  .get(n.id)!
                  .clone()
                  .normalize()
                  .multiplyScalar(0.08)}
                style={{ pointerEvents: "none" }}
              >
                <span className="tag">{n.name}</span>
              </Html>
            )}
          </mesh>
        );
      })}
      {links.map((l) => (
        <Connection key={l.source + l.target} link={l} heatmap={heatmapMode} />
      ))}
      <OrbitControls
        enablePan={false}
        minDistance={3}
        maxDistance={10}
        autoRotate={!hovered}
        autoRotateSpeed={0.18}
      />
    </Canvas>
  );
}
