import { useEffect, useRef } from "react";

type Three = typeof import("three");

interface Node {
  x: number;
  y: number;
  z: number;
  human: boolean;
}

function buildGraph(count: number): { nodes: Node[]; edges: Array<[number, number]> } {
  const nodes: Node[] = [];
  for (let i = 0; i < count; i += 1) {
    const human = i < count / 2;
    const t = (i % (count / 2)) / (count / 2);
    const angle = t * Math.PI * 2 + (human ? 0 : 0.7);
    const radius = 0.55 + Math.random() * 1.35;
    nodes.push({
      x: (human ? -2.1 : 2.1) + Math.cos(angle) * radius,
      y: Math.sin(angle) * radius * 0.72,
      z: (Math.random() - 0.5) * 1.6,
      human,
    });
  }
  const edges: Array<[number, number]> = [];
  const link = (a: number, b: number) => {
    if (a !== b) edges.push([a, b]);
  };
  for (let i = 0; i < nodes.length; i += 1) {
    const current = nodes[i];
    if (!current) continue;
    const near = nodes
      .map((node, index) => ({ index, d: Math.hypot(node.x - current.x, node.y - current.y) }))
      .filter((item) => item.index !== i && nodes[item.index]?.human === current.human)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2);
    for (const item of near) link(i, item.index);
  }
  // Bridges between the human cluster and the AI cluster.
  for (let i = 0; i < 7; i += 1) {
    const a = Math.floor(Math.random() * (nodes.length / 2));
    const b = Math.floor(nodes.length / 2 + Math.random() * (nodes.length / 2));
    link(a, b);
  }
  return { nodes, edges };
}

