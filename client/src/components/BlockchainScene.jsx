import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const BlockchainScene = () => {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return undefined;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.z = 19;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Subtle sage / mint / lime ledger nodes
    const NODE_COUNT = 42;
    const nodePositions = [];
    const nodeVelocities = [];
    const colors = [0xb7f36b, 0x78d7a2, 0x4f7c63];

    const sphereGeom = new THREE.SphereGeometry(0.085, 10, 10);
    const nodes = [];

    for (let i = 0; i < NODE_COUNT; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.42,
      });
      const mesh = new THREE.Mesh(sphereGeom, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 36,
        (Math.random() - 0.5) * 24,
        (Math.random() - 0.5) * 14
      );
      group.add(mesh);
      nodes.push(mesh);
      nodePositions.push(mesh.position);
      nodeVelocities.push(
        new THREE.Vector3(
          (Math.random() - 0.5) * 0.006,
          (Math.random() - 0.5) * 0.006,
          (Math.random() - 0.5) * 0.004
        )
      );
    }

    const maxSegments = NODE_COUNT * 3;
    const linePositions = new Float32Array(maxSegments * 6);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: 0x78d7a2,
      transparent: true,
      opacity: 0.09,
    });
    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    group.add(lines);

    const mouse = { x: 0, y: 0 };
    const handleMouseMove = (event) => {
      mouse.x = (event.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (event.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("resize", handleResize);

    let frameId;
    const thresholdSq = 40;

    const animate = () => {
      frameId = requestAnimationFrame(animate);

      for (let i = 0; i < NODE_COUNT; i++) {
        const pos = nodePositions[i];
        const vel = nodeVelocities[i];
        pos.add(vel);
        if (pos.x > 19 || pos.x < -19) vel.x *= -1;
        if (pos.y > 13 || pos.y < -13) vel.y *= -1;
        if (pos.z > 7 || pos.z < -7) vel.z *= -1;
      }

      let segIndex = 0;
      const arr = lineGeometry.attributes.position.array;
      for (let i = 0; i < NODE_COUNT && segIndex < maxSegments; i++) {
        for (let j = i + 1; j < NODE_COUNT && segIndex < maxSegments; j++) {
          if (nodePositions[i].distanceToSquared(nodePositions[j]) < thresholdSq) {
            const offset = segIndex * 6;
            arr[offset] = nodePositions[i].x;
            arr[offset + 1] = nodePositions[i].y;
            arr[offset + 2] = nodePositions[i].z;
            arr[offset + 3] = nodePositions[j].x;
            arr[offset + 4] = nodePositions[j].y;
            arr[offset + 5] = nodePositions[j].z;
            segIndex++;
          }
        }
      }
      lineGeometry.setDrawRange(0, segIndex * 2);
      lineGeometry.attributes.position.needsUpdate = true;

      group.rotation.y += (mouse.x * 0.1 - group.rotation.y) * 0.02;
      group.rotation.x += (mouse.y * 0.06 - group.rotation.x) * 0.02;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      sphereGeom.dispose();
      nodes.forEach((n) => n.material.dispose());
      lineGeometry.dispose();
      lineMaterial.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none opacity-65"
    />
  );
};

export default BlockchainScene;
