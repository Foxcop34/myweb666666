/* ==========================================================================
   3D Cosmic & Teyvat Atlas — Interactive Three.js WebGL Orrery
   Renders Teyvat Globe + 8 Nation Beacons + False Sky + Three Moons +
   Outer Worlds (Skirk's Homeworld, Twin Homeworld, Abyssal Realm, Celestia)
   ========================================================================== */

window.initCosmicAtlas = function (containerId, onSelect) {
  const container = document.getElementById(containerId);
  if (!container || typeof THREE === "undefined") return;

  const D = window.TEYVAT_DATA;
  const width = container.clientWidth || 760;
  const height = container.clientHeight || 560;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 200);
  camera.position.set(0, 7.5, 22);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    container.innerHTML = `<div style="display:grid;place-items:center;height:100%;color:#a8a49c;padding:24px;text-align:center;">当前环境未启用 WebGL，可使用下方快捷按钮浏览星海与七国档案。</div>`;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  container.appendChild(renderer.domElement);

  // Lighting
  const ambient = new THREE.AmbientLight(0xd8e0ff, 0.65);
  scene.add(ambient);
  const keyLight = new THREE.PointLight(0xffe8b8, 2.2, 100);
  keyLight.position.set(10, 12, 16);
  scene.add(keyLight);
  const rimLight = new THREE.PointLight(0x6ea8ff, 1.3, 80);
  rimLight.position.set(-14, -6, -12);
  scene.add(rimLight);

  // Root world group (rotated by drag)
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Deep Starfield
  const starGeo = new THREE.BufferGeometry();
  const STAR_COUNT = 1600;
  const starPos = new Float32Array(STAR_COUNT * 3);
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 32 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xfff4d6, size: 0.16, transparent: true, opacity: 0.78 });
  scene.add(new THREE.Points(starGeo, starMat));

  // Clickable Registry
  const clickables = [];

  // Central Teyvat Globe
  const teyvatData = D.cosmos.find((c) => c.id === "teyvat-world");
  const teyvatGeo = new THREE.SphereGeometry(2.2, 48, 36);
  const teyvatMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c4a,
    emissive: 0x101c33,
    roughness: 0.55,
    metalness: 0.25,
  });
  const teyvatMesh = new THREE.Mesh(teyvatGeo, teyvatMat);
  teyvatMesh.userData = { kind: "cosmos", data: teyvatData };
  worldGroup.add(teyvatMesh);
  clickables.push(teyvatMesh);

  // Stylized Golden Wireframe Lattice on Teyvat
  const gridMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.23, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xdcc28a, wireframe: true, transparent: true, opacity: 0.14 })
  );
  worldGroup.add(gridMesh);

  // Atmospheric Halo
  const haloMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.48, 36, 24),
    new THREE.MeshBasicMaterial({ color: 0x5da9ff, transparent: true, opacity: 0.12, side: THREE.BackSide })
  );
  worldGroup.add(haloMesh);

  // False Sky Dome (Multi-layered celestial cage)
  const falseSkyData = D.cosmos.find((c) => c.id === "false-sky");
  const falseSkyMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(4.4, 2),
    new THREE.MeshBasicMaterial({ color: 0x6ea8ff, wireframe: true, transparent: true, opacity: 0.16 })
  );
  falseSkyMesh.userData = { kind: "cosmos", data: falseSkyData };
  worldGroup.add(falseSkyMesh);
  clickables.push(falseSkyMesh);

  // Astrolabe Golden Rings
  function addRing(radius, tiltX, tiltZ, color, opacity) {
    const geo = new THREE.TorusGeometry(radius, 0.018, 8, 128);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = tiltX;
    ring.rotation.z = tiltZ;
    worldGroup.add(ring);
    return ring;
  }
  const astrolabe1 = addRing(4.45, Math.PI / 2, 0.15, 0xdcc28a, 0.25);
  const astrolabe2 = addRing(4.55, Math.PI / 3, -0.35, 0x8ce0ff, 0.16);

  // 8 Region Beacon Pins on Teyvat Surface
  const regionPins = [];
  D.regions.forEach((reg) => {
    const elColor = new THREE.Color(D.elements[reg.element].color);
    const phi = ((90 - reg.mapPos.lat) * Math.PI) / 180;
    const theta = ((reg.mapPos.lon + 180) * Math.PI) / 180;
    const r = 2.34;
    const x = -r * Math.sin(phi) * Math.cos(theta);
    const y = r * Math.cos(phi);
    const z = r * Math.sin(phi) * Math.sin(theta);

    const pin = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshBasicMaterial({ color: elColor })
    );
    pin.position.set(x, y, z);
    pin.userData = { kind: "region", data: reg };
    worldGroup.add(pin);
    clickables.push(pin);
    regionPins.push(pin);

    // Subtle beacon halo
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshBasicMaterial({ color: elColor, transparent: true, opacity: 0.28 })
    );
    glow.position.copy(pin.position);
    worldGroup.add(glow);
  });

  // Orbiting Cosmic Realms (Celestia, Three Moons, Skirk's Homeworld, Twin Homeworld, Abyss)
  const orbiters = [];
  D.cosmos.forEach((c, idx) => {
    if (c.id === "teyvat-world" || c.id === "false-sky") return;
    // Orbit track ring
    addRing(c.orbit, Math.PI / 2, 0, new THREE.Color(c.color), 0.18);

    const group = new THREE.Group();
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(c.radius, 28, 22),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(c.color),
        emissive: new THREE.Color(c.color),
        emissiveIntensity: 0.35,
        roughness: 0.4,
      })
    );
    sphere.userData = { kind: "cosmos", data: c };
    group.add(sphere);
    clickables.push(sphere);

    // Add planetary ring for outer worlds
    if (c.id === "skirk-homeworld" || c.id === "three-moons" || c.id === "abyss-realm") {
      const pRing = new THREE.Mesh(
        new THREE.RingGeometry(c.radius * 1.35, c.radius * 1.75, 40),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c.color),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.38,
        })
      );
      pRing.rotation.x = Math.PI / 2.4;
      group.add(pRing);
    }

    // Three moons extra satellites
    if (c.id === "three-moons") {
      [0, 1].forEach((m) => {
        const sat = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 16, 12),
          new THREE.MeshBasicMaterial({ color: m === 0 ? 0xf6e7c5 : 0xff9ec7 })
        );
        sat.position.set(m === 0 ? 0.85 : -0.75, m === 0 ? 0.25 : -0.3, 0.3);
        group.add(sat);
      });
    }

    const baseAngle = idx * 1.25;
    group.position.set(Math.cos(baseAngle) * c.orbit, c.y, Math.sin(baseAngle) * c.orbit);
    worldGroup.add(group);
    orbiters.push({ group, sphere, data: c, angle: baseAngle });
  });

  // Orbit Controls (lightweight built-in drag + wheel)
  let rotY = 0.35, rotX = 0.26, targetRotY = 0.35, targetRotX = 0.26;
  let camZ = 22, targetCamZ = 22;
  let isDragging = false, moved = false, lastX = 0, lastY = 0;

  const dom = renderer.domElement;
  dom.style.cursor = "grab";

  dom.addEventListener("pointerdown", (e) => {
    isDragging = true;
    moved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    dom.style.cursor = "grabbing";
  });

  window.addEventListener("pointermove", (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
    targetRotY += dx * 0.006;
    targetRotX = Math.max(-1.1, Math.min(1.1, targetRotX + dy * 0.005));
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
    dom.style.cursor = "grab";
  });

  dom.addEventListener("wheel", (e) => {
    e.preventDefault();
    targetCamZ = Math.max(7.5, Math.min(34, targetCamZ + e.deltaY * 0.02));
  }, { passive: false });

  // Raycasting click handler
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  dom.addEventListener("click", (e) => {
    if (moved) return;
    const rect = dom.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickables, false);
    if (hits.length) {
      const hit = hits[0].object;
      if (onSelect) onSelect(hit.userData.kind, hit.userData.data);
    }
  });

  // Expose camera focus API for external buttons
  window.focusAtlasTarget = function (kind, id) {
    if (kind === "region") {
      const r = D.regions.find((x) => x.id === id);
      if (r) {
        targetCamZ = 8.8;
        targetRotY = -(r.mapPos.lon * Math.PI) / 180 + Math.PI * 0.1;
        targetRotX = (r.mapPos.lat * Math.PI) / 180 * 0.7;
        if (onSelect) onSelect("region", r);
      }
    } else if (kind === "cosmos") {
      const c = D.cosmos.find((x) => x.id === id);
      if (c) {
        targetCamZ = c.orbit === 0 ? 9.5 : Math.min(30, 14 + c.orbit * 0.9);
        if (onSelect) onSelect("cosmos", c);
      }
    }
  };

  window.addEventListener("resize", () => {
    const nw = container.clientWidth;
    const nh = container.clientHeight;
    if (!nw || !nh) return;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  // Animation loop
  let prev = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (!isDragging) targetRotY += dt * 0.06;
    rotY += (targetRotY - rotY) * 0.08;
    rotX += (targetRotX - rotX) * 0.08;
    camZ += (targetCamZ - camZ) * 0.08;

    worldGroup.rotation.y = rotY;
    worldGroup.rotation.x = rotX;
    camera.position.z = camZ;

    falseSkyMesh.rotation.y -= dt * 0.03;
    astrolabe1.rotation.z += dt * 0.04;
    astrolabe2.rotation.y -= dt * 0.035;

    regionPins.forEach((p, idx) => {
      const s = 1 + Math.sin(now * 0.004 + idx) * 0.14;
      p.scale.set(s, s, s);
    });

    orbiters.forEach((o) => {
      o.angle += dt * o.data.speed * 0.45;
      o.group.position.set(
        Math.cos(o.angle) * o.data.orbit,
        o.data.y + Math.sin(now * 0.001 + o.angle) * 0.18,
        Math.sin(o.angle) * o.data.orbit
      );
      o.sphere.rotation.y += dt * 0.4;
    });

    renderer.render(scene, camera);
  }
  requestAnimationFrame(animate);
};
