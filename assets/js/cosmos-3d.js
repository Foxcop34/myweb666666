/* ==========================================================================
   提瓦特与星海 · Cinematic 3D WebGL Celestial Orrery (Three.js)
   - Procedural 2D->3D CanvasTextures (continents, ley-lines, clouds, moons, nebula)
   - Luminous Fresnel-style glow sprites & ornate Genshin golden astrolabe rings
   - Full 360° spherical orbit + inertia + pan + zoom + camera fly-to target
   - Crisp projected floating HTML nameplates (always centered, clickable)
   ========================================================================== */

window.initCosmicAtlas = function (containerId, onSelect) {
  const container = document.getElementById(containerId);
  if (!container || typeof THREE === "undefined") return;

  const D = window.TEYVAT_DATA;

  // Ensure label layer exists
  let labelLayer = container.querySelector(".atlas-label-layer");
  if (!labelLayer) {
    labelLayer = document.createElement("div");
    labelLayer.className = "atlas-label-layer";
    container.appendChild(labelLayer);
  }

  const width = container.clientWidth || 780;
  const height = container.clientHeight || 580;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 300);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    container.innerHTML = `<div style="display:grid;place-items:center;height:100%;color:#a8a49c;padding:24px;text-align:center;">当前环境未启用 WebGL，可使用下方快捷按钮浏览星海与七国档案。</div>`;
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.insertBefore(renderer.domElement, container.firstChild);

  // ---------- Procedural Texture Generators ----------
  function makeGlowTexture(innerRgba, midRgba, outerRgba) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.32, midRgba);
    g.addColorStop(1, outerRgba);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  function makeTeyvatTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");

    // Deep stylized ocean gradient
    const ocean = ctx.createLinearGradient(0, 0, 0, 512);
    ocean.addColorStop(0.0, "#1d3557");
    ocean.addColorStop(0.25, "#102847");
    ocean.addColorStop(0.5, "#0d223d");
    ocean.addColorStop(0.75, "#122a49");
    ocean.addColorStop(1.0, "#1b3354");
    ctx.fillStyle = ocean;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle polar ice (Snezhnaya north & southern mist)
    const iceN = ctx.createLinearGradient(0, 0, 0, 118);
    iceN.addColorStop(0, "rgba(218, 240, 255, 0.92)");
    iceN.addColorStop(0.55, "rgba(165, 212, 245, 0.55)");
    iceN.addColorStop(1, "rgba(165, 212, 245, 0)");
    ctx.fillStyle = iceN;
    ctx.fillRect(0, 0, 1024, 118);

    // Painterly continents representing Teyvat regions
    const landmasses = [
      // Snezhnaya (north)
      { x: 520, y: 84, rx: 145, ry: 44, col: "#b9dcf2", glow: "#7cc8f5" },
      // Nod-Krai (northwest frontier)
      { x: 375, y: 126, rx: 72, ry: 32, col: "#749db8", glow: "#8ce0ff" },
      // Mondstadt (northeast emerald)
      { x: 645, y: 185, rx: 76, ry: 46, col: "#3d7a64", glow: "#57d1b0" },
      // Liyue (east amber-gold mountains)
      { x: 575, y: 262, rx: 95, ry: 54, col: "#9a7c45", glow: "#e6b85c" },
      // Inazuma (southeast archipelago)
      { x: 740, y: 330, rx: 52, ry: 30, col: "#5f4987", glow: "#b682ff" },
      // Sumeru (central rainforest + golden desert)
      { x: 430, y: 272, rx: 96, ry: 56, col: "#4a7a42", glow: "#7dd957" },
      { x: 365, y: 295, rx: 58, ry: 36, col: "#b08f52", glow: "#e6b85c" },
      // Fontaine (elevated hydro plateau)
      { x: 425, y: 192, rx: 70, ry: 40, col: "#366c96", glow: "#4db8ff" },
      // Natlan (western volcanic crimson lands)
      { x: 255, y: 288, rx: 86, ry: 50, col: "#8a4636", glow: "#ff7252" },
    ];

    // Soft coastal glow first
    landmasses.forEach((m) => {
      const g = ctx.createRadialGradient(m.x, m.y, 10, m.x, m.y, Math.max(m.rx, m.ry) * 1.4);
      g.addColorStop(0, m.glow + "44");
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(m.x, m.y, m.rx * 1.4, m.ry * 1.4, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Organic landmass silhouettes
    landmasses.forEach((m) => {
      ctx.fillStyle = m.col;
      for (let i = 0; i < 6; i++) {
        const ox = Math.sin(i * 1.7 + m.x) * m.rx * 0.28;
        const oy = Math.cos(i * 2.1 + m.y) * m.ry * 0.25;
        ctx.beginPath();
        ctx.ellipse(m.x + ox, m.y + oy, m.rx * (0.48 + (i % 3) * 0.14), m.ry * (0.45 + ((i + 1) % 3) * 0.13), i * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Glowing Golden Ley-Line Veins connecting nations
    ctx.strokeStyle = "rgba(246, 227, 176, 0.42)";
    ctx.lineWidth = 1.6;
    const links = [
      [0, 1], [1, 7], [7, 2], [2, 3], [3, 4], [3, 5], [5, 7], [5, 8], [1, 8], [0, 2],
    ];
    links.forEach(([a, b]) => {
      const A = landmasses[a], B = landmasses[b];
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      const cx = (A.x + B.x) / 2 + (B.y - A.y) * 0.12;
      const cy = (A.y + B.y) / 2 - (B.x - A.x) * 0.08;
      ctx.quadraticCurveTo(cx, cy, B.x, B.y);
      ctx.stroke();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeCloudTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 512;
      const y = 30 + Math.random() * 196;
      const r = 18 + Math.random() * 44;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, "rgba(255, 250, 238, 0.28)");
      g.addColorStop(1, "rgba(255, 250, 238, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.9, r * 0.55, (Math.random() - 0.5) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    return new THREE.CanvasTexture(c);
  }

  function makePlanetTexture(baseHex, bandHex, spotHex) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 6) {
      ctx.fillStyle = bandHex;
      ctx.globalAlpha = 0.08 + 0.16 * Math.abs(Math.sin(y * 0.07));
      ctx.fillRect(0, y, 512, 4 + Math.random() * 8);
    }
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 28; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 256;
      const r = 8 + Math.random() * 26;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r);
      g.addColorStop(0, spotHex);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    return new THREE.CanvasTexture(c);
  }

  function addHaloSprite(parent, colorRgba, size) {
    const tex = makeGlowTexture(colorRgba, colorRgba.replace(/[\d.]+\)$/, "0.28)"), "rgba(0,0,0,0)");
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.scale.set(size, size, 1);
    parent.add(sp);
    return sp;
  }

  // ---------- Lighting ----------
  scene.add(new THREE.AmbientLight(0xd9e4ff, 0.72));
  const sunLight = new THREE.PointLight(0xffedc2, 2.4, 140);
  sunLight.position.set(16, 14, 18);
  scene.add(sunLight);
  const fillLight = new THREE.PointLight(0x62a4ff, 1.4, 100);
  fillLight.position.set(-18, -8, -14);
  scene.add(fillLight);

  // ---------- Cosmic Background: Colored Starfield + Nebula ----------
  const starGeo = new THREE.BufferGeometry();
  const STAR_COUNT = 2600;
  const starPos = new Float32Array(STAR_COUNT * 3);
  const starColors = new Float32Array(STAR_COUNT * 3);
  const palette = [
    new THREE.Color(0xfff6dc),
    new THREE.Color(0x9bd7ff),
    new THREE.Color(0xdcb8ff),
    new THREE.Color(0xffd28a),
  ];
  for (let i = 0; i < STAR_COUNT; i++) {
    const r = 36 + Math.random() * 75;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const col = palette[i % palette.length];
    starColors[i * 3] = col.r;
    starColors[i * 3 + 1] = col.g;
    starColors[i * 3 + 2] = col.b;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false })
    )
  );

  // Distant luminous nebula clouds
  [
    { pos: [-18, 8, -28], color: "rgba(96, 142, 255, 0.22)", size: 32 },
    { pos: [20, -6, -30], color: "rgba(182, 114, 255, 0.20)", size: 30 },
    { pos: [0, 14, -34], color: "rgba(235, 194, 110, 0.16)", size: 36 },
  ].forEach((n) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowTexture(n.color, n.color.replace(/[\d.]+\)$/, "0.08)"), "rgba(0,0,0,0)"),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.position.set(...n.pos);
    sp.scale.set(n.size, n.size, 1);
    scene.add(sp);
  });

  // ---------- Root Orrery Group ----------
  const orrery = new THREE.Group();
  scene.add(orrery);
  const clickables = [];
  const labelEntries = [];

  function registerLabel(text, subText, color, anchorObj, kind, data) {
    const el = document.createElement("button");
    el.className = "atlas-3d-label";
    el.style.setProperty("--lbl-col", color);
    el.innerHTML = `<span class="lbl-dot"></span><span>${text}</span>`;
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      focusObject(kind, data.id);
    });
    labelLayer.appendChild(el);
    labelEntries.push({ el, anchorObj, kind, data });
  }

  // ---------- Central Teyvat Globe + Clouds + Rim ----------
  const teyvatData = D.cosmos.find((c) => c.id === "teyvat-world");
  const teyvatGroup = new THREE.Group();
  orrery.add(teyvatGroup);

  const teyvatMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.35, 64, 48),
    new THREE.MeshStandardMaterial({
      map: makeTeyvatTexture(),
      roughness: 0.58,
      metalness: 0.18,
      emissive: new THREE.Color(0x0c1a30),
      emissiveIntensity: 0.45,
    })
  );
  teyvatMesh.userData = { kind: "cosmos", data: teyvatData };
  teyvatGroup.add(teyvatMesh);
  clickables.push(teyvatMesh);

  const cloudMesh = new THREE.Mesh(
    new THREE.SphereGeometry(2.43, 48, 36),
    new THREE.MeshBasicMaterial({
      map: makeCloudTexture(),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  teyvatGroup.add(cloudMesh);

  // Atmospheric Fresnel-like Halo
  addHaloSprite(teyvatGroup, "rgba(116, 188, 255, 0.52)", 7.2);
  registerLabel("提瓦特", "CORE", "#f6e7c5", teyvatGroup, "cosmos", teyvatData);

  // Golden Astrolabe Rings around Teyvat (False Sky)
  function addAstrolabeRing(radius, tube, tiltX, tiltZ, color, opacity) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(radius, tube, 12, 160),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
    );
    r.rotation.x = tiltX;
    r.rotation.z = tiltZ;
    orrery.add(r);
    return r;
  }

  const falseSkyData = D.cosmos.find((c) => c.id === "false-sky");
  const falseSkyShell = new THREE.Mesh(
    new THREE.SphereGeometry(4.1, 28, 20),
    new THREE.MeshBasicMaterial({ color: 0x7cb8ff, wireframe: true, transparent: true, opacity: 0.085 })
  );
  falseSkyShell.userData = { kind: "cosmos", data: falseSkyData };
  orrery.add(falseSkyShell);

  const ringA = addAstrolabeRing(4.12, 0.028, Math.PI / 2, 0.14, 0xe8cb86, 0.48);
  const ringB = addAstrolabeRing(4.24, 0.016, Math.PI / 2.6, -0.32, 0x9cd8ff, 0.34);
  const ringC = addAstrolabeRing(4.0, 0.012, Math.PI / 1.65, 0.55, 0xe8cb86, 0.24);

  // Golden Stardust Belt along the ecliptic
  const dustGeo = new THREE.BufferGeometry();
  const DUST_N = 900;
  const dustPos = new Float32Array(DUST_N * 3);
  for (let i = 0; i < DUST_N; i++) {
    const rad = 4.6 + Math.random() * 1.4;
    const ang = Math.random() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(ang) * rad;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 0.28;
    dustPos[i * 3 + 2] = Math.sin(ang) * rad;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustBelt = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0xf4dca0, size: 0.065, transparent: true, opacity: 0.58, depthWrite: false })
  );
  orrery.add(dustBelt);

  // ---------- 8 Nation Beacons on Teyvat Surface ----------
  const regionAnchors = {};
  D.regions.forEach((reg) => {
    const elHex = D.elements[reg.element].color;
    const elColor = new THREE.Color(elHex);
    const phi = ((90 - reg.mapPos.lat) * Math.PI) / 180;
    const theta = ((reg.mapPos.lon + 180) * Math.PI) / 180;
    const r = 2.48;
    const pos = new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );

    const anchor = new THREE.Group();
    anchor.position.copy(pos);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      new THREE.MeshBasicMaterial({ color: elColor })
    );
    crystal.userData = { kind: "region", data: reg };
    anchor.add(crystal);
    clickables.push(crystal);

    // Glow sprite on each nation beacon
    addHaloSprite(anchor, elHex.replace("#", "rgba(") ? `rgba(${elColor.r * 255 | 0},${elColor.g * 255 | 0},${elColor.b * 255 | 0},0.85)` : "rgba(255,255,255,0.8)", 0.72);

    teyvatGroup.add(anchor);
    regionAnchors[reg.id] = anchor;
    registerLabel(reg.name, reg.ideal, elHex, anchor, "region", reg);
  });

  // ---------- Orbiting Outer Planets & Realms ----------
  const PLANET_STYLE = {
    celestia: { base: "#fff2c9", band: "#e6c373", spot: "#ffffff", ring: true, ringCol: 0xffe8b0 },
    "three-moons": { base: "#cfe8ff", band: "#8dc6ff", spot: "#ffffff", ring: true, ringCol: 0x9cd8ff },
    "skirk-homeworld": { base: "#432c7a", band: "#8f7cff", spot: "#d2b8ff", ring: true, ringCol: 0xb197fc },
    "traveler-origin": { base: "#d69438", band: "#ffe08a", spot: "#fff6dc", ring: false, ringCol: 0xffd670 },
    "abyss-realm": { base: "#2a0c21", band: "#c92a55", spot: "#ff5c7c", ring: true, ringCol: 0xff4d6d },
  };

  const orbiters = [];
  const cosmosAnchors = { "teyvat-world": teyvatGroup, "false-sky": falseSkyShell };
  const initialAngles = {
    celestia: 0.9,
    "three-moons": 2.45,
    "skirk-homeworld": -0.55,
    "traveler-origin": 3.55,
    "abyss-realm": 1.85,
  };

  D.cosmos.forEach((c) => {
    if (c.id === "teyvat-world" || c.id === "false-sky") return;
    const style = PLANET_STYLE[c.id] || { base: c.color, band: "#ffffff", spot: c.color, ring: false };
    const orbitScale = c.orbit * 0.88; // tighter framing so everything sits cleanly inside viewport

    // Orbit path
    addAstrolabeRing(orbitScale, 0.015, Math.PI / 2, 0, new THREE.Color(c.color), 0.24);

    const group = new THREE.Group();
    const colObj = new THREE.Color(c.color);

    if (c.id === "celestia") {
      // Stylized floating golden citadel island instead of a plain sphere
      const base = new THREE.Mesh(
        new THREE.ConeGeometry(0.58, 0.72, 6),
        new THREE.MeshStandardMaterial({ color: 0xfff0c4, emissive: 0xe6c373, emissiveIntensity: 0.45, roughness: 0.3 })
      );
      base.rotation.x = Math.PI;
      base.userData = { kind: "cosmos", data: c };
      group.add(base);
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.22, 0.95, 6),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe8a3, emissiveIntensity: 0.75 })
      );
      spire.position.y = 0.62;
      group.add(spire);
      clickables.push(base);
    } else {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(c.radius * 1.08, 40, 32),
        new THREE.MeshStandardMaterial({
          map: makePlanetTexture(style.base, style.band, style.spot),
          roughness: 0.42,
          metalness: 0.16,
          emissive: colObj,
          emissiveIntensity: 0.28,
        })
      );
      mesh.userData = { kind: "cosmos", data: c };
      group.add(mesh);
      clickables.push(mesh);

      if (c.id === "three-moons") {
        // Two extra companion moons (Eternal & Iridescent)
        [
          { r: 0.19, pos: [0.85, 0.24, 0.22], col: 0xfbe7b8 },
          { r: 0.16, pos: [-0.72, -0.22, -0.28], col: 0xffa6c9 },
        ].forEach((m) => {
          const sat = new THREE.Mesh(
            new THREE.SphereGeometry(m.r, 20, 16),
            new THREE.MeshStandardMaterial({ color: m.col, emissive: m.col, emissiveIntensity: 0.45 })
          );
          sat.position.set(...m.pos);
          group.add(sat);
        });
      }
    }

    if (style.ring) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(c.radius * 1.5, c.radius * 2.08, 64),
        new THREE.MeshBasicMaterial({
          color: style.ringCol,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.42,
        })
      );
      ring.rotation.x = Math.PI / 2.35;
      ring.rotation.y = 0.25;
      group.add(ring);
    }

    addHaloSprite(group, `rgba(${colObj.r * 255 | 0},${colObj.g * 255 | 0},${colObj.b * 255 | 0},0.65)`, c.radius * 5.2);

    const angle = initialAngles[c.id] ?? 0;
    group.position.set(Math.cos(angle) * orbitScale, c.y, Math.sin(angle) * orbitScale);
    orrery.add(group);
    orbiters.push({ group, data: c, angle, orbitScale });
    cosmosAnchors[c.id] = group;
    registerLabel(c.name.split("（")[0], c.type, c.color, group, "cosmos", c);
  });

  // ---------- Full 360° Spherical Orbit + Smooth Fly-To Camera ----------
  let theta = 0.48, targetTheta = 0.48;
  let phi = 1.12, targetPhi = 1.12;
  let radius = 26, targetRadius = 26;
  const lookAtCur = new THREE.Vector3(0, 0, 0);
  const lookAtTarget = new THREE.Vector3(0, 0, 0);
  let trackedAnchor = null;
  let autoSpin = true;
  let isDragging = false, isPanning = false, moved = false, lastX = 0, lastY = 0;

  const dom = renderer.domElement;
  dom.style.cursor = "grab";
  dom.addEventListener("contextmenu", (e) => e.preventDefault());

  dom.addEventListener("pointerdown", (e) => {
    isDragging = true;
    isPanning = e.button === 2 || e.shiftKey;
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
    if (isPanning) {
      trackedAnchor = null;
      const panScale = radius * 0.0014;
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
      lookAtTarget.addScaledVector(right, -dx * panScale);
      lookAtTarget.addScaledVector(up, dy * panScale);
    } else {
      targetTheta -= dx * 0.007;
      targetPhi = Math.max(0.08, Math.min(Math.PI - 0.08, targetPhi - dy * 0.0065));
    }
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener("pointerup", () => {
    isDragging = false;
    isPanning = false;
    dom.style.cursor = "grab";
  });

  dom.addEventListener("wheel", (e) => {
    e.preventDefault();
    targetRadius = Math.max(4.6, Math.min(44, targetRadius + e.deltaY * 0.025));
  }, { passive: false });

  // Raycast click on 3D bodies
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
      const { kind, data } = hits[0].object.userData;
      focusObject(kind, data.id);
    }
  });

  function focusObject(kind, id) {
    if (kind === "region") {
      const r = D.regions.find((x) => x.id === id);
      if (!r) return;
      trackedAnchor = regionAnchors[r.id] || teyvatGroup;
      targetRadius = 6.2;
      if (onSelect) onSelect("region", r);
    } else if (kind === "cosmos") {
      const c = D.cosmos.find((x) => x.id === id);
      if (!c) return;
      if (c.id === "teyvat-world") {
        trackedAnchor = null;
        lookAtTarget.set(0, 0, 0);
        targetRadius = 9.5;
      } else if (c.id === "false-sky") {
        trackedAnchor = null;
        lookAtTarget.set(0, 0, 0);
        targetRadius = 14.5;
      } else {
        trackedAnchor = cosmosAnchors[c.id] || null;
        targetRadius = Math.max(5.5, c.radius * 7.2);
      }
      if (onSelect) onSelect("cosmos", c);
    }
  }

  window.focusAtlasTarget = focusObject;
  window.setAtlasView = function (preset) {
    trackedAnchor = null;
    lookAtTarget.set(0, 0, 0);
    if (preset === "reset") {
      targetTheta = 0.48; targetPhi = 1.12; targetRadius = 26;
    } else if (preset === "top") {
      targetTheta = 0.0; targetPhi = 0.14; targetRadius = 28;
    } else if (preset === "side") {
      targetTheta = 0.35; targetPhi = Math.PI / 2; targetRadius = 26;
    } else if (preset === "teyvat") {
      targetRadius = 8.4; targetPhi = 1.15;
    } else if (preset === "zoomIn") {
      targetRadius = Math.max(4.6, targetRadius * 0.78);
    } else if (preset === "zoomOut") {
      targetRadius = Math.min(44, targetRadius * 1.28);
    }
  };
  window.toggleAtlasSpin = function () {
    autoSpin = !autoSpin;
    return autoSpin;
  };

  function handleResize() {
    const nw = container.clientWidth;
    const nh = container.clientHeight;
    if (!nw || !nh) return;
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  }
  window.addEventListener("resize", handleResize);
  setTimeout(handleResize, 60);

  // ---------- Render Loop & 3D->2D Floating Labels ----------
  const projVec = new THREE.Vector3();
  let prev = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (autoSpin && !isDragging) {
      targetTheta += dt * 0.09;
    }

    // Track orbiting planet smoothly if selected
    if (trackedAnchor) {
      trackedAnchor.getWorldPosition(lookAtTarget);
    }

    theta += (targetTheta - theta) * 0.09;
    phi += (targetPhi - phi) * 0.09;
    radius += (targetRadius - radius) * 0.09;
    lookAtCur.lerp(lookAtTarget, 0.09);

    camera.position.set(
      lookAtCur.x + radius * Math.sin(phi) * Math.sin(theta),
      lookAtCur.y + radius * Math.cos(phi),
      lookAtCur.z + radius * Math.sin(phi) * Math.cos(theta)
    );
    camera.lookAt(lookAtCur);

    // Ambient rotations
    teyvatGroup.rotation.y += dt * (autoSpin ? 0.08 : 0);
    cloudMesh.rotation.y += dt * 0.035;
    falseSkyShell.rotation.y -= dt * 0.025;
    ringA.rotation.z += dt * 0.05;
    ringB.rotation.y -= dt * 0.04;
    ringC.rotation.x += dt * 0.03;
    dustBelt.rotation.y += dt * 0.025;

    orbiters.forEach((o) => {
      if (autoSpin) o.angle += dt * o.data.speed * 0.35;
      o.group.position.set(
        Math.cos(o.angle) * o.orbitScale,
        o.data.y + Math.sin(now * 0.001 + o.angle) * 0.22,
        Math.sin(o.angle) * o.orbitScale
      );
      o.group.children[0].rotation.y += dt * 0.32;
    });

    renderer.render(scene, camera);

    // Update projected HTML labels
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    for (const entry of labelEntries) {
      entry.anchorObj.getWorldPosition(projVec);
      // Show nation pin labels cleanly when zoomed in reasonably; hide far back of globe
      if (entry.kind === "region") {
        const isFront = projVec.clone().normalize().dot(camera.position.clone().sub(lookAtCur).normalize()) > -0.15;
        if (!isFront && radius > 11) {
          entry.el.style.opacity = "0";
          entry.el.style.pointerEvents = "none";
          continue;
        }
      }
      projVec.project(camera);
      if (projVec.z > 1) {
        entry.el.style.opacity = "0";
        entry.el.style.pointerEvents = "none";
        continue;
      }
      const x = (projVec.x * 0.5 + 0.5) * cw;
      const y = (-projVec.y * 0.5 + 0.5) * ch - (entry.kind === "region" ? 16 : 24);
      const inBounds = x > 24 && x < cw - 24 && y > 40 && y < ch - 48;
      entry.el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      entry.el.style.opacity = inBounds ? (entry.kind === "region" && radius > 20 ? "0.68" : "0.96") : "0";
      entry.el.style.pointerEvents = inBounds ? "auto" : "none";
    }
  }
  requestAnimationFrame(animate);
};
