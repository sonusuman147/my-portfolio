import { useEffect, useRef } from "react";
import * as THREE from "three";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

export default function AuroraOrb() {
  const host = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  useEffect(() => {
    const element = host.current;
    if (!element || reduced || window.matchMedia("(max-width: 767px)").matches) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); } catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
    camera.position.z = 5;
    const geometry = new THREE.IcosahedronGeometry(1.15, 1);
    const material = new THREE.MeshStandardMaterial({ color: 0x8193c0, metalness: .85, roughness: .3, wireframe: true });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh, new THREE.AmbientLight(0xffffff, 1));
    const lights = [new THREE.PointLight(0x22d3ee, 18), new THREE.PointLight(0x8b5cf6, 18), new THREE.PointLight(0xec4899, 18)];
    lights.forEach(light => scene.add(light));
    let frame = 0;
    let visible = false;
    let pointerX = 0;
    let pointerY = 0;
    const move = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      pointerX = (event.clientX - box.left) / box.width - .5;
      pointerY = (event.clientY - box.top) / box.height - .5;
    };
    const draw = (time: number) => {
      mesh.rotation.y = time * .00012 + pointerX * .5;
      mesh.rotation.x = Math.sin(time * .0002) * .2 + pointerY * .4;
      lights.forEach((light, i) => {
        const angle = time * .0004 + i * Math.PI * 2 / 3;
        light.position.set(Math.cos(angle) * 2, Math.sin(angle) * 2, 2);
      });
      renderer.render(scene, camera);
      if (visible && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const restart = () => { cancelAnimationFrame(frame); if (visible && !document.hidden) frame = requestAnimationFrame(draw); };
    const resize = new ResizeObserver(() => { renderer.setSize(element.clientWidth, element.clientHeight); restart(); });
    resize.observe(element);
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; restart(); });
    visibility.observe(element);
    const colors = () => {
      const styles = getComputedStyle(document.documentElement);
      lights.forEach((light, i) => light.color.set(styles.getPropertyValue(["--accent", "--accent-2", "--accent-3"][i]).trim()));
    };
    colors();
    const themeObserver = new MutationObserver(colors);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-color-theme"] });
    element.addEventListener("pointermove", move);
    document.addEventListener("visibilitychange", restart);
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); visibility.disconnect(); themeObserver.disconnect();
      element.removeEventListener("pointermove", move); document.removeEventListener("visibilitychange", restart);
      geometry.dispose(); material.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, [reduced]);
  return <div ref={host} className="aurora-orb" aria-hidden="true"><span /></div>;
}
