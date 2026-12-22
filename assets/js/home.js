/* ============================================================================
   MAIN SCRIPT
   Sections:
     A. Setup and feature flags
     B. Video embeds
     C. Footer year and contact form
     D. Hero intro
     E. Smooth scrolling (Lenis)
     F. Navigation (scrolled state, mobile menu, anchor links)
     G. Custom cursor
     H. Scroll reveals (GSAP ScrollTrigger)
     J. Hero 3D waveform (Three.js)
   Everything is wrapped in guards so a missing library or a WebGL failure
   never breaks the page or logs errors.
   ============================================================================ */
(function(){
"use strict";

/* --------------------------------------------------------------------------
   A. SETUP AND FEATURE FLAGS
   -------------------------------------------------------------------------- */
var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var finePointer  = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
var isMobile     = window.matchMedia("(max-width: 860px)").matches;
var hasGSAP      = typeof window.gsap !== "undefined";
var hasST        = hasGSAP && typeof window.ScrollTrigger !== "undefined";
var hasThree     = typeof window.THREE !== "undefined";
var hasLenis     = typeof window.Lenis !== "undefined";

if (hasST) gsap.registerPlugin(ScrollTrigger);

var ACCENT = 0xE8A33D;
var CREAM  = 0xF5F2EB;

/* --------------------------------------------------------------------------
   B. VIDEO EMBEDS
   The markup holds a plain YouTube link; with JS on it becomes the player.
   -------------------------------------------------------------------------- */
document.querySelectorAll("[data-embed]").forEach(function(box){
  var url = box.getAttribute("data-embed") || "";
  if (url.indexOf("http") === 0){
    var iframe = document.createElement("iframe");
    iframe.src = url;
    iframe.title = box.getAttribute("data-embed-title") || "Video";
    iframe.loading = "lazy";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    box.innerHTML = "";
    box.appendChild(iframe);
  }
});

/* --------------------------------------------------------------------------
   C. FOOTER YEAR
   -------------------------------------------------------------------------- */
var yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* --------------------------------------------------------------------------
   C2. CONTACT FORM (progressive enhancement over Netlify Forms)
   Sends the form with fetch so the visitor gets a thank you without a page
   reload. If anything fails, it shows an email fallback. With JavaScript off,
   this handler never runs and the form submits the normal way to Netlify.
   -------------------------------------------------------------------------- */
var contactForm = document.querySelector(".contact-form");
var formStatus = document.getElementById("form-status");
if (contactForm && formStatus){
  contactForm.addEventListener("submit", function(e){
    e.preventDefault();

    // Encode the fields the way Netlify Forms expects
    var data = new FormData(contactForm);
    var encoded = new URLSearchParams(data).toString();

    formStatus.className = "form-status";
    formStatus.textContent = "Sending...";

    // Local preview (opening the file directly) cannot post anywhere, and
    // trying would log a network error. Show a friendly note instead.
    if (location.protocol === "file:"){
      contactForm.classList.add("sent");
      formStatus.className = "form-status ok";
      formStatus.textContent = "Looks good. This form sends for real once the site is live on Netlify.";
      return;
    }

    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: encoded
    })
    .then(function(res){
      if (!res.ok) throw new Error("bad status");
      contactForm.classList.add("sent");
      formStatus.className = "form-status ok";
      formStatus.textContent = "Thanks, your message is in. I'll reply by email.";
    })
    .catch(function(){
      formStatus.className = "form-status err";
      formStatus.textContent = "Your message didn't send. Please email john@jbobby.com instead.";
    });
  });
}

/* --------------------------------------------------------------------------
   D. HERO INTRO
   The hero starts hidden only once GSAP is confirmed working, so a script
   failure can never leave the page blank.
   -------------------------------------------------------------------------- */
