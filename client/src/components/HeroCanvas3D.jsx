import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const createCoinFaceTexture = () => {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  // Deep brushed forest-emerald coin face with soft radial glow
  const grad = ctx.createRadialGradient(size * 0.35, size * 0.3, 30, size / 2, size / 2, size * 0.52);
  grad.addColorStop(0, "#244230");
  grad.addColorStop(0.55, "#15291e");
  grad.addColorStop(1, "#0d1a13");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Inner concentric ring
  ctx.strokeStyle = "rgba(183, 243, 107, 0.5)";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 198, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(120, 215, 162, 0.25)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 174, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle dashed orbital ticks
  ctx.strokeStyle = "rgba(183, 243, 107, 0.28)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r1 = 212;
    const r2 = i % 3 === 0 ? 228 : 221;
    ctx.beginPath();
    ctx.moveTo(size / 2 + Math.cos(a) * r1, size / 2 + Math.sin(a) * r1);
    ctx.lineTo(size / 2 + Math.cos(a) * r2, size / 2 + Math.sin(a) * r2);
    ctx.stroke();
  }

  // Stylized lime "C" emblem
  ctx.strokeStyle = "#b7f36b";
  ctx.lineWidth = 42;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(size / 2 + 8, size / 2, 92, Math.PI * 0.26, Math.PI * 1.74);
  ctx.stroke();

  // Small mint dot inside the C representing community spark
  ctx.fillStyle = "#78d7a2";
  ctx.beginPath();
  ctx.arc(size / 2 + 54, size / 2, 22, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

const HeroCanvas3D = () => {
  const mountRef = useRef(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return undefined;
    }

    const width = container.clientWidth || 395;
    const height = container.clientHeight || 310;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 0.15, 6.2);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    // Warm forest-lime studio lighting
    const ambient = new THREE.AmbientLight(0xd9f2e1, 1.05);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf3ffe0, 2.2);
    keyLight.position.set(3.5, 4.2, 4.5);
    scene.add(keyLight);

    const limeLight = new THREE.PointLight(0xb7f36b, 26, 16);
    limeLight.position.set(-3.0, 2.0, 3.0);
    scene.add(limeLight);

    const mintLight = new THREE.PointLight(0x78d7a2, 20, 14);
    mintLight.position.set(3.2, -1.8, 2.5);
    scene.add(mintLight);

    const root = new THREE.Group();
    scene.add(root);

    // Central 3D metallic-lime "C" coin
    const coinGroup = new THREE.Group();
    root.add(coinGroup);

    const faceTexture = createCoinFaceTexture();
    const coinRimMat = new THREE.MeshStandardMaterial({
      color: 0xb7f36b,
      emissive: 0x3b5916,
      emissiveIntensity: 0.35,
      metalness: 0.78,
      roughness: 0.22,
    });
    const coinFaceMat = new THREE.MeshStandardMaterial({
      map: faceTexture,
      metalness: 0.45,
      roughness: 0.28,
    });

    const coinGeo = new THREE.CylinderGeometry(1.22, 1.22, 0.22, 64);
    const coinMesh = new THREE.Mesh(coinGeo, [coinRimMat, coinFaceMat, coinFaceMat]);
    coinMesh.rotation.x = Math.PI / 2;
    coinGroup.add(coinMesh);

    // Beveled outer lime torus rim
    const bevelGeo = new THREE.TorusGeometry(1.22, 0.065, 20, 72);
    const bevelFront = new THREE.Mesh(bevelGeo, coinRimMat);
    bevelFront.position.z = 0.095;
    coinGroup.add(bevelFront);
    const bevelBack = new THREE.Mesh(bevelGeo, coinRimMat);
    bevelBack.position.z = -0.095;
    coinGroup.add(bevelBack);

    // Tilted orbiting rings (smart contract verification & IPFS links)
    const ring1Geo = new THREE.TorusGeometry(1.88, 0.024, 16, 96);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0xb7f36b,
      emissive: 0x6ba129,
      emissiveIntensity: 0.55,
      metalness: 0.7,
      roughness: 0.25,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 2.6;
    ring1.rotation.y = Math.PI / 10;
    root.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(2.18, 0.017, 16, 96);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0x78d7a2,
      emissive: 0x2c6e4b,
      emissiveIntensity: 0.45,
      metalness: 0.65,
      roughness: 0.3,
      transparent: true,
      opacity: 0.8,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = -Math.PI / 3.2;
    ring2.rotation.y = Math.PI / 4;
    root.add(ring2);

    // Orbiting community & IPFS spheres
    const sphereGeo = new THREE.SphereGeometry(0.14, 24, 24);
    const smallSphereGeo = new THREE.SphereGeometry(0.085, 18, 18);
    const orbConfigs = [
      { radius: 1.88, speed: 0.55, angle: 0.2, yTilt: 0.65, color: 0xb7f36b, big: true },
      { radius: 1.88, speed: 0.55, angle: 3.3, yTilt: 0.65, color: 0x78d7a2, big: false },
      { radius: 2.18, speed: -0.4, angle: 1.4, yTilt: -0.78, color: 0xe4ffba, big: true },
      { radius: 2.18, speed: -0.4, angle: 4.5, yTilt: -0.78, color: 0x78d7a2, big: false },
      { radius: 1.65, speed: 0.68, angle: 2.2, yTilt: 1.0, color: 0xb7f36b, big: false },
    ];
    const orbiters = orbConfigs.map((cfg) => {
      const mat = new THREE.MeshStandardMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.55,
        metalness: 0.35,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(cfg.big ? sphereGeo : smallSphereGeo, mat);
      root.add(mesh);
      return { ...cfg, mesh, mat };
    });

    // Soft floating sparkles
    const pCount = 56;
    const pCoords = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const r = 1.8 + Math.random() * 1.9;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pCoords[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pCoords[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pCoords[i * 3 + 2] = r * Math.cos(phi);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pCoords, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xcff89c,
      size: 0.045,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(pGeo, pMat);
    root.add(particles);

    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    const onPointerLeave = () => {
      pointer.x = 0;
      pointer.y = 0;
    };
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);

    const onResize = () => {
      const w = container.clientWidth || 395;
      const h = container.clientHeight || 310;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let frameId;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      coinGroup.rotation.y = Math.sin(t * 0.65) * 0.48 + t * 0.42;
      coinGroup.position.y = Math.sin(t * 1.45) * 0.12;

      ring1.rotation.z = t * 0.3;
      ring2.rotation.z = -t * 0.24;
      particles.rotation.y = -t * 0.06;

      orbiters.forEach((orb, idx) => {
        const a = orb.angle + t * orb.speed;
        const x = Math.cos(a) * orb.radius;
        const z = Math.sin(a) * orb.radius * Math.cos(orb.yTilt);
        const y = Math.sin(a) * orb.radius * Math.sin(orb.yTilt) + Math.sin(t * 1.4 + idx) * 0.08;
        orb.mesh.position.set(x, y, z);
      });

      root.rotation.y += (pointer.x * 0.4 - root.rotation.y) * 0.06;
      root.rotation.x += (pointer.y * 0.22 - root.rotation.x) * 0.06;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
      faceTexture.dispose();
      coinGeo.dispose();
      coinRimMat.dispose();
      coinFaceMat.dispose();
      bevelGeo.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      sphereGeo.dispose();
      smallSphereGeo.dispose();
      orbiters.forEach((o) => o.mat.dispose());
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="w-full h-[300px] flex items-center justify-center rounded-2xl bg-[#14231b] border border-white/10">
        <div className="w-28 h-28 rounded-full border-4 border-[#b7f36b] flex items-center justify-center font-display font-extrabold text-5xl text-[#b7f36b]">
          C
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-[290px] sm:h-[320px] cursor-grab active:cursor-grabbing select-none"
      aria-label="Interactive 3D Crowdfunding coin and orbital network"
    />
  );
};

export default HeroCanvas3D;
