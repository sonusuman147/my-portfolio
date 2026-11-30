import { useEffect, useRef } from "react";

/** A single background owns its WebGL scene, atmosphere and lifecycle. */
export default function DataBackground() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id]"));
    const selectSection = () => {
      const middle = innerHeight * .5;
      const section = sections.find(section => section.getBoundingClientRect().bottom > middle);
      element.dataset.section = section?.id ?? "contact";
    };
    selectSection();
    window.addEventListener("scroll", selectSection, { passive: true });
    window.addEventListener("resize", selectSection);
    let disposed = false;
    let releaseScene = () => {};
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;
    const syncMotion = () => {
      generation++;
      element.dataset.paused = String(document.hidden || preference.matches);

      releaseScene();
      releaseScene = () => {};
      if (!preference.matches && !document.hidden) void startScene(generation);
    };

    async function startScene(version: number) {
      const [THREE, { createEnvironment }] = await Promise.all([import("three"), import("./sectionEnvironment")]);
      if (version !== generation || disposed || preference.matches || document.hidden || !element) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
      } catch { return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 768 ? 1 : 1.5));
      renderer.setClearColor(0x000000, 0);
      element.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .1, 80);
      camera.position.set(0, 4, 12);
      camera.lookAt(0, 0, -5);
      const uniforms = {
        time: { value: 0 },
        primary: { value: new THREE.Color() },
        secondary: { value: new THREE.Color() },
        tertiary: { value: new THREE.Color() },
        pointer: { value: new THREE.Vector2() },
        opacity: { value: .42 },
      };
      const vertexShader = `
        uniform float time;
        varying float depth;
        varying vec3 location;
        void main() {
          vec3 p = position;
          p.y += sin(p.x * .42 + time * .22) * .65 + cos(p.z * .35 + time * .16) * .8;
          location = p;
          vec4 view = modelViewMatrix * vec4(p, 1.);
          depth = clamp((-view.z - 3.) / 32., 0., 1.);
          gl_Position = projectionMatrix * view;
          gl_PointSize = clamp(22. / -view.z, 1., 3.);
        }
      `;
      const fragmentShader = `
        uniform vec3 primary;
        uniform vec3 secondary;
        uniform vec3 tertiary;
        uniform vec2 pointer;
        uniform float opacity;
        varying float depth;
        varying vec3 location;
        void main() {
          vec3 color = mix(primary, secondary, smoothstep(-10., 10., location.x));
          color = mix(color, tertiary, depth * .5);
          float light = 1. + .5 * exp(-length(location.xz * .1 - pointer));
          gl_FragColor = vec4(color, opacity * (1. - depth) * light);
        }
      `;
      const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader: fragmentShader.replace(
        "gl_FragColor = vec4(color, opacity * (1. - depth) * light);",
        "float glow = 1. - smoothstep(.05, .5, length(gl_PointCoord - .5)); gl_FragColor = vec4(color, opacity * (1. - depth) * light * glow);"
      ), transparent: true, depthWrite: false });
      const lineMaterial = new THREE.ShaderMaterial({ uniforms: { ...uniforms, opacity: { value: .1 } }, vertexShader, fragmentShader, transparent: true, depthWrite: false });
      const meshGeometry = new THREE.PlaneGeometry(36, 32, innerWidth < 768 ? 26 : 52, innerWidth < 768 ? 20 : 40);
      meshGeometry.rotateX(-Math.PI / 2);
      meshGeometry.translate(0, -2, -8);
      const geometry = meshGeometry;
      const lineGeometry = new THREE.WireframeGeometry(meshGeometry);
      scene.add(new THREE.Points(geometry, material), new THREE.LineSegments(lineGeometry, lineMaterial));

      const floating: number[] = [];
      const links: number[] = [];
      const count = innerWidth < 768 ? 24 : 65;
      for (let i = 0; i < count; i++) floating.push((Math.random() - .5) * 28, Math.random() * 10 - 2, Math.random() * -20);
      for (let i = 0; i < count; i++) {
        for (let j = i + 1; j < count; j++) {
          const a = new THREE.Vector3().fromArray(floating, i * 3);
          const b = new THREE.Vector3().fromArray(floating, j * 3);
          if (a.distanceTo(b) < 3.5) links.push(a.x, a.y, a.z, b.x, b.y, b.z);
        }
      }
      const floatGeometry = new THREE.BufferGeometry();
      floatGeometry.setAttribute("position", new THREE.Float32BufferAttribute(floating, 3));
      const linkGeometry = new THREE.BufferGeometry();
      linkGeometry.setAttribute("position", new THREE.Float32BufferAttribute(links, 3));
      const constellation = new THREE.Group();
      constellation.add(new THREE.Points(floatGeometry, material), new THREE.LineSegments(linkGeometry, lineMaterial));
      scene.add(constellation);
      const home = new THREE.Group();
      home.add(...scene.children.slice());
      scene.add(home);
      const environments = new Map<string, ReturnType<typeof createEnvironment>>();
      const weights = new Map<string, number>([["home", 1]]);
      let clickedAt = -10;
      const reactToClick = () => { clickedAt = elapsed; };
      window.addEventListener("pointerdown", reactToClick, { passive: true });
      const target = new THREE.Vector2();
      let scroll = 0;
      let frame = 0;
      let elapsed = 0;
      let previous = performance.now();
      const palette = () => {
        const style = getComputedStyle(document.documentElement);
        uniforms.primary.value.set(style.getPropertyValue("--accent").trim());
        uniforms.secondary.value.set(style.getPropertyValue("--accent-2").trim());
        uniforms.tertiary.value.set(style.getPropertyValue("--accent-3").trim());
        uniforms.opacity.value = document.documentElement.classList.contains("light") ? .22 : .42;
      };
      palette();
      let paletteUntil = performance.now() + 600;
      const observer = new MutationObserver(() => { palette(); paletteUntil = performance.now() + 600; });
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-color-theme"] });
      let paletteTime = 0;
      const move = (event: PointerEvent) => {
        if (event.pointerType !== "mouse") return;
        target.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2);
        element.style.setProperty("--light-x", `${event.clientX / innerWidth * 100}%`);
        element.style.setProperty("--light-y", `${event.clientY / innerHeight * 100}%`);
      };
      const onScroll = () => { scroll = window.scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight); };
      const resize = () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
      resize(); onScroll();
      const draw = (now: number) => {
        elapsed += Math.min((now - previous) / 1000, .05); previous = now;
        uniforms.time.value = elapsed;
        if (now < paletteUntil && elapsed - paletteTime > .05) { palette(); paletteTime = elapsed; }
        uniforms.pointer.value.lerp(target, .035);
        camera.position.x += (target.x * .6 - camera.position.x) * .025;
        camera.position.y += (4 + target.y * .3 + scroll * 1.5 - camera.position.y) * .025;
        camera.lookAt(0, -.4 + scroll * .8, -5);
        constellation.rotation.y = Math.sin(elapsed * .04) * .12;
        constellation.position.y = Math.sin(elapsed * .12) * .3;
        const active = element.dataset.section || "home";
        if (!weights.has(active)) weights.set(active, 0);
        if (active !== "home" && !environments.has(active)) {
          const environment = createEnvironment(active, innerWidth < 768);
          environments.set(active, environment);
          scene.add(environment.group);
        }
        const colors = [uniforms.primary.value, uniforms.secondary.value, uniforms.tertiary.value];
        for (const [id, previousWeight] of weights) {
          const weight = THREE.MathUtils.lerp(previousWeight, id === active ? 1 : 0, .1);
          weights.set(id, weight);
          if (id === "home") {
            home.visible = weight > .005;
            uniforms.opacity.value = weight * .42;
            lineMaterial.uniforms.opacity.value = weight * .1;
          } else {
            const env = environments.get(id)!;
            env.group.visible = weight > .005;
            if (env.group.visible) env.update(elapsed, weight, colors, uniforms.pointer.value, scroll, Math.exp(-3 * (elapsed - clickedAt)));
          }
          if (id !== active && weight <= .005) weights.delete(id);
        }
        renderer.render(scene, camera);
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", resize);
      const lost = (event: Event) => { event.preventDefault(); releaseScene(); };
      renderer.domElement.addEventListener("webglcontextlost", lost);
      releaseScene = () => {
        cancelAnimationFrame(frame); observer.disconnect();
        environments.forEach(env => env.dispose());
        window.removeEventListener("pointerdown", reactToClick);
        window.removeEventListener("pointermove", move); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", resize);
        renderer.domElement.removeEventListener("webglcontextlost", lost);
        [geometry, lineGeometry, floatGeometry, linkGeometry].forEach(item => item.dispose());
        material.dispose(); lineMaterial.dispose(); renderer.dispose(); renderer.domElement.remove();
      };
    }
    syncMotion();
    document.addEventListener("visibilitychange", syncMotion);
    preference.addEventListener("change", syncMotion);
    return () => { window.removeEventListener("scroll", selectSection); window.removeEventListener("resize", selectSection); disposed = true; releaseScene(); document.removeEventListener("visibilitychange", syncMotion); preference.removeEventListener("change", syncMotion); };
  }, []);

  return <div ref={host} className="data-background" aria-hidden="true">
    <div className="data-clouds" /><div className="data-aurora" /><div className="data-grid" /><div className="data-light" />
  </div>;
}