function dotTexture(three: Three): import("three").Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.35, "rgba(255,255,255,0.75)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new three.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export default function GraphBackground() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    void import("three").then((three) => {
      if (disposed || !host) return;

      const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      const canvas = document.createElement("canvas");
      canvas.className = "hero-graph-canvas";
      host.appendChild(canvas);

      const renderer = new three.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setClearColor(0x000000, 0);

      const scene = new three.Scene();
      const camera = new three.PerspectiveCamera(55, 1, 0.1, 40);
      camera.position.set(0, 0, 6.4);

      const group = new three.Group();
      scene.add(group);

      const wide = window.innerWidth >= 760;
      const { nodes, edges } = buildGraph(wide ? 84 : 52);
      const extent = Math.max(...nodes.map((node) => Math.abs(node.x)), 1) + 0.3;

      const pointPositions = new Float32Array(nodes.length * 3);
      const pointColors = new Float32Array(nodes.length * 3);
      const human = new three.Color(darkQuery.matches ? 0xffb27a : 0xd9824f);
      const ai = new three.Color(darkQuery.matches ? 0x7e9cff : 0x3d6fe0);
      nodes.forEach((node, index) => {
        pointPositions[index * 3] = node.x;
        pointPositions[index * 3 + 1] = node.y;
        pointPositions[index * 3 + 2] = node.z;
        const color = node.human ? human : ai;
        pointColors[index * 3] = color.r;
        pointColors[index * 3 + 1] = color.g;
        pointColors[index * 3 + 2] = color.b;
      });

      const pointGeometry = new three.BufferGeometry();
      pointGeometry.setAttribute("position", new three.BufferAttribute(pointPositions, 3));
      const pointColorAttribute = new three.BufferAttribute(pointColors, 3);
      pointGeometry.setAttribute("color", pointColorAttribute);
      const sprite = dotTexture(three);
      const pointMaterial = new three.PointsMaterial({
        size: 0.16,
        map: sprite,
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        opacity: darkQuery.matches ? 0.95 : 0.72,
        blending: darkQuery.matches ? three.AdditiveBlending : three.NormalBlending,
      });
      const points = new three.Points(pointGeometry, pointMaterial);
      group.add(points);

      const linePositions = new Float32Array(edges.length * 6);
      const lineColors = new Float32Array(edges.length * 6);
      edges.forEach(([a, b], index) => {
        const first = nodes[a];
        const second = nodes[b];
        if (!first || !second) return;
        linePositions.set([first.x, first.y, first.z, second.x, second.y, second.z], index * 6);
        const ca = first.human ? human : ai;
        const cb = second.human ? human : ai;
        lineColors.set([ca.r, ca.g, ca.b, cb.r, cb.g, cb.b], index * 6);
      });
      const lineGeometry = new three.BufferGeometry();
      lineGeometry.setAttribute("position", new three.BufferAttribute(linePositions, 3));
      const lineColorAttribute = new three.BufferAttribute(lineColors, 3);
      lineGeometry.setAttribute("color", lineColorAttribute);
      const lineMaterial = new three.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: darkQuery.matches ? 0.24 : 0.18,
        depthWrite: false,
        blending: darkQuery.matches ? three.AdditiveBlending : three.NormalBlending,
      });
      const lines = new three.LineSegments(lineGeometry, lineMaterial);
      group.add(lines);

      const resize = () => {
        const width = host.clientWidth;
        const height = host.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        const halfWidth =
          Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
        group.scale.setScalar(Math.min(1.9, Math.max(1, halfWidth / extent)));
      };
      resize();
      const observer = new ResizeObserver(resize);
      observer.observe(host);

      let pointerX = 0;
      let pointerY = 0;
      let targetX = 0;
      let targetY = 0;
      const onPointer = (event: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        pointerX = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
        pointerY = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });

      let frame = 0;
      let running = false;
      let visible = true;
      let last = 0;
      const reduced = motionQuery.matches;

      const render = (time: number) => {
        if (!running) return;
        frame = requestAnimationFrame(render);
        // Cap ambient motion at ~30 fps; it is decoration, not feedback.
        if (time - last < 33) return;
        last = time;
        targetX += (pointerX * 0.16 - targetX) * 0.04;
        targetY += (-pointerY * 0.12 - targetY) * 0.04;
        group.rotation.y = targetX;
        group.rotation.x = targetY;
        group.rotation.z = Math.sin(time * 0.00006) * 0.035;
        group.position.x = Math.sin(time * 0.00008) * 0.08;
        pointMaterial.size = 0.16 + Math.sin(time * 0.0011) * 0.012;
        renderer.render(scene, camera);
      };

      const start = () => {
        if (reduced || running) {
          renderer.render(scene, camera);
          return;
        }
        running = true;
        frame = requestAnimationFrame(render);
      };
      const stop = () => {
        running = false;
        cancelAnimationFrame(frame);
      };

      const onVisibility = () => {
        if (document.hidden) stop();
        else if (visible) start();
      };
      document.addEventListener("visibilitychange", onVisibility);

      const io = new IntersectionObserver(
        ([entry]) => {
          visible = Boolean(entry?.isIntersecting);
          if (visible && !document.hidden) start();
          else stop();
        },
        { threshold: 0.02 },
      );
      io.observe(host);

      const restyle = () => {
        const isDark = darkQuery.matches;
        human.set(isDark ? 0xffb27a : 0xd9824f);
        ai.set(isDark ? 0x7e9cff : 0x3d6fe0);
        nodes.forEach((node, index) => {
          const color = node.human ? human : ai;
          pointColors[index * 3] = color.r;
          pointColors[index * 3 + 1] = color.g;
          pointColors[index * 3 + 2] = color.b;
        });
        pointColorAttribute.needsUpdate = true;
        edges.forEach(([a, b], index) => {
          const first = nodes[a];
          const second = nodes[b];
          if (!first || !second) return;
          const ca = first.human ? human : ai;
          const cb = second.human ? human : ai;
          lineColors.set([ca.r, ca.g, ca.b, cb.r, cb.g, cb.b], index * 6);
        });
        lineColorAttribute.needsUpdate = true;
        pointMaterial.opacity = isDark ? 0.95 : 0.72;
        lineMaterial.opacity = isDark ? 0.24 : 0.18;
        pointMaterial.blending = isDark ? three.AdditiveBlending : three.NormalBlending;
        lineMaterial.blending = isDark ? three.AdditiveBlending : three.NormalBlending;
        pointMaterial.needsUpdate = true;
        lineMaterial.needsUpdate = true;
        renderer.render(scene, camera);
      };
      darkQuery.addEventListener("change", restyle);

      start();

      cleanup = () => {
        stop();
        observer.disconnect();
        io.disconnect();
        document.removeEventListener("visibilitychange", onVisibility);
        window.removeEventListener("pointermove", onPointer);
        darkQuery.removeEventListener("change", restyle);
        sprite.dispose();
        pointGeometry.dispose();
        pointMaterial.dispose();
        lineGeometry.dispose();
        lineMaterial.dispose();
        renderer.dispose();
        canvas.remove();
      };
    });

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={hostRef} className="hero-graph" aria-hidden="true" />;
}
