(() => {
  const root = document.documentElement;
  const body = document.body;
  const heroStage = document.getElementById("heroStage");
  const studioStage = document.getElementById("studioStage") || document.getElementById("projects");
  const studioCardsWrap = document.getElementById("studioCards");
  const studioMarqueeTrack = document.getElementById("studioMarqueeTrack");
  const studioCards = Array.from(document.querySelectorAll(".studio-card"));
  const studioCopy = document.getElementById("studioCopy");
  const studioCtaLabel = document.getElementById("studioCtaLabel");
  const notchTrigger = document.getElementById("notchTrigger");
  const notchMenu = document.getElementById("notchMenu");
  const notchLinks = document.querySelectorAll(".notch-link");
  const notchPreviewImg = document.getElementById("notchPreviewImg");
  const notchPreviewCaption = document.getElementById("notchPreviewCaption");
  const milestonesStage = document.getElementById("milestones");
  const milestoneStats = Array.from(document.querySelectorAll(".milestone-stat"));
  const parallaxCards = Array.from(document.querySelectorAll(".parallax-award-card"));
  const servicesSection = document.getElementById("services");
  const finaleSection = document.getElementById("finale");
  const contactForm = document.getElementById("contactForm");
  const contactStatus = document.getElementById("contactStatus");
  const faqQuestions = Array.from(document.querySelectorAll(".faq-question"));

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => t * t * (3 - 2 * t);

  // Clone cards once for seamless continuous marquee without layout swaps
  let allStudioCards = [...studioCards];
  let manualHover = false;
  let activeProjectIndex = 1;

  if (studioMarqueeTrack && studioCards.length) {
    studioCards.forEach((card) => {
      const clone = card.cloneNode(true);
      clone.classList.add("studio-card--clone");
      clone.setAttribute("aria-hidden", "true");
      studioMarqueeTrack.appendChild(clone);
    });
    allStudioCards = Array.from(studioMarqueeTrack.querySelectorAll(".studio-card"));
  }

  // Per-card damped scale for silky 0.95 <-> 1.06 transitions
  const cardScales = allStudioCards.map(() => 1);

  function setActiveProject(index, ctaText) {
    activeProjectIndex = Number(index);
    allStudioCards.forEach((c) => {
      c.classList.toggle("is-active", Number(c.dataset.index) === activeProjectIndex);
    });
    if (studioCtaLabel && ctaText) {
      studioCtaLabel.textContent = ctaText;
    }
  }

  allStudioCards.forEach((card) => {
    card.addEventListener("mouseenter", () => {
      manualHover = true;
      setActiveProject(card.dataset.index, card.dataset.cta);
    });
    card.addEventListener("mouseleave", () => {
      manualHover = false;
    });
    card.addEventListener("click", () => {
      setActiveProject(card.dataset.index, card.dataset.cta);
    });
  });

  // Damped scroll progress + continuous marquee state
  let targetHeroP = 0;
  let currentHeroP = 0;
  let targetStudioP = 0;
  let currentStudioP = 0;
  let targetMilestonesP = 0;
  let currentMilestonesP = 0;
  let targetFinaleT = 0;
  let currentFinaleT = 0;
  let marqueeOffset = 0;
  let isMarqueeActive = false;
  let rafId = null;
  let lastTime = performance.now();

  function sampleScrollTargets() {
    const vh = window.innerHeight || 1;
    if (heroStage) {
      const rect = heroStage.getBoundingClientRect();
      const scrollable = Math.max(1, heroStage.offsetHeight - vh);
      targetHeroP = clamp(-rect.top, 0, scrollable) / scrollable;
    }
    if (studioStage) {
      const sRect = studioStage.getBoundingClientRect();
      const sScrollable = Math.max(1, studioStage.offsetHeight - vh);
      targetStudioP = clamp(-sRect.top, 0, sScrollable) / sScrollable;
    }
    if (milestonesStage) {
      const mRect = milestonesStage.getBoundingClientRect();
      const mScrollable = Math.max(1, milestonesStage.offsetHeight - vh);
      targetMilestonesP = clamp(-mRect.top, 0, mScrollable) / mScrollable;
    }
    if (finaleSection) {
      const fTop = finaleSection.getBoundingClientRect().top;
      targetFinaleT = smoothstep(clamp((vh - fTop) / (vh * 0.85), 0, 1));
    }
  }

  /**
   * Renders Layer 1 (Hero), Layer 2 (Studio), Layer 4 (Milestones & Parallax), and Layer 8 (Nav -> Finale).
   */
  function applyChoreography(progress, sp, mp, finaleT, dt) {
    const vh = window.innerHeight || 1;
    const vw = window.innerWidth || 1;

    // Layer 1 + Layer 8 Continuous Brand & Logo Transform (Hero -> Navbar -> Crimson Finale)
    if (heroStage) {
      root.style.setProperty("--scroll-p", progress.toFixed(4));

      const pushT = smoothstep(clamp(progress / 0.56, 0, 1));
      const fillT = smoothstep(clamp((progress - 0.52) / 0.34, 0, 1));

      const imgY = lerp(vh, 0, pushT);
      const imgScale = lerp(0.84, 1, fillT);
      const imgRadius = lerp(18, 0, fillT);
      root.style.setProperty("--hero-img-y", `${imgY.toFixed(1)}px`);
      root.style.setProperty("--hero-img-scale", imgScale.toFixed(4));
      root.style.setProperty("--hero-img-radius", `${imgRadius.toFixed(1)}px`);

      // Title: Hero (50vh+16, 1.0x) -> Navbar (20px, 0.5x) -> Finale Footer (250px @ 1280px = 1.5625x)
      const finaleRatio = clamp(vw / 1280, 0.44, 1.0);
      const finaleScale = 1.5625 * finaleRatio;
      const brandStartTop = vh * 0.5 + 16;
      const brandNavTop = 20;
      const brandFinaleTop = vh - 300 * finaleRatio - clamp(vh * 0.04, 24, 42);
      const brandTop =
        finaleT > 0.001
          ? lerp(brandNavTop, brandFinaleTop, finaleT)
          : lerp(brandStartTop, brandNavTop, pushT);
      const brandScale =
        finaleT > 0.001
          ? lerp(0.5, finaleScale, finaleT)
          : lerp(1, 0.5, pushT);
      root.style.setProperty("--brand-top", `${brandTop.toFixed(1)}px`);
      root.style.setProperty("--brand-scale", brandScale.toFixed(4));

      // Logo: Hero center -> Top-right badge (48px) -> Finale 85px #FFF2F2 badge aligned on the dot of 'i'
      const logoStartSize = clamp(vw * 0.16, 126, 172);
      const logoNavSize = 48;
      const logoFinaleSize = 85 * finaleRatio;
      const logoSize =
        finaleT > 0.001
          ? lerp(logoNavSize, logoFinaleSize, finaleT)
          : lerp(logoStartSize, logoNavSize, pushT);

      const logoStartLeft = vw * 0.5;
      const logoNavLeft = vw - clamp(vw * 0.035, 24, 52) - logoNavSize * 0.5;
      // Figma: Satkriya center=639.5, Ellipse 1 center=764.5 => +125px offset at 1280px
      const logoFinaleLeft = vw * 0.5 + 125 * finaleRatio;
      const logoLeft =
        finaleT > 0.001
          ? lerp(logoNavLeft, logoFinaleLeft, finaleT)
          : lerp(logoStartLeft, logoNavLeft, pushT);

      const logoStartTop = vh * 0.5 - 105;
      const logoNavTop = 20 + clamp(vw * 0.03, 28, 48);
      // Figma: Satkriya top=727, Ellipse 1 center=752.5 => +25.5px from Satkriya top at 1280px
      const logoFinaleTop = brandFinaleTop + 25.5 * finaleRatio;
      const logoTop =
        finaleT > 0.001
          ? lerp(logoNavTop, logoFinaleTop, finaleT)
          : lerp(logoStartTop, logoNavTop, pushT);

      root.style.setProperty("--logo-size", `${logoSize.toFixed(1)}px`);
      root.style.setProperty("--logo-left", `${logoLeft.toFixed(1)}px`);
      root.style.setProperty("--logo-top", `${logoTop.toFixed(1)}px`);
      root.style.setProperty(
        "--badge-shadow",
        pushT > 0.65 ? "0 8px 24px rgba(0, 0, 0, 0.22)" : "none"
      );

      if (finaleT > 0.35) {
        body.dataset.stage = "finale";
      } else if (studioStage && studioStage.getBoundingClientRect().top <= vh * 0.48) {
        body.dataset.stage = "light";
      } else if (progress < 0.36) {
        body.dataset.stage = "hero";
      } else if (progress < 0.84) {
        body.dataset.stage = "framed";
      } else {
        body.dataset.stage = "fullbleed";
      }
    }

    // Layer 2: Stack-to-Spread -> Seamless Left-to-Right Marquee (Zero Size/Position Jump)
    if (studioStage && allStudioCards.length) {
      const descendT = smoothstep(clamp((sp - 0.18) / 0.22, 0, 1));
      const spreadT = smoothstep(clamp((sp - 0.36) / 0.26, 0, 1));

      // Unified card size used across spread & marquee so there is never a size jump
      const cardW = clamp(vw * 0.27, 235, 390);
      const gap = clamp(vw * 0.028, 20, 41);
      const count = studioCards.length; // 4 base cards
      const stepX = cardW + gap;
      const loopWidth = count * stepX;

      // Vertical center moves from middle (0) down below CTA (+38vh)
      const baseOffsetY = lerp(0, vh * 0.38, descendT);
      const stackRotations = [-2.5, 2.0, -1.2, 0];
      const stackOffsetsY = [-10, -4, 3, 8];

      isMarqueeActive = sp >= 0.68;
      if (studioCardsWrap) {
        studioCardsWrap.classList.toggle("is-marquee", isMarqueeActive);
      }

      if (isMarqueeActive && !manualHover && !prefersReducedMotion) {
        marqueeOffset = (marqueeOffset + 56 * dt) % loopWidth;
      } else if (!isMarqueeActive) {
        // Smoothly reset offset back to 0 when scrolling up above marquee threshold
        marqueeOffset = lerp(marqueeOffset, 0, 1 - Math.exp(-12 * dt));
        if (marqueeOffset < 0.5) marqueeOffset = 0;
      }

      const spotlightX = vw * 0.34;
      let closestCard = null;
      let closestDist = Infinity;

      allStudioCards.forEach((card, i) => {
        const isClone = i >= count;
        const idx = i % count;

        const start = idx * 0.055;
        const popT = smoothstep(clamp((sp - start) / 0.11, 0, 1));
        const baseVisibility = idx === 0 ? Math.max(0.95, popT) : popT;
        const visibility = isClone ? (isMarqueeActive ? 1 : 0) : baseVisibility;

        const spreadSlot = idx - (count - 1) / 2;
        const baseSpreadX = spreadSlot * stepX;

        let x = lerp(0, baseSpreadX, spreadT);
        if (isClone) {
          x -= loopWidth;
        }

        if (isMarqueeActive || marqueeOffset > 0.5) {
          const halfSpan = loopWidth;
          x = ((((x + marqueeOffset) + halfSpan) % (loopWidth * 2)) + loopWidth * 2) % (loopWidth * 2) - halfSpan;
        }

        const y = baseOffsetY + lerp(stackOffsetsY[idx] || 0, 0, spreadT);
        const rot = lerp(stackRotations[idx] || 0, 0, spreadT);

        // Scale smoothly: stack pop -> 1.0, then in marquee active=1.06, inactive=0.95
        const targetScale = isMarqueeActive
          ? Number(card.dataset.index) === activeProjectIndex
            ? 1.06
            : 0.95
          : lerp(0.56, 1, idx === 0 ? Math.max(0.82, popT) : popT);

        const scaleDamp = prefersReducedMotion ? 1 : 1 - Math.exp(-12 * dt);
        cardScales[i] = lerp(cardScales[i], targetScale, scaleDamp);

        card.style.inlineSize = `${cardW.toFixed(1)}px`;
        card.style.opacity = visibility.toFixed(3);
        card.style.zIndex = isMarqueeActive && Number(card.dataset.index) === activeProjectIndex ? "10" : String(idx + 1);
        card.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px)) scale(${cardScales[i].toFixed(3)}) rotate(${rot.toFixed(2)}deg)`;

        if (isMarqueeActive && !manualHover) {
          const screenCenterX = vw * 0.5 + x;
          const dist = Math.abs(screenCenterX - spotlightX);
          if (dist < closestDist) {
            closestDist = dist;
            closestCard = card;
          }
        }
      });

      if (isMarqueeActive && !manualHover && closestCard) {
        if (Number(closestCard.dataset.index) !== activeProjectIndex) {
          setActiveProject(closestCard.dataset.index, closestCard.dataset.cta);
        }
      }

      if (studioCopy) {
        const copyT = smoothstep(clamp((sp - 0.44) / 0.20, 0, 1));
        root.style.setProperty("--studio-copy-opacity", copyT.toFixed(3));
        root.style.setProperty("--studio-copy-y", `${lerp(28, 0, copyT).toFixed(1)}px`);
        root.style.setProperty("--studio-copy-pointer", copyT > 0.5 ? "auto" : "none");
      }
    }

    // Layer 4: Expanding 50% Opacity Backdrop + 3-Stage Milestones & Parallax Photos
    if (milestonesStage) {
      const expandT = smoothstep(clamp(mp / 0.16, 0, 1));
      root.style.setProperty("--ms-bg-scale", lerp(0.58, 1, expandT).toFixed(4));
      root.style.setProperty("--ms-bg-radius", `${lerp(16, 0, expandT).toFixed(1)}px`);
      root.style.setProperty("--ms-bg-opacity", lerp(1, 0.5, expandT).toFixed(3));

      // 3 stages across mp [0.12..0.98] (~2 scrolls per stage)
      const stageRanges = [
        { enter: 0.12, peakStart: 0.20, peakEnd: 0.36, exit: 0.44 }, // Top-Left: 55+ Awards
        { enter: 0.40, peakStart: 0.48, peakEnd: 0.64, exit: 0.72 }, // Middle: 120+ Projects
        { enter: 0.68, peakStart: 0.76, peakEnd: 0.94, exit: 1.05 }  // Bottom-Right: 14+ Years
      ];

      milestoneStats.forEach((stat, idx) => {
        const r = stageRanges[idx];
        if (!r) return;
        let alpha = 0;
        let blur = 8;
        let yShift = 22;

        if (mp >= r.enter && mp < r.peakStart) {
          const t = smoothstep((mp - r.enter) / (r.peakStart - r.enter));
          alpha = t;
          blur = lerp(8, 0, t);
          yShift = lerp(22, 0, t);
        } else if (mp >= r.peakStart && mp <= r.peakEnd) {
          alpha = 1;
          blur = 0;
          yShift = 0;
        } else if (mp > r.peakEnd && mp <= r.exit) {
          const t = smoothstep((mp - r.peakEnd) / (r.exit - r.peakEnd));
          alpha = 1 - t;
          blur = lerp(0, 8, t);
          yShift = lerp(0, -18, t);
        }

        const baseTransform = stat.classList.contains("milestone-stat--middle")
          ? "translate(-50%, -50%) "
          : "";
        stat.style.opacity = alpha.toFixed(3);
        stat.style.filter = `blur(${blur.toFixed(1)}px)`;
        stat.style.transform = `${baseTransform}translateY(${yShift.toFixed(1)}px)`;

        // Smooth count-up animation for 55+, 120+, 14+
        const numEl = stat.querySelector(".milestone-num");
        if (numEl && numEl.dataset.target) {
          const targetVal = Number(numEl.dataset.target);
          const suffix = numEl.dataset.suffix || "";
          const countT =
            mp >= r.peakStart
              ? 1
              : mp > r.enter
                ? smoothstep((mp - r.enter) / (r.peakStart - r.enter))
                : 0;
          numEl.textContent = `${Math.round(targetVal * countT)}${suffix}`;
        }
      });

      // Parallax floating award photos with natural depth-of-field blur
      parallaxCards.forEach((card) => {
        const xPct = Number(card.dataset.x || 0);
        const startY = Number(card.dataset.y || 50);
        const speed = Number(card.dataset.speed || 1);
        const baseW = Number(card.dataset.w || 240);

        const cardW = clamp(vw * (baseW / 1280), 145, baseW);
        const xPx = (xPct / 100) * vw;
        // Travel upward across the 460dvh stage according to parallax speed
        const yVh = startY - mp * 235 * speed;
        const yPx = (yVh / 100) * vh;

        // Natural focal-plane blur: sharp near center (yVh ~ 0), softly blurred near edges
        const distNorm = Math.abs(yVh) / 62;
        const cardBlur = clamp((distNorm - 0.35) * 6.5, 0, 6);
        const cardOpacity = clamp(1 - Math.max(0, distNorm - 0.72) * 2.2, 0, 1) * expandT;

        card.style.inlineSize = `${cardW.toFixed(1)}px`;
        card.style.opacity = cardOpacity.toFixed(3);
        card.style.filter = `blur(${cardBlur.toFixed(1)}px)`;
        card.style.transform = `translate(calc(-50% + ${xPx.toFixed(1)}px), calc(-50% + ${yPx.toFixed(1)}px))`;
      });
    }

    // Layer 5: Services Low-GPU Water/Melt Clip-Path Reveal
    if (servicesSection) {
      const sTop = servicesSection.getBoundingClientRect().top;
      const revealT = smoothstep(clamp((vh * 0.9 - sTop) / (vh * 0.65), 0, 1));
      const insetY = lerp(18, 0, revealT);
      const insetX = lerp(12, 0, revealT);
      const radius = lerp(28, 0, revealT);
      root.style.setProperty(
        "--services-clip",
        `inset(${insetY.toFixed(1)}% ${insetX.toFixed(1)}% ${insetY.toFixed(1)}% ${insetX.toFixed(1)}% round ${radius.toFixed(1)}px)`
      );
      root.style.setProperty("--services-img-scale", lerp(1.08, 1, revealT).toFixed(4));
    }
  }

  function animateLoop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const damping = prefersReducedMotion ? 1 : 1 - Math.exp(-10.5 * dt);
    currentHeroP = lerp(currentHeroP, targetHeroP, damping);
    currentStudioP = lerp(currentStudioP, targetStudioP, damping);
    currentMilestonesP = lerp(currentMilestonesP, targetMilestonesP, damping);
    currentFinaleT = lerp(currentFinaleT, targetFinaleT, damping);

    applyChoreography(currentHeroP, currentStudioP, currentMilestonesP, currentFinaleT, dt);

    const scrollSettled =
      Math.abs(targetHeroP - currentHeroP) < 0.0004 &&
      Math.abs(targetStudioP - currentStudioP) < 0.0004 &&
      Math.abs(targetMilestonesP - currentMilestonesP) < 0.0004 &&
      Math.abs(targetFinaleT - currentFinaleT) < 0.0004;

    if (scrollSettled && !isMarqueeActive && marqueeOffset === 0) {
      currentHeroP = targetHeroP;
      currentStudioP = targetStudioP;
      currentMilestonesP = targetMilestonesP;
      currentFinaleT = targetFinaleT;
      applyChoreography(currentHeroP, currentStudioP, currentMilestonesP, currentFinaleT, dt);
      rafId = null;
    } else {
      rafId = window.requestAnimationFrame(animateLoop);
    }
  }

  function onScrollOrResize() {
    sampleScrollTargets();
    if (prefersReducedMotion) {
      currentHeroP = targetHeroP;
      currentStudioP = targetStudioP;
      currentMilestonesP = targetMilestonesP;
      currentFinaleT = targetFinaleT;
      applyChoreography(currentHeroP, currentStudioP, currentMilestonesP, currentFinaleT, 0.016);
      return;
    }
    if (!rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(animateLoop);
    }
  }

  window.addEventListener("scroll", onScrollOrResize, { passive: true });
  window.addEventListener("resize", onScrollOrResize, { passive: true });

  sampleScrollTargets();
  currentHeroP = targetHeroP;
  currentStudioP = targetStudioP;
  currentMilestonesP = targetMilestonesP;
  currentFinaleT = targetFinaleT;
  applyChoreography(currentHeroP, currentStudioP, currentMilestonesP, currentFinaleT, 0.016);

  /**
   * Apple-style Dynamic Island / Notch Navigation Toggle
   */
  function setNotchOpen(isOpen) {
    if (!notchTrigger || !notchMenu) return;
    notchTrigger.setAttribute("aria-expanded", String(isOpen));
    notchMenu.hidden = !isOpen;
  }

  if (notchTrigger && notchMenu) {
    notchTrigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const currentlyOpen = notchTrigger.getAttribute("aria-expanded") === "true";
      setNotchOpen(!currentlyOpen);
    });

    document.addEventListener("click", (event) => {
      if (
        notchTrigger.getAttribute("aria-expanded") === "true" &&
        !notchMenu.contains(event.target) &&
        !notchTrigger.contains(event.target)
      ) {
        setNotchOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && notchTrigger.getAttribute("aria-expanded") === "true") {
        setNotchOpen(false);
        notchTrigger.focus();
      }
    });

    notchLinks.forEach((link) => {
      link.addEventListener("mouseenter", () => {
        if (notchPreviewImg && link.dataset.preview) {
          notchPreviewImg.src = link.dataset.preview;
        }
        if (notchPreviewCaption && link.dataset.caption) {
          notchPreviewCaption.textContent = link.dataset.caption;
        }
      });

      link.addEventListener("click", () => {
        notchLinks.forEach((item) => item.removeAttribute("aria-current"));
        link.setAttribute("aria-current", "page");
        setNotchOpen(false);
      });
    });
  }

  /**
   * FAQ Accordion Interactivity
   */
  faqQuestions.forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const answer = item ? item.querySelector(".faq-answer") : null;
      if (!item || !answer) return;
      const isOpen = btn.getAttribute("aria-expanded") === "true";
      btn.setAttribute("aria-expanded", String(!isOpen));
      item.classList.toggle("is-open", !isOpen);
      answer.hidden = isOpen;
    });
  });

  /**
   * Contact Form Validation & Feedback
   */
  if (contactForm && contactStatus) {
    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!contactForm.checkValidity()) {
        contactStatus.textContent = "Please complete all required fields with a valid email.";
        contactForm.reportValidity();
        return;
      }
      contactStatus.textContent = "Thank you — your message has been received by Satkriya Studio.";
      contactForm.reset();
    });
  }
})();