if (hasGSAP && !reduceMotion){
  gsap.timeline()
    .fromTo("#hero-title .line-inner", { yPercent: 110 }, { yPercent: 0, duration: 0.9, stagger: 0.1, ease: "power4.out" }, 0)
    .fromTo("#hero [data-reveal]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: "power3.out" }, 0.25)
    .from(".scroll-hint", { opacity: 0, duration: 0.6 }, 0.6);
}

/* --------------------------------------------------------------------------
   E. SMOOTH SCROLLING (LENIS)
   Lenis drives the scroll, GSAP's ticker drives Lenis, and ScrollTrigger
   listens to Lenis so everything stays in sync.
   -------------------------------------------------------------------------- */
var lenis = null;
if (hasLenis && hasGSAP && !reduceMotion){
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
  lenis.on("scroll", function(){ if (hasST) ScrollTrigger.update(); });
  gsap.ticker.add(function(time){ lenis.raf(time * 1000); });
  gsap.ticker.lagSmoothing(0);
}

/* --------------------------------------------------------------------------
   F. NAVIGATION
   -------------------------------------------------------------------------- */
var nav = document.getElementById("nav");
var stickyCta = document.getElementById("sticky-cta");
var heroEl = document.getElementById("hero");
var contactEl = document.getElementById("contact");
function onScrollNav(){
  var y = window.scrollY;
  if (nav) nav.classList.toggle("scrolled", y > 40);

  // Sticky CTA: appears once the hero is scrolled past, and hides again
  // when the contact section (which has its own big CTA) reaches the screen.
  if (stickyCta){
    var pastHero = heroEl ? y > heroEl.offsetHeight * 0.75 : y > 600;
    var contactClose = contactEl
      ? contactEl.getBoundingClientRect().top < window.innerHeight * 0.9
      : false;
    var show = pastHero && !contactClose;
    stickyCta.classList.toggle("visible", show);
    stickyCta.inert = !show;
  }
}
window.addEventListener("scroll", onScrollNav, { passive: true });
window.addEventListener("resize", onScrollNav, { passive: true });
onScrollNav();

// Mobile menu open and close
var menuBtn = document.getElementById("menu-btn");
var menuOverlay = document.getElementById("menu-overlay");
function closeMenu(){
  document.body.classList.remove("menu-open");
  if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  if (lenis) lenis.start();
}
if (menuBtn){
  menuBtn.addEventListener("click", function(){
    var open = document.body.classList.toggle("menu-open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (lenis) open ? lenis.stop() : lenis.start();
  });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && document.body.classList.contains("menu-open")){ closeMenu(); menuBtn.focus(); }
  });
}

// Smooth scroll for every in-page anchor (menu links close the menu first)
document.querySelectorAll('a[href^="#"]').forEach(function(a){
  a.addEventListener("click", function(e){
    var target = document.querySelector(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    closeMenu();
    if (lenis){
      lenis.scrollTo(target, { offset: -20, duration: 1.4 });
    } else {
      target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }
  });
});

/* --------------------------------------------------------------------------
   G. CUSTOM CURSOR
   A small dot lerps toward the mouse and scales up over anything clickable.
   Only runs on devices with a fine pointer, never with reduced motion.
   -------------------------------------------------------------------------- */
var cursorEl = document.querySelector(".cursor");
if (cursorEl && finePointer && !reduceMotion){
  var cx = -100, cy = -100, tx = -100, ty = -100, cScale = 1, tScale = 1;
  window.addEventListener("pointermove", function(e){ tx = e.clientX; ty = e.clientY; }, { passive: true });
  document.addEventListener("pointerover", function(e){
    tScale = e.target.closest("a, button, .work-card, .door, .embed") ? 2.6 : 1;
  });
  (function cursorLoop(){
    cx += (tx - cx) * 0.18;
    cy += (ty - cy) * 0.18;
    cScale += (tScale - cScale) * 0.15;
    cursorEl.style.transform =
      "translate(" + (cx - 6) + "px," + (cy - 6) + "px) scale(" + cScale.toFixed(3) + ")";
    requestAnimationFrame(cursorLoop);
  })();
} else if (cursorEl){
  cursorEl.style.display = "none";
}

/* --------------------------------------------------------------------------
   H. SCROLL REVEALS AND STAT COUNT UP
   -------------------------------------------------------------------------- */
if (hasST && !reduceMotion){

  // Fade and rise for everything tagged data-reveal (outside the hero,
  // which is handled by the hero intro)
  document.querySelectorAll("[data-reveal]").forEach(function(el){
    if (el.closest("#hero")) return;
    gsap.fromTo(el,
      { opacity: 0, y: 36 },
      {
        opacity: 1, y: 0, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true }
      });
  });

  // Headline line masks: wrap each .reveal-lines heading's text in mask
  // spans, then slide the lines up with a stagger
  document.querySelectorAll(".reveal-lines").forEach(function(h){
    var lines = h.querySelectorAll(".line-inner");
    // Headings without pre-split lines get wrapped as one line
    if (!lines.length){
      h.innerHTML = '<span class="line"><span class="line-inner">' + h.innerHTML + "</span></span>";
      lines = h.querySelectorAll(".line-inner");
    }
    gsap.fromTo(lines,
      { yPercent: 110 },
      {
        yPercent: 0, duration: 1.1, stagger: 0.12, ease: "power4.out",
        scrollTrigger: { trigger: h, start: "top 86%", once: true }
      });
  });

}

