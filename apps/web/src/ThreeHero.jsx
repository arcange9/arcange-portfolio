import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeHero({ enabled = true, intensity = 0.7, pointerParallax = true, particleField = true }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !enabled) return undefined;

    let renderer;
    let animationFrame = 0;
    let observer;
    let disposed = false;
    let isVisible = true;
    let reducedMotion = false;
    let pointerX = 0;
    let pointerY = 0;
    const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    reducedMotion = Boolean(motionPreference?.matches);

    try {
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0, 8);

      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(host.clientWidth || 520, host.clientHeight || 520, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.domElement.setAttribute('aria-hidden', 'true');
      renderer.domElement.className = 'three-hero-canvas';
      host.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(0xb7ffe0, 1.25));
      const keyLight = new THREE.PointLight(0x10b981, 34, 24);
      keyLight.position.set(3.2, 2.8, 4.5);
      scene.add(keyLight);
      const amberLight = new THREE.PointLight(0xf59e0b, 22, 18);
      amberLight.position.set(-3.5, -2.4, 2);
      scene.add(amberLight);

      const world = new THREE.Group();
      scene.add(world);

      const coreGroup = new THREE.Group();
      world.add(coreGroup);
      const coreGeometry = new THREE.TorusKnotGeometry(1.05, 0.31, 180, 24, 2, 5);
      const coreMaterial = new THREE.MeshPhysicalMaterial({
        color: 0x10b981,
        emissive: 0x064e3b,
        emissiveIntensity: 0.48,
        metalness: 0.78,
        roughness: 0.21,
        clearcoat: 1,
        clearcoatRoughness: 0.16
      });
      const core = new THREE.Mesh(coreGeometry, coreMaterial);
      coreGroup.add(core);

      const wire = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.55, 1),
        new THREE.MeshBasicMaterial({ color: 0xa7f3d0, wireframe: true, transparent: true, opacity: 0.24 })
      );
      coreGroup.add(wire);

      const rings = new THREE.Group();
      world.add(rings);
      const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.47 });
      const greenRingMaterial = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.48 });
      const ringOne = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.012, 8, 180), ringMaterial);
      ringOne.rotation.set(1.05, 0.22, -0.24);
      rings.add(ringOne);
      const ringTwo = new THREE.Mesh(new THREE.TorusGeometry(2.48, 0.009, 8, 180), greenRingMaterial);
      ringTwo.rotation.set(0.35, 1.16, 0.42);
      rings.add(ringTwo);

      const satellites = new THREE.Group();
      world.add(satellites);
      const satelliteMaterial = new THREE.MeshPhysicalMaterial({
        color: 0xf59e0b, metalness: 0.68, roughness: 0.24,
        emissive: 0x6a3505, emissiveIntensity: 0.28, clearcoat: 1
      });
      const satellitePositions = [
        [-2.25, 1.15, 0.35], [2.28, -1.02, -0.45], [1.85, 1.62, -0.8],
        [-1.9, -1.58, 0.6], [0.1, 2.55, -0.8], [-0.2, -2.5, -0.5]
      ];
      satellitePositions.forEach((position, index) => {
        const geometry = index % 2 === 0
          ? new THREE.OctahedronGeometry(0.17 + (index % 3) * 0.035, 0)
          : new THREE.IcosahedronGeometry(0.15 + (index % 3) * 0.04, 0);
        const mesh = new THREE.Mesh(geometry, satelliteMaterial);
        mesh.position.set(...position);
        mesh.rotation.set(index * 0.37, index * 0.62, index * 0.2);
        satellites.add(mesh);
      });

      let starPoints;
      let starGeometry;
      if (particleField) {
        const count = window.innerWidth < 640 ? 260 : 520;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i += 1) {
          const radius = 3.2 + Math.random() * 5.5;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
          positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
          positions[i * 3 + 2] = radius * Math.cos(phi);
        }
        starGeometry = new THREE.BufferGeometry();
        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starPoints = new THREE.Points(
          starGeometry,
          new THREE.PointsMaterial({ color: 0x9be8c5, size: 0.018, transparent: true, opacity: 0.52, sizeAttenuation: true })
        );
        scene.add(starPoints);
      }

      const onPointerMove = (event) => {
        if (!pointerParallax || reducedMotion) return;
        const bounds = host.getBoundingClientRect();
        pointerX = ((event.clientX - bounds.left) / Math.max(1, bounds.width) - 0.5) * 2;
        pointerY = ((event.clientY - bounds.top) / Math.max(1, bounds.height) - 0.5) * 2;
      };
      const onPointerLeave = () => { pointerX = 0; pointerY = 0; };
      host.addEventListener('pointermove', onPointerMove, { passive: true });
      host.addEventListener('pointerleave', onPointerLeave, { passive: true });

      const resize = () => {
        if (!renderer || disposed) return;
        const width = Math.max(1, host.clientWidth);
        const height = Math.max(1, host.clientHeight);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 600 ? 1.15 : 1.5));
        renderer.render(scene, camera);
      };
      if (typeof ResizeObserver !== 'undefined') { observer = new ResizeObserver(resize); observer.observe(host); }
      else window.addEventListener('resize', resize);
      resize();

      const clock = new THREE.Clock();
      const render = () => {
        if (disposed) return;
        animationFrame = requestAnimationFrame(render);
        if (!isVisible || document.hidden) return;
        const delta = Math.min(clock.getDelta(), 0.05);
        if (!reducedMotion) {
          const speed = 0.32 + Math.min(1, Math.max(0, intensity)) * 0.36;
          coreGroup.rotation.y += delta * speed;
          coreGroup.rotation.x += delta * speed * 0.34;
          rings.rotation.y += delta * 0.075;
          satellites.rotation.y -= delta * 0.12;
          starPoints && (starPoints.rotation.y += delta * 0.012);
          world.rotation.y += (pointerX * 0.12 - world.rotation.y) * 0.025;
          world.rotation.x += (-pointerY * 0.075 - world.rotation.x) * 0.025;
        }
        renderer.render(scene, camera);
      };
      render();

      const onVisibilityChange = () => { if (!document.hidden) renderer?.render(scene, camera); };
      document.addEventListener('visibilitychange', onVisibilityChange);
      const onMotionChange = (event) => { reducedMotion = event.matches; };
      motionPreference?.addEventListener?.('change', onMotionChange);
      const visibilityObserver = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entry]) => { isVisible = entry.isIntersecting; }) : null;
      visibilityObserver?.observe(host);

      return () => {
        disposed = true;
        cancelAnimationFrame(animationFrame);
        observer?.disconnect();
        if (!observer) window.removeEventListener('resize', resize);
        visibilityObserver?.disconnect();
        document.removeEventListener('visibilitychange', onVisibilityChange);
        motionPreference?.removeEventListener?.('change', onMotionChange);
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('pointerleave', onPointerLeave);
        coreGeometry.dispose();
        coreMaterial.dispose();
        ringOne.geometry.dispose();
        ringTwo.geometry.dispose();
        ringMaterial.dispose();
        greenRingMaterial.dispose();
        wire.geometry.dispose();
        wire.material.dispose();
        satelliteMaterial.dispose();
        satellites.children.forEach((child) => child.geometry.dispose());
        starGeometry?.dispose();
        starPoints?.material.dispose();
        renderer?.dispose();
        renderer?.domElement.remove();
      };
    } catch (error) {
      console.warn('3D portfolio scene could not initialize:', error);
      renderer?.dispose();
      renderer?.domElement?.remove();
      host.classList.add('three-hero-fallback');
      return () => host.classList.remove('three-hero-fallback');
    }
  }, [enabled, intensity, pointerParallax, particleField]);

  if (!enabled) return null;
  return <div className="three-hero" ref={hostRef} aria-hidden="true"><div className="three-hero-fallback-glow"/></div>;
}
