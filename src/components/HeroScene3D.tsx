"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function HeroScene3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 640;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060a0f, 0.085);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 6.8);

    // Subtle clinical lighting
    const ambient = new THREE.AmbientLight(0x94a3b8, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0x2dd4bf, 2.8, 18);
    keyLight.position.set(3.5, 2.5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x38bdf8, 1.8, 16);
    rimLight.position.set(-4, -2, 2.5);
    scene.add(rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Central Geodesic Safety Network Sphere
    const coreGeo = new THREE.IcosahedronGeometry(1.55, 2);
    const coreWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(coreGeo),
      new THREE.LineBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.26,
      })
    );
    rootGroup.add(coreWire);

    const innerGeo = new THREE.OctahedronGeometry(0.95, 1);
    const innerMesh = new THREE.Mesh(
      innerGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0x14b8a6,
        emissive: 0x0d9488,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.16,
        roughness: 0.25,
        metalness: 0.4,
        wireframe: false,
      })
    );
    rootGroup.add(innerMesh);

    // 2. Orbital Signal Rings
    const ringConfigs = [
      { radius: 2.35, tube: 0.008, color: 0x2dd4bf, opacity: 0.42, rx: 1.15, ry: 0.3 },
      { radius: 2.75, tube: 0.006, color: 0x38bdf8, opacity: 0.25, rx: 0.72, ry: -0.65 },
      { radius: 3.1, tube: 0.005, color: 0x64748b, opacity: 0.18, rx: 1.42, ry: -0.25 },
    ];
    const rings: THREE.Mesh[] = [];
    ringConfigs.forEach((cfg) => {
      const rMesh = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 128),
        new THREE.MeshBasicMaterial({
          color: cfg.color,
          transparent: true,
          opacity: cfg.opacity,
        })
      );
      rMesh.rotation.set(cfg.rx, cfg.ry, 0);
      rootGroup.add(rMesh);
      rings.push(rMesh);
    });

    // 3. Connected Drug–Reaction Signal Nodes
    const nodeCount = 40;
    const nodePositions: THREE.Vector3[] = [];
    const nodeGeo = new THREE.SphereGeometry(0.036, 12, 12);
    const tealMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
    const coralMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const amberMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    const nodesGroup = new THREE.Group();
    for (let i = 0; i < nodeCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / nodeCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.62 + (i % 4) * 0.22;
      const pos = new THREE.Vector3(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi),
        r * Math.sin(phi) * Math.sin(theta)
      );
      nodePositions.push(pos);
      const mat = i % 9 === 0 ? coralMat : i % 7 === 0 ? amberMat : tealMat;
      const dot = new THREE.Mesh(nodeGeo, mat);
      dot.position.copy(pos);
      nodesGroup.add(dot);
    }
    rootGroup.add(nodesGroup);

    // Synaptic connecting arcs between nearby nodes
    const linePoints: number[] = [];
    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 1.15) {
          linePoints.push(
            nodePositions[i].x,
            nodePositions[i].y,
            nodePositions[i].z,
            nodePositions[j].x,
            nodePositions[j].y,
            nodePositions[j].z
          );
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.Float32BufferAttribute(linePoints, 3));
    const lines = new THREE.LineSegments(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.14 })
    );
    nodesGroup.add(lines);

    // 4. Depth Telemetry Particle Field
    const particleCount = 160;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1.5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: 0x5eead4,
        size: 0.032,
        transparent: true,
        opacity: 0.42,
      })
    );
    scene.add(particles);

    // Cursor parallax state
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const handlePointerMove = (e: MouseEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      rootGroup.rotation.y = t * 0.14 + pointer.x * 0.35;
      rootGroup.rotation.x = Math.sin(t * 0.25) * 0.08 + pointer.y * 0.22;
      innerMesh.rotation.y = -t * 0.28;
      innerMesh.rotation.z = t * 0.16;

      rings[0].rotation.z = t * 0.12;
      rings[1].rotation.z = -t * 0.09;
      rings[2].rotation.z = t * 0.05;

      particles.rotation.y = t * 0.02 + pointer.x * 0.08;
      camera.position.x = pointer.x * 0.45;
      camera.position.y = 0.2 + pointer.y * 0.28;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      coreGeo.dispose();
      innerGeo.dispose();
      nodeGeo.dispose();
      lineGeo.dispose();
      pGeo.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="w-full h-full flex items-center justify-center relative overflow-hidden"
      >
        <div className="w-[380px] h-[380px] rounded-full border border-teal-400/25 bg-[radial-gradient(circle,rgba(45,212,191,0.18)_0%,rgba(6,10,15,0)_70%)] flex items-center justify-center">
          <div className="w-[260px] h-[260px] rounded-full border border-teal-400/35 flex items-center justify-center">
            <div className="w-[140px] h-[140px] rounded-full border border-cyan-300/40 bg-teal-500/10" />
          </div>
        </div>
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full" aria-label="Interactive 3D drug safety network" />;
}