/* --------------------------------------------------------------------------
   J. HERO 3D WAVEFORM (THREE.JS)
   A wide ribbon of particles undulating like a soundwave in slow motion.
   Particles near the cursor lift and ease back. On scroll the camera
   pulls back and the ribbon sinks and fades. The render loop pauses
   when the hero is off screen or the tab is hidden.
   -------------------------------------------------------------------------- */
function initHeroScene(){
  if (!hasThree || reduceMotion) return;
  var canvas = document.getElementById("hero-canvas");
  if (!canvas) return;

  var renderer;
  try{
    renderer = new THREE.WebGLRenderer({
      canvas: canvas, alpha: true, antialias: false, powerPreference: "high-performance"
    });
  } catch(err){
    canvas.style.display = "none";  // CSS gradient hero takes over
    return;
  }

  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(DPR);
  renderer.setClearColor(0x000000, 0);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  var CAM_BASE = { x: 0, y: 2.3, z: 9 };
  camera.position.set(CAM_BASE.x, CAM_BASE.y, CAM_BASE.z);

  // --- Particle ribbon -----------------------------------------------------
  // Roughly 3,500 particles on desktop, about half on mobile.
  var COLS = isMobile ? 130 : 240;
  var ROWS = isMobile ? 11 : 15;
  var COUNT = COLS * ROWS;
  var WIDTH = 30, DEPTH = 3.4;

  var positions = new Float32Array(COUNT * 3);
  var colors = new Float32Array(COUNT * 3);
  var baseX = new Float32Array(COUNT);
  var baseZ = new Float32Array(COUNT);
  var env = new Float32Array(COUNT);      // amplitude envelope per particle
  var push = new Float32Array(COUNT);     // cursor ripple offset

  var accent = new THREE.Color(ACCENT);
  var cream = new THREE.Color(CREAM);
  var tmp = new THREE.Color();

  var i, c, r, x, z, t;
  i = 0;
  for (c = 0; c < COLS; c++){
    for (r = 0; r < ROWS; r++){
      x = (c / (COLS - 1) - 0.5) * WIDTH;
      z = (r / (ROWS - 1) - 0.5) * DEPTH;
      baseX[i] = x;
      baseZ[i] = z;
      // Bell curve: tall in the middle of the ribbon, quiet at the edges,
      // like a waveform with a loud center
      env[i] = 0.25 + Math.exp(-Math.pow(x / (WIDTH * 0.28), 2)) * 1.1;
      positions[i * 3] = x;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = z;
      // Mostly warm accent with off white sparks mixed in
      t = Math.random();
      tmp.copy(accent).lerp(cream, t < 0.75 ? t * 0.35 : 0.9);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
      i++;
    }
  }

  var geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  var posAttr = geo.getAttribute("position");

  // Soft round sprite so particles glow instead of rendering as squares
  var spriteCanvas = document.createElement("canvas");
  spriteCanvas.width = spriteCanvas.height = 64;
  var ctx = spriteCanvas.getContext("2d");
  var grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  var sprite = new THREE.CanvasTexture(spriteCanvas);

  var mat = new THREE.PointsMaterial({
    size: isMobile ? 0.09 : 0.075,
    map: sprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });

  var points = new THREE.Points(geo, mat);
  var group = new THREE.Group();
  group.add(points);
  scene.add(group);

  // --- Mouse ripple --------------------------------------------------------
  var raycaster = new THREE.Raycaster();
  var ndc = new THREE.Vector2(-10, -10);
  var plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  var hit = new THREE.Vector3();
  var hasPointer = false;
  var parallax = { x: 0, y: 0 };

  window.addEventListener("pointermove", function(e){
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    parallax.x = ndc.x;
    parallax.y = ndc.y;
    hasPointer = true;
  }, { passive: true });

  // --- Scroll: pull back, sink, fade (driven by ScrollTrigger) -------------
  var scrollP = { p: 0 };
  if (hasST){
    ScrollTrigger.create({
      trigger: "#hero",
      start: "top top",
      end: "bottom top",
      scrub: true,
      onUpdate: function(self){
        scrollP.p = self.progress;
        canvas.style.opacity = String(1 - self.progress * 0.9);
      }
    });
  }

  // --- Resize --------------------------------------------------------------
  function resize(){
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Tall phone screens: slide the wave down so it sits under the buttons, not the text
    if (h > w * 1.3) camera.setViewOffset(w, h, 0, -h * 0.27, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  window.addEventListener("resize", resize);
  resize();

  // --- Render loop with pause when off screen or tab hidden ----------------
  var running = false;
  var rafId = null;
  var heroVisible = true;
  var RIPPLE_R2 = 7.5;    // squared radius of the cursor ripple

  // Slow devices: drop to 1x resolution, then freeze on a still frame rather
  // than let the wave stutter below 24 fps.
  var slowSince = 0, lastNow = 0, avgMs = 16, lowRes = false, frozen = false;
  function watchFrameRate(now){
    var ms = now - lastNow;
    lastNow = now;
    if (ms > 250) { slowSince = now; return; }   // first frame, or back from another tab
    avgMs += (ms - avgMs) * 0.05;
    if (avgMs < 1000 / 24){ slowSince = now; return; }
    if (now - slowSince < 1500) return;
    if (!lowRes && DPR > 1){ lowRes = true; renderer.setPixelRatio(1); resize(); slowSince = now; avgMs = 16; }
    else frozen = true;
  }

  function frame(now){
    rafId = null;
    if (!running) return;
    watchFrameRate(now);
    var time = now * 0.001;
    var p = scrollP.p;

    // Cursor position projected onto the ribbon plane
    var px = 999, pz = 999;
    if (hasPointer && p < 0.85){
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(plane, hit)){
        px = hit.x - group.position.x;
        pz = hit.z;
      }
    }

    // Animate every particle: layered sine waves plus the cursor ripple
    var arr = posAttr.array;
    var n, bx, bz, wave, dx, dz, d2, target;
    for (n = 0; n < COUNT; n++){
      bx = baseX[n];
      bz = baseZ[n];
      wave = env[n] * (
        Math.sin(bx * 0.5 + time * 1.05) * 0.8 +
        Math.sin(bx * 1.3 - time * 0.65 + bz * 0.9) * 0.42 +
        Math.sin(bx * 3.1 + time * 1.9 + bz * 2.0) * 0.14
      );
      target = 0;
      dx = px - bx;
      dz = pz - bz;
      d2 = dx * dx + dz * dz;
      if (d2 < RIPPLE_R2){
        target = (1 - d2 / RIPPLE_R2);
        target = target * target * 1.6;
      }
      // Rise quickly toward the cursor, ease back down slowly
      push[n] += (target - push[n]) * (target > push[n] ? 0.16 : 0.045);
      arr[n * 3 + 1] = wave + push[n];
    }
    posAttr.needsUpdate = true;

    // Gentle idle drift plus mouse parallax; scroll pulls the camera back
    // and sinks the ribbon
    camera.position.x = CAM_BASE.x + Math.sin(time * 0.12) * 0.55 + parallax.x * 0.5;
    camera.position.y = CAM_BASE.y + Math.sin(time * 0.09) * 0.22 + parallax.y * 0.3 + p * 1.6;
    camera.position.z = CAM_BASE.z + p * 6.5;
    group.position.y = -p * 4.2;
    group.rotation.z = Math.sin(time * 0.05) * 0.02;
    mat.opacity = 0.9 * (1 - p * 0.85);
    camera.lookAt(0, group.position.y * 0.5, 0);

    renderer.render(scene, camera);
    if (!frozen) rafId = requestAnimationFrame(frame);
  }

  function updateRunning(){
    var shouldRun = heroVisible && !document.hidden;
    if (shouldRun && !running){
      running = true;
      rafId = requestAnimationFrame(frame);
    } else if (!shouldRun){
      running = false;
      if (rafId){ cancelAnimationFrame(rafId); rafId = null; }
    }
  }

  new IntersectionObserver(function(entries){
    heroVisible = entries[0].isIntersecting;
    updateRunning();
  }, { threshold: 0 }).observe(canvas);

  document.addEventListener("visibilitychange", updateRunning);
  updateRunning();
}
initHeroScene();

})();
