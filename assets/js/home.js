/* ============================================================================
   MAIN SCRIPT
   Sections:
     A. Setup and feature flags
     B. Video embeds
     C. Footer year and contact form
     D. Hero intro
     F. Navigation (scrolled state, mobile menu, anchor links)
     H. Scroll reveals (GSAP ScrollTrigger)
     J. Editing timeline
   Everything is wrapped in guards so a missing library
   never breaks the page or logs errors.
   ============================================================================ */
(function(){
"use strict";

/* --------------------------------------------------------------------------
   A. SETUP AND FEATURE FLAGS
   -------------------------------------------------------------------------- */
var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var hasGSAP      = typeof window.gsap !== "undefined";
var hasST        = hasGSAP && typeof window.ScrollTrigger !== "undefined";

if (hasST) gsap.registerPlugin(ScrollTrigger);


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
    .fromTo("#hero-title .line-inner", { yPercent: 130 }, { yPercent: 0, duration: 0.9, stagger: 0.1, ease: "power4.out" }, 0)
    .fromTo("#hero [data-reveal]", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, ease: "power3.out" }, 0.25);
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
}
if (menuBtn){
  menuBtn.addEventListener("click", function(){
    var open = document.body.classList.toggle("menu-open");
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && document.body.classList.contains("menu-open")){ closeMenu(); menuBtn.focus(); }
  });
}

// Menu links jump straight to their section (the browser does this); the page
// never scrolls by itself.
document.querySelectorAll('a[href^="#"]').forEach(function(a){
  a.addEventListener("click", closeMenu);
});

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
      { yPercent: 130 },
      {
        yPercent: 0, duration: 1.1, stagger: 0.12, ease: "power4.out",
        scrollTrigger: { trigger: h, start: "top 86%", once: true }
      });
  });

}

/* --------------------------------------------------------------------------
   J. EDITING TIMELINE
   The playhead sits exactly where the visitor's scrolling puts it: no easing
   and no movement of its own. On phones each track has its own playhead,
   because the tracks are spread down the page.
   -------------------------------------------------------------------------- */
var timeline = document.getElementById("timeline");
if (timeline && !reduceMotion){
  var tracks = timeline.querySelectorAll(".track");
  var stacked = window.matchMedia("(max-width: 860px)");
  var queued = false;
  var pct = function(n){ return (Math.max(0, Math.min(1, n)) * 100).toFixed(2) + "%"; };
  var drawPlayhead = function(){
    queued = false;
    var vh = window.innerHeight, box = timeline.getBoundingClientRect();
    if (box.bottom < -vh || box.top > vh * 2) return;
    if (stacked.matches){
      tracks.forEach(function(t){ t.style.setProperty("--p", pct((vh * 0.92 - t.getBoundingClientRect().top) / (vh * 0.55))); });
    } else {
      tracks.forEach(function(t){ t.style.removeProperty("--p"); });
      timeline.style.setProperty("--p", pct((vh * 0.75 - box.top) / (box.height + vh * 0.15)));
    }
  };
  var queueDraw = function(){ if (!queued){ queued = true; requestAnimationFrame(drawPlayhead); } };
  window.addEventListener("scroll", queueDraw, { passive: true });
  window.addEventListener("resize", queueDraw, { passive: true });
  drawPlayhead();
}

})();
