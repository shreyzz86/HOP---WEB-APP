/* House of Prayas — Reversible Scroll Animations & Parallax
   Strictly isolated from #enquiryForm (never touches form elements or form events). */
(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 1. Split-word masked headline reveals (excluding #contact form area) */
  const splitTargets = document.querySelectorAll("[data-split-reveal]");
  splitTargets.forEach((el) => {
    if (el.closest("#enquiryForm")) return;

    const walkAndWrap = (node, wordIndexRef) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text || !text.trim()) return;
        const frag = document.createDocumentFragment();
        const parts = text.split(/(\s+)/);
        parts.forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(part));
          } else {
            const mask = document.createElement("span");
            mask.className = "word-mask";
            const inner = document.createElement("span");
            inner.className = "word-inner";
            inner.style.setProperty("--word-delay", Math.min(wordIndexRef.count * 45, 360) + "ms");
            inner.textContent = part;
            mask.appendChild(inner);
            frag.appendChild(mask);
            wordIndexRef.count += 1;
          }
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("hand-underline__svg")) {
        Array.from(node.childNodes).forEach((child) => walkAndWrap(child, wordIndexRef));
      }
    };

    walkAndWrap(el, { count: 0 });
  });

  /* 2. Reversible IntersectionObserver (plays on enter AND resets on exit) */
  const animTargets = Array.from(document.querySelectorAll("[data-anim], [data-split-reveal]"))
    .filter((el) => !el.closest("#enquiryForm") && !el.closest(".enquiry-card"));

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    animTargets.forEach((el) => el.classList.add("is-in"));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
          } else {
            entry.target.classList.remove("is-in");
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    animTargets.forEach((el) => io.observe(el));

    /* Re-observe active page targets when hash/page changes */
    window.addEventListener("hashchange", () => {
      requestAnimationFrame(() => {
        animTargets.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
            el.classList.add("is-in");
          } else {
            el.classList.remove("is-in");
          }
        });
      });
    });
  }

  /* 3. Subtle 60fps scroll parallax on decorative numerals & reel media */
  if (!prefersReducedMotion) {
    const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"))
      .filter((el) => !el.closest("#enquiryForm"));

    let ticking = false;
    const updateParallax = () => {
      ticking = false;
      const vh = window.innerHeight || 800;
      parallaxEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        if (rect.bottom < -100 || rect.top > vh + 100) return;
        const speed = parseFloat(el.getAttribute("data-parallax")) || 0.08;
        const axis = el.getAttribute("data-parallax-axis") || "y";
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const shift = Math.max(-42, Math.min(42, centerOffset * speed));
        if (axis === "x") {
          el.style.transform = "translate3d(" + shift.toFixed(1) + "px, 0, 0)";
        } else {
          el.style.transform = "translate3d(0, " + shift.toFixed(1) + "px, 0)";
        }
      });
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateParallax);
        }
      },
      { passive: true }
    );
    updateParallax();
  }
})();
