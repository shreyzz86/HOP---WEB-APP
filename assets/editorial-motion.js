/* House of Prayas — GSAP + ScrollTrigger Motion & Split-Text Reveals
   Strictly isolated from #enquiryForm (never touches form elements or form events). */
(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";

  /* 0. Rotating capabilities band (scoped solely to #creativesRotatorStage) */
  (function initCreativesRotator() {
    const stage = document.getElementById("creativesRotatorStage");
    if (!stage || stage.dataset.rotatorInit === "true") return;
    stage.dataset.rotatorInit = "true";

    const phrases = [
      "Content",
      "Brand Identity",
      "Social Media Presence",
      "Design",
      "Strategy and Team work"
    ];
    const HOLD_MS = 3500;
    let currentIndex = 0;
    let timerId = null;
    let isTransitioning = false;

    const buildPhraseEl = (text, splitChars) => {
      const el = document.createElement("span");
      el.className = "rotator-phrase";
      if (!splitChars) {
        el.textContent = text;
        return el;
      }
      const words = text.split(" ");
      words.forEach((word, wIdx) => {
        const wordWrap = document.createElement("span");
        wordWrap.style.display = "inline-block";
        wordWrap.style.whiteSpace = "nowrap";
        Array.from(word).forEach((ch) => {
          const span = document.createElement("span");
          span.className = "rotator-char";
          span.textContent = ch;
          wordWrap.appendChild(span);
        });
        el.appendChild(wordWrap);
        if (wIdx < words.length - 1) {
          el.appendChild(document.createTextNode(" "));
        }
      });
      return el;
    };

    const canGSAPAnimate = hasGSAP && !prefersReducedMotion;
    let currentEl = stage.querySelector(".rotator-phrase");
    if (currentEl) {
      const replaced = buildPhraseEl(phrases[0], canGSAPAnimate);
      replaced.classList.add("is-current");
      stage.replaceChild(replaced, currentEl);
      currentEl = replaced;
    } else {
      currentEl = buildPhraseEl(phrases[0], canGSAPAnimate);
      currentEl.classList.add("is-current");
      stage.appendChild(currentEl);
    }

    const scheduleNext = () => {
      clearTimeout(timerId);
      if (document.hidden) return;
      timerId = window.setTimeout(advancePhrase, HOLD_MS);
    };

    const advancePhrase = () => {
      if (isTransitioning || document.hidden) return;
      isTransitioning = true;

      const nextIndex = (currentIndex + 1) % phrases.length;
      const outgoingEl = currentEl;
      const incomingEl = buildPhraseEl(phrases[nextIndex], canGSAPAnimate);
      stage.appendChild(incomingEl);

      if (!canGSAPAnimate) {
        /* Reduced-motion / CSS-only simple crossfade */
        incomingEl.style.opacity = "0";
        incomingEl.style.transition = "opacity 0.35s ease";
        outgoingEl.style.transition = "opacity 0.35s ease";
        requestAnimationFrame(() => {
          outgoingEl.style.opacity = "0";
          incomingEl.style.opacity = "";
          incomingEl.classList.add("is-current");
        });
        window.setTimeout(() => {
          if (outgoingEl.parentNode === stage) stage.removeChild(outgoingEl);
          currentEl = incomingEl;
          currentIndex = nextIndex;
          isTransitioning = false;
          scheduleNext();
        }, 380);
        return;
      }

      const gsap = window.gsap;
      const outChars = outgoingEl.querySelectorAll(".rotator-char");
      const inChars = incomingEl.querySelectorAll(".rotator-char");

      gsap.killTweensOf(outChars);
      gsap.killTweensOf(inChars);

      const tl = gsap.timeline({
        onComplete: () => {
          if (outgoingEl.parentNode === stage) stage.removeChild(outgoingEl);
          incomingEl.classList.add("is-current");
          currentEl = incomingEl;
          currentIndex = nextIndex;
          isTransitioning = false;
          scheduleNext();
        }
      });

      /* Outgoing: slide up, rotateX, subtle blur & fade */
      tl.to(outChars, {
        y: -26,
        rotateX: 44,
        opacity: 0,
        filter: "blur(4px)",
        duration: 0.56,
        stagger: 0.016,
        ease: "power2.in"
      }, 0);

      /* Incoming (overlaps slightly at 0.2s so there is no empty flash) */
      tl.fromTo(
        inChars,
        {
          y: 28,
          rotateX: -48,
          opacity: 0,
          filter: "blur(5px)"
        },
        {
          y: 0,
          rotateX: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.78,
          stagger: 0.02,
          ease: "power3.out",
          clearProps: "filter,transform"
        },
        0.2
      );
    };

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        clearTimeout(timerId);
        timerId = null;
      } else if (!isTransitioning) {
        scheduleNext();
      }
    });

    scheduleNext();
  })();

  if (prefersReducedMotion || !hasGSAP) {
    /* Everything remains visible with simple CSS transitions */
    return;
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("js-motion");

  /* Helper: accessible text splitter (preserves aria-label for screen readers) */
  function splitElementText(el, mode) {
    if (!el || el.closest("#enquiryForm") || el.dataset.splitDone === "true") return [];
    const fullText = el.textContent.replace(/\s+/g, " ").trim();
    if (!el.getAttribute("aria-label")) {
      el.setAttribute("aria-label", fullText);
    }
    el.dataset.splitDone = "true";

    const tokens = [];
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        if (!text || !text.trim()) return;
        const frag = document.createDocumentFragment();

        if (mode === "chars") {
          const words = text.split(/(\s+)/);
          words.forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) {
              frag.appendChild(document.createTextNode(w));
            } else {
              const wordWrap = document.createElement("span");
              wordWrap.className = "word-mask perspective-wrap";
              wordWrap.setAttribute("aria-hidden", "true");
              Array.from(w).forEach((ch) => {
                const span = document.createElement("span");
                span.className = "split-char";
                span.textContent = ch;
                wordWrap.appendChild(span);
                tokens.push(span);
              });
              frag.appendChild(wordWrap);
            }
          });
        } else {
          const parts = text.split(/(\s+)/);
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(part));
            } else {
              const mask = document.createElement("span");
              mask.className = "word-mask";
              mask.setAttribute("aria-hidden", "true");
              const inner = document.createElement("span");
              inner.className = "split-word";
              inner.textContent = part;
              mask.appendChild(inner);
              frag.appendChild(mask);
              tokens.push(inner);
            }
          });
        }

        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains("hand-underline__svg")) {
        Array.from(node.childNodes).forEach(walk);
      }
    };

    walk(el);
    return tokens;
  }

  /* 1. Prepare split headlines with varied styles per section */
  const heroTitle = document.querySelector("#home .hero-title[data-split-reveal]");
  const heroChars = splitElementText(heroTitle, "chars");

  const aboutTitle = document.querySelector("#about .display-h2[data-split-reveal]");
  const aboutWords = splitElementText(aboutTitle, "words");

  const foundingQuote = document.querySelector(".founding-quote[data-split-reveal]");
  const quoteWords = splitElementText(foundingQuote, "words");

  const venturesTitle = document.querySelector("#ventures .display-h2[data-split-reveal]");
  const venturesChars = splitElementText(venturesTitle, "chars");

  const creativesTitle = document.querySelector("#creatives .creatives-layout .display-h2[data-split-reveal]");
  const creativesWords = splitElementText(creativesTitle, "words");

  const workTitle = document.querySelector("#work .display-h2[data-split-reveal]");
  const workWords = splitElementText(workTitle, "words");

  /* 2. Reversible IntersectionObserver for [data-anim] blocks outside #enquiryForm */
  const animTargets = Array.from(document.querySelectorAll("[data-anim]"))
    .filter((el) => !el.closest("#enquiryForm") && !el.closest(".enquiry-card"));

  const animObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
        } else {
          entry.target.classList.remove("is-in");
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );
  animTargets.forEach((el) => animObserver.observe(el));

  /* 3. Build / rebuild GSAP ScrollTriggers for the active page */
  let scrollCtx = null;

  function setupPageAnimations() {
    if (scrollCtx) {
      scrollCtx.revert();
    }

    scrollCtx = gsap.context(() => {
      const activePage = document.querySelector(".page-view.is-active");
      if (!activePage) return;
      const pageName = activePage.getAttribute("data-page");

      /* Hero: 3D letter-by-letter perspective reveal */
      if (pageName === "home" && heroChars.length) {
        gsap.fromTo(
          heroChars,
          { yPercent: 115, rotateX: -72, opacity: 0 },
          {
            yPercent: 0,
            rotateX: 0,
            opacity: 1,
            duration: 0.78,
            stagger: 0.028,
            ease: "power3.out",
            scrollTrigger: {
              trigger: "#home",
              start: "top 85%",
              end: "bottom 15%",
              toggleActions: "play reverse play reverse"
            }
          }
        );
      }

      /* About: clip-path + masked slide-up + scrubbed Founding Quote */
      if (pageName === "about") {
        if (aboutWords.length) {
          gsap.fromTo(
            aboutWords,
            { yPercent: 110, clipPath: "inset(0 0 100% 0)", opacity: 0 },
            {
              yPercent: 0,
              clipPath: "inset(0 0 0% 0)",
              opacity: 1,
              duration: 0.7,
              stagger: 0.06,
              ease: "power3.out",
              scrollTrigger: {
                trigger: "#about",
                start: "top 82%",
                end: "bottom 18%",
                toggleActions: "play reverse play reverse"
              }
            }
          );
        }

        if (quoteWords.length) {
          gsap.fromTo(
            quoteWords,
            { opacity: 0.18, y: 10 },
            {
              opacity: 1,
              y: 0,
              stagger: 0.08,
              ease: "none",
              scrollTrigger: {
                trigger: ".founding-section",
                start: "top 80%",
                end: "center 45%",
                scrub: 0.6
              }
            }
          );
        }
      }

      /* Ventures: staggered letter scale-in */
      if (pageName === "ventures" && venturesChars.length) {
        gsap.fromTo(
          venturesChars,
          { scale: 0.65, y: 24, opacity: 0 },
          {
            scale: 1,
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.025,
            ease: "back.out(1.4)",
            scrollTrigger: {
              trigger: "#ventures",
              start: "top 85%",
              end: "bottom 15%",
              toggleActions: "play reverse play reverse"
            }
          }
        );
      }

      /* Prayas Creatives + Services + Marquee + Our Work */
      if (pageName === "creatives") {
        if (creativesWords.length) {
          gsap.fromTo(
            creativesWords,
            { yPercent: 90, opacity: 0, filter: "blur(6px)" },
            {
              yPercent: 0,
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.75,
              stagger: 0.07,
              ease: "power3.out",
              scrollTrigger: {
                trigger: "#creatives",
                start: "top 85%",
                end: "bottom 15%",
                toggleActions: "play reverse play reverse"
              }
            }
          );
        }

        /* Scrubbed service step counter (desktop >= 768px) */
        const serviceCards = Array.from(document.querySelectorAll(".service-card"));
        const stepCounter = document.getElementById("servicesStepCounter");
        if (serviceCards.length && stepCounter && window.innerWidth >= 768) {
          ScrollTrigger.create({
            trigger: ".creatives-services-wrap",
            start: "top 75%",
            end: "bottom 35%",
            scrub: true,
            onUpdate: (self) => {
              const idx = Math.min(
                serviceCards.length - 1,
                Math.floor(self.progress * serviceCards.length)
              );
              stepCounter.textContent = "0" + (idx + 1) + " / 0" + serviceCards.length;
              serviceCards.forEach((c, i) => c.classList.toggle("is-step-active", i === idx));
            }
          });
        }

        /* Our Work headline wipe */
        if (workWords.length) {
          gsap.fromTo(
            workWords,
            { yPercent: 105, clipPath: "inset(0 0 100% 0)", opacity: 0 },
            {
              yPercent: 0,
              clipPath: "inset(0 0 0% 0)",
              opacity: 1,
              duration: 0.72,
              stagger: 0.07,
              ease: "power3.out",
              scrollTrigger: {
                trigger: "#work",
                start: "top 82%",
                end: "bottom 15%",
                toggleActions: "play reverse play reverse"
              }
            }
          );
        }

        /* Our Work cards staggered directional + slight rotation settle */
        const reelCards = Array.from(document.querySelectorAll("#work .reel-card"));
        reelCards.forEach((card, i) => {
          const dir = card.getAttribute("data-work-dir") || "up";
          const fromVars = {
            opacity: 0,
            x: dir === "left" ? -34 : dir === "right" ? 34 : 0,
            y: dir === "up" ? 36 : 16,
            rotation: dir === "left" ? -2.2 : dir === "right" ? 2.2 : 0.8
          };
          gsap.fromTo(card, fromVars, {
            opacity: 1,
            x: 0,
            y: 0,
            rotation: 0,
            duration: 0.78,
            delay: i * 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: card,
              start: "top 88%",
              end: "bottom 12%",
              toggleActions: "play reverse play reverse"
            }
          });
        });
      }

      /* Parallax on oversized numerals & reel images inside active page */
      const parallaxEls = Array.from(activePage.querySelectorAll("[data-parallax]"))
        .filter((el) => !el.closest("#enquiryForm"));
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.getAttribute("data-parallax")) || 0.06;
        const axis = el.getAttribute("data-parallax-axis") || "y";
        const distance = speed * 320;
        gsap.fromTo(
          el,
          axis === "x" ? { x: -distance } : { y: -distance },
          {
            ...(axis === "x" ? { x: distance } : { y: distance }),
            ease: "none",
            scrollTrigger: {
              trigger: el.closest("section") || el,
              start: "top bottom",
              end: "bottom top",
              scrub: true
            }
          }
        );
      });
    });

    ScrollTrigger.refresh();
  }

  /* Animated filter transition on Our Work filter pills */
  const filterButtons = document.querySelectorAll("[data-filter]");
  const allReelCards = document.querySelectorAll("#work .reel-card[data-category]");
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const selected = btn.getAttribute("data-filter");
      allReelCards.forEach((card) => {
        const match = selected === "all" || card.getAttribute("data-category") === selected;
        if (match) {
          card.classList.remove("is-filtering-out");
          gsap.fromTo(card, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out" });
        }
      });
      setTimeout(() => ScrollTrigger.refresh(), 80);
    });
  });

  setupPageAnimations();

  window.addEventListener("hop:pagechange", () => {
    animTargets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
        el.classList.add("is-in");
      } else {
        el.classList.remove("is-in");
      }
    });
    requestAnimationFrame(setupPageAnimations);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
