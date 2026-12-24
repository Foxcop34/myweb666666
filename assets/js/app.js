/* ==========================================================================
   提瓦特大陆 HUST 分校 · Interactive Engine (Starfield, Lightbox, Reveal)
   ========================================================================== */

(function () {
  // 1. Subtle Celestial Starfield Background
  const canvas = document.getElementById("starfield");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0;
    const stars = [];
    const COUNT = 65;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", resize);
    resize();

    for (let i = 0; i < COUNT; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.5 + 0.4,
        vy: Math.random() * 0.16 + 0.04,
        phase: Math.random() * Math.PI * 2,
      });
    }

    function tick(t) {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.y -= s.vy;
        if (s.y < -4) { s.y = h + 4; s.x = Math.random() * w; }
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.0018 + s.phase));
        ctx.fillStyle = `rgba(250, 227, 176, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // 2. Sticky Navbar Scroll Effect
  const nav = document.querySelector(".site-nav");
  if (nav) {
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // 3. Scroll Reveal Animations
  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  // 4. Fullscreen Lightbox for any element with [data-lightbox]
  const lbItems = Array.from(document.querySelectorAll("[data-lightbox]"));
  if (lbItems.length) {
    const overlay = document.createElement("div");
    overlay.className = "lightbox";
    overlay.innerHTML = `
      <button class="lb-btn lb-close" aria-label="关闭">×</button>
      <button class="lb-btn lb-prev" aria-label="上一张">‹</button>
      <div class="lightbox-inner">
        <img id="lbImg" alt="" />
        <div class="lightbox-caption" id="lbCap"></div>
      </div>
      <button class="lb-btn lb-next" aria-label="下一张">›</button>
    `;
    document.body.appendChild(overlay);

    const lbImg = overlay.querySelector("#lbImg");
    const lbCap = overlay.querySelector("#lbCap");
    let currentIndex = 0;

    function show(idx) {
      currentIndex = (idx + lbItems.length) % lbItems.length;
      const el = lbItems[currentIndex];
      const src = el.getAttribute("data-lightbox") || el.querySelector("img")?.src;
      const cap = el.getAttribute("data-caption") || el.querySelector("img")?.alt || "";
      lbImg.src = src;
      lbCap.textContent = `${cap} (${currentIndex + 1} / ${lbItems.length})`;
      overlay.classList.add("open");
      document.body.style.overflow = "hidden";
    }

    function close() {
      overlay.classList.remove("open");
      document.body.style.overflow = "";
    }

    lbItems.forEach((el, idx) => el.addEventListener("click", () => show(idx)));
    overlay.querySelector(".lb-close").addEventListener("click", close);
    overlay.querySelector(".lb-prev").addEventListener("click", () => show(currentIndex - 1));
    overlay.querySelector(".lb-next").addEventListener("click", () => show(currentIndex + 1));
    overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
    document.addEventListener("keydown", (e) => {
      if (!overlay.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(currentIndex - 1);
      if (e.key === "ArrowRight") show(currentIndex + 1);
    });
  }
})();
