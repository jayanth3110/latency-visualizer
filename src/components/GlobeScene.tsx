'use client';

import React, { useMemo, useRef, useState, useLayoutEffect } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { OrbitControls, Stars, Html } from '@react-three/drei';
import * as THREE from 'three';
import { NODES, LinkData, latLngToVector3, GLOBE_RADIUS } from '../utils/data';

// Stable Texture Links
const EARTH_MAP = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg';
const EARTH_BUMP = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_normal_2048.jpg';
const EARTH_CLOUDS = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_clouds_1024.png';

function RealisticEarth() {
  const [colorMap, bumpMap, cloudsMap] = useLoader(THREE.TextureLoader, [EARTH_MAP, EARTH_BUMP, EARTH_CLOUDS]);
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (earthRef.current) earthRef.current.rotation.y += 0.0005;
    if (cloudsRef.current) cloudsRef.current.rotation.y += 0.0007;
  });

  return (
    <group>
      <mesh ref={earthRef}>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
        <meshPhongMaterial map={colorMap} bumpMap={bumpMap} bumpScale={0.05} specular={new THREE.Color(0x333333)} shininess={5} />
      </mesh>
      <mesh ref={cloudsRef}>
        <sphereGeometry args={[GLOBE_RADIUS + 0.03, 64, 64]} />
        <meshPhongMaterial map={cloudsMap} transparent opacity={0.8} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS + 0.2, 64, 64]} />
        <meshPhongMaterial color="#4db2ff" transparent opacity={0.1} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function HeatmapEarth() {
  const earthRef = useRef<THREE.Mesh>(null);
  useFrame(() => { if (earthRef.current) earthRef.current.rotation.y += 0.001; });

  return (
    <group>
      <mesh ref={earthRef}>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
        <meshBasicMaterial color="#330000" wireframe transparent opacity={0.5} />
      </mesh>
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS - 0.1, 32, 32]} />
        <meshBasicMaterial color="#ff4400" />
      </mesh>
    </group>
  );
}

function Connection({ start, end, status, isHeatmap }: { start: THREE.Vector3; end: THREE.Vector3; status: string, isHeatmap: boolean }) {
  const lineRef = useRef<any>(null);
  const curve = useMemo(() => {
    const dist = start.distanceTo(end);
    const mid = start.clone().add(end).multiplyScalar(0.5).normalize().multiplyScalar(GLOBE_RADIUS + (dist * 0.5));
    return new THREE.QuadraticBezierCurve3(start, mid, end);
  }, [start, end]);

  const lineGeometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(curve.getPoints(50)), [curve]);

  useLayoutEffect(() => { if (lineRef.current) lineRef.current.computeLineDistances(); }, [lineGeometry]);

  useFrame(() => {
    if (lineRef.current && lineRef.current.material) {
      (lineRef.current.material as any).dashOffset -= 0.02;
    }
  });

  const color = isHeatmap ? '#ffaa00' : (status === 'critical' ? '#ef4444' : status === 'warning' ? '#eab308' : '#22c55e');

  return (
    <line ref={lineRef}>
      <primitive object={lineGeometry} attach="geometry" />
      <lineDashedMaterial color={color} dashSize={0.5} gapSize={0.3} opacity={isHeatmap ? 0.8 : 1} transparent linewidth={1} depthWrite={false} />
    </line>
  );
}

interface GlobeSceneProps {
  links: LinkData[];
  onNodeClick: (id: string) => void;
  theme: 'light' | 'dark';
  heatmapMode: boolean;
}

export default function GlobeScene({ links, onNodeClick, theme, heatmapMode }: GlobeSceneProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <div className={`absolute inset-0 z-0 ${theme === 'light' ? 'bg-slate-200' : 'bg-slate-950'} transition-colors duration-500`}>
      <Canvas camera={{ position: [0, 0, 6], fov: 45 }}>
        <ambientLight intensity={theme === 'light' ? 0.8 : 0.2} />
        <directionalLight position={[5, 3, 5]} intensity={2} />
        {theme === 'dark' && <Stars radius={100} count={5000} factor={4} fade speed={1} />}
        
        <React.Suspense fallback={null}>
          {heatmapMode ? <HeatmapEarth /> : <RealisticEarth />}
          
          {NODES.map((node) => {
            const pos = latLngToVector3(node.lat, node.lng, GLOBE_RADIUS + 0.04);
            const isHovered = hovered === node.id;
            const markerColor = heatmapMode ? '#ff4400' : (node.type === 'Exchange' ? '#06b6d4' : '#d946ef');
            const markerSize = heatmapMode ? (node.type === 'Exchange' ? 0.15 : 0.1) : (isHovered ? 0.08 : 0.05);

            return (
              <group key={node.id} position={pos}>
                <mesh onClick={() => onNodeClick(node.id)} onPointerOver={() => setHovered(node.id)} onPointerOut={() => setHovered(null)}>
                  <sphereGeometry args={[markerSize, 16, 16]} />
                  <meshBasicMaterial color={markerColor} toneMapped={false} transparent opacity={heatmapMode ? 0.6 : 1} />
                </mesh>
                {isHovered && (
                  <Html distanceFactor={10}>
                    <div className="bg-black/90 text-white p-2 rounded text-xs border border-gray-700 select-none w-max backdrop-blur-md">
                      <strong>{node.name}</strong><br/>{node.provider}
                    </div>
                  </Html>
                )}
              </group>
            );
          })}

          {/* THIS IS THE LINE CAUSING YOUR ERROR - IT NEEDS DATA! */}
          {links && links.map((link, i) => {
            const start = NODES.find(n => n.id === link.source);
            const end = NODES.find(n => n.id === link.target);
            if (!start || !end) return null;
            const startPos = latLngToVector3(start.lat, start.lng, GLOBE_RADIUS + 0.04);
            const endPos = latLngToVector3(end.lat, end.lng, GLOBE_RADIUS + 0.04);
            return <Connection key={i} start={startPos} end={endPos} status={link.status} isHeatmap={heatmapMode} />;
          })}
        </React.Suspense>

        <OrbitControls enablePan={false} minDistance={3} maxDistance={10} autoRotate={!hovered} autoRotateSpeed={0.5} />
      </Canvas>
    </div>
  );
}