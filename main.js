
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

// Digits become Persian only in running text. Tags and character references
// keep their ASCII digits (an href or &#39; must not change), and so do Latin
// codes such as DSN1688, MP4 or 4K, which read as written, not as "MP۴".
function toPersianDigits(text) {
  return String(text).replace(/<[^>]*>|&#?\w+;|[A-Za-z]+\d\w*|\d+[A-Za-z]\w*|[0-9]/g, function (match) {
    return /^[0-9]$/.test(match) ? PERSIAN_DIGITS[Number(match)] : match;
  });
}

function isPersianActive() {
  return typeof document !== "undefined" && document.body.classList.contains("lang-fa");
}

// For text built in JavaScript (form messages, notes cards…): picks the
// Persian wording while the پ switch is on.
function tr(english, persian) {
  return isPersianActive() ? persian : english;
}

function getPersianTranslations() {
  return (typeof window !== "undefined" && window.PERSIAN_TRANSLATIONS) || {};
}

function applyLanguage(isPersian) {
  const translations = getPersianTranslations();
  const root = document.documentElement;
  root.lang = isPersian ? "fa" : "en";
  root.dir = isPersian ? "rtl" : "ltr";
  document.body.classList.toggle("lang-fa", isPersian);

  document.querySelectorAll("[data-i18n]").forEach(function (element) {
    if (element.dataset.i18nEn === undefined) {
      element.dataset.i18nEn = element.innerHTML;
    }

    const persian = translations[element.dataset.i18n];

    if (isPersian && persian) {
      element.innerHTML = toPersianDigits(persian);
    } else {
      element.innerHTML = element.dataset.i18nEn;
    }
  });

  // Attribute translations: data-i18n-attr="alt:key;data-description:key2".
  // Artwork titles (alt) and pop-up texts (data-description) are read when a
  // popup opens, so swapping them here is enough for the popups to follow.
  document.querySelectorAll("[data-i18n-attr]").forEach(function (element) {
    element.dataset.i18nAttr.split(";").forEach(function (pair) {
      const separator = pair.indexOf(":");
      const name = pair.slice(0, separator);
      const key = pair.slice(separator + 1);
      const store = "i18nEn" + name.replace(/(^|-)([a-z])/g, function (_, dash, letter) {
        return letter.toUpperCase();
      });

      if (element.dataset[store] === undefined) {
        element.dataset[store] = element.getAttribute(name) || "";
      }

      const persian = translations[key];
      element.setAttribute(
        name,
        isPersian && persian ? toPersianDigits(persian) : element.dataset[store]
      );
    });
  });

  // Browser-tab title: looked up by the page's own English <title> as
  // "title.<English title>", so no page needs a data-i18n on its <title>.
  if (root.dataset.titleEn === undefined) {
    root.dataset.titleEn = document.title;
  }
  const persianTitle = translations["title." + root.dataset.titleEn];
  document.title = isPersian && persianTitle ? persianTitle : root.dataset.titleEn;
}

// Same gilded-glass round button as the theme toggle: "EN" and "پ"
// cross-fade exactly like the sun/moon icons.
function initializeLanguageToggle(themeButton) {
  const languageButton = document.createElement("button");
  languageButton.type = "button";
  languageButton.className = "theme-toggle-btn lang-toggle-btn";
  languageButton.innerHTML = `
    <span class="theme-toggle-icon lang-label lang-label-en" aria-hidden="true">EN</span>
    <span class="theme-toggle-icon lang-label lang-label-fa" aria-hidden="true">پ</span>
  `;

  // Shares the theme button's own nav item, so the pair stays side by
  // side in every layout, including the stacked mobile/tablet menu.
  themeButton.parentNode.insertBefore(languageButton, themeButton);

  const setLanguage = function (isPersian) {
    applyLanguage(isPersian);
    document.dispatchEvent(new CustomEvent("languagechange"));
    languageButton.setAttribute("aria-pressed", String(isPersian));
    const label = isPersian ? "Switch to English" : "تغییر به فارسی";
    languageButton.setAttribute("aria-label", label);
    languageButton.title = label;

    try {
      window.localStorage.setItem("january8th-lang", isPersian ? "fa" : "en");
    } catch (error) {
      // Ignore storage access failures (private browsing, disabled cookies, etc.).
    }
  };

  let prefersPersian = false;

  try {
    prefersPersian = window.localStorage.getItem("january8th-lang") === "fa";
  } catch (error) {
    prefersPersian = false;
  }

  setLanguage(prefersPersian);

  languageButton.addEventListener("click", function () {
    setLanguage(!document.body.classList.contains("lang-fa"));
  });
}

function initializeThemeToggle() {
  if (typeof document === "undefined") {
    return;
  }

  const navbarContainer = document.querySelector(".navbar .container-fluid");

  if (!navbarContainer || navbarContainer.querySelector(".theme-toggle-btn")) {
    return;
  }

  const themeButton = document.createElement("button");
  themeButton.type = "button";
  themeButton.className = "theme-toggle-btn";
  themeButton.setAttribute("aria-label", "Toggle light and dark mode");
  themeButton.setAttribute("title", "Toggle light and dark mode");
  themeButton.innerHTML = `
    <img class="theme-toggle-icon theme-icon-sun" src="/Assets/Icons/sun.svg" alt="Sun" aria-hidden="true" />
    <img class="theme-toggle-icon theme-icon-moon" src="/Assets/Icons/moon.svg" alt="Moon" aria-hidden="true" />
  `;

  // Insert as a list item in the navbar menu for desktop
  const navbarNav = navbarContainer.querySelector(".navbar-nav");
  
  if (navbarNav) {
    const themeToggleItem = document.createElement("li");
    themeToggleItem.className = "nav-item theme-toggle-item";
    themeToggleItem.appendChild(themeButton);
    navbarNav.appendChild(themeToggleItem);
  } else {
    // Fallback for mobile: insert before navbar-toggler
    const navToggler = navbarContainer.querySelector(".navbar-toggler");
    if (navToggler) {
      navbarContainer.insertBefore(themeButton, navToggler);
    } else {
      navbarContainer.appendChild(themeButton);
    }
  }

  const labelThemeButton = function () {
    const isLight = document.body.classList.contains("light");
    const label = isLight
      ? tr("Switch to dark mode", "رفتن به حالت تیره")
      : tr("Switch to light mode", "رفتن به حالت روشن");
    themeButton.setAttribute("aria-label", label);
    themeButton.title = label;
  };

  document.addEventListener("languagechange", labelThemeButton);

  const setTheme = function (isLight) {
    document.body.classList.toggle("light", isLight);
    themeButton.setAttribute("aria-pressed", String(isLight));
    labelThemeButton();

    try {
      window.localStorage.setItem(
        "january8th-theme",
        isLight ? "light" : "dark"
      );
    } catch (error) {
      // Ignore storage access failures (private browsing, disabled cookies, etc.).
    }
  };

  // Default to dark mode for first-time visitors (no saved preference) —
  // the site no longer follows the OS light/dark preference on first load,
  // it only follows it once a visitor has explicitly chosen light mode
  // and we remember that choice.
  let prefersLight = false;

  try {
    const savedTheme = window.localStorage.getItem("january8th-theme");

    if (savedTheme === "light" || savedTheme === "dark") {
      prefersLight = savedTheme === "light";
    }
  } catch (error) {
    prefersLight = false;
  }

  setTheme(prefersLight);

  themeButton.addEventListener("click", function () {
    const nextTheme = !document.body.classList.contains("light");
    setTheme(nextTheme);
  });

  initializeLanguageToggle(themeButton);
}

function initializeContactHints() {
  if (typeof document === "undefined") {
    return;
  }

  const fields = document.querySelectorAll(".contact-field");

  fields.forEach(function (field) {
    const input = field.querySelector("input, textarea");
    const hint = field.querySelector(".contact-hint");

    if (!input || !hint) {
      return;
    }

    const showHint = function () {
      field.classList.add("is-focused");
      hint.setAttribute("aria-hidden", "false");
    };

    const hideHint = function () {
      field.classList.remove("is-focused");
      hint.setAttribute("aria-hidden", "true");
    };

    input.addEventListener("focus", showHint);
    input.addEventListener("click", showHint);
    input.addEventListener("blur", hideHint);

    hideHint();
  });
}

function initializeContactForm() {
  if (typeof document === "undefined") {
    return;
  }

  const form = document.querySelector("#contact-form");

  if (!form) {
    return;
  }

  const status = form.querySelector("#contact-form-status");
  const submitButton = form.querySelector('button[type="submit"]');

  const setStatus = function (message, tone) {
    if (!status) {
      return;
    }
    status.textContent = message;
    status.classList.remove("is-success", "is-error");
    if (tone) {
      status.classList.add(tone);
    }
  };

  form.addEventListener("submit", function (event) {
    // FormSubmit.co is a hosted relay: it accepts this POST and forwards it
    // as an email to the address in the form's action attribute, with no
    // backend of our own required. Submitting via fetch (instead of a plain
    // form POST) keeps the visitor on this page — a normal submit would
    // navigate them away to FormSubmit's own confirmation page — and lets
    // us show a message in place, matching the rest of the site's feel.
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
    }
    setStatus(tr("Sending your message...", "در حال فرستادن پیام شما..."), null);

    const formData = new FormData(form);

    fetch(form.action, {
      method: "POST",
      body: formData,
      headers: { Accept: "application/json" },
    })
      .then(function (response) {
        if (!response.ok) {
          throw new Error("Request failed with status " + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        // FormSubmit replies with HTTP 200 even when it did NOT deliver the
        // email — e.g. while its one-time per-domain activation is still
        // pending, or if it silently rejects the request for some other
        // reason. The real signal is the JSON body's own success field, not
        // the HTTP status, so that case has to be treated as a failure here
        // rather than shown to the visitor as "message sent."
        if (data && String(data.success).toLowerCase() === "false") {
          throw new Error(data.message || "FormSubmit rejected the request");
        }
        form.reset();
        setStatus(
          tr(
            "Message sent — thank you. I'll get back to you soon.",
            "پیام فرستاده شد؛ سپاسگزارم. به‌زودی پاسخ خواهم داد."
          ),
          "is-success"
        );
      })
      .catch(function () {
        setStatus(
          tr(
            "Something went wrong sending that. Please try again, or email amini.kave95@gmail.com directly.",
            "فرستادن پیام با مشکلی روبه‌رو شد. لطفاً دوباره بکوشید، یا مستقیم به amini.kave95@gmail.com ایمیل بزنید."
          ),
          "is-error"
        );
      })
      .finally(function () {
        if (submitButton) {
          submitButton.disabled = false;
        }
      });
  });
}

function initializePageTransitions() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    return;
  }

  // Must match the --chamber-duration value in style.css exactly — this is
  // how long the doors take to swing shut before we actually change pages.
  const CHAMBER_DURATION_MS = 650;

  document.addEventListener("click", function (event) {
    if (event.defaultPrevented || event.button !== 0) {
      return;
    }

    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    const link = event.target.closest("a[href]");

    if (!link) {
      return;
    }

    const href = link.getAttribute("href");

    if (
      !href ||
      href.startsWith("#") ||
      href.startsWith("mailto:") ||
      href.startsWith("tel:")
    ) {
      return;
    }

    if (link.target && link.target !== "_self") {
      return;
    }

    if (link.hasAttribute("download")) {
      return;
    }

    let destination;

    try {
      destination = new URL(href, window.location.href);
    } catch (error) {
      return;
    }

    // Different site entirely — let the browser navigate away plainly,
    // there is no next chamber of this cathedral to reveal.
    if (destination.origin !== window.location.origin) {
      return;
    }

    // A link to an anchor on the page already open is an in-page scroll,
    // not a move between chambers — leave it alone.
    if (
      destination.pathname === window.location.pathname &&
      destination.hash
    ) {
      return;
    }

    event.preventDefault();
    document.body.classList.add("chamber-exit");

    window.setTimeout(function () {
      window.location.href = destination.href;
    }, CHAMBER_DURATION_MS);
  });

  // A back/forward navigation can restore this exact document from bfcache
  // with .chamber-exit still applied from the moment it was left — drop it
  // so the doors are open, not stuck sealed, on the restored page.
  window.addEventListener("pageshow", function () {
    document.body.classList.remove("chamber-exit");
    settleChamber();
  });

  // Safety net: the opening reveal is a CSS animation left to play on its
  // own, and mobile browsers can pause or drop it mid-frame — the tab gets
  // backgrounded, the OS takes a screenshot, Low Power Mode throttles it —
  // with nothing to resume it, leaving the doors/guardians frozen part-open
  // over the real page forever instead of finishing their swing. Once
  // enough time has passed for the reveal to have genuinely finished,
  // .chamber-settled forces the true "fully open" end state directly (see
  // style.css), overriding whatever frame the animation actually stalled
  // on. It has no effect on a later chamber-exit close, since an *active*
  // animation's transform always outranks this static fallback.
  function settleChamber() {
    window.setTimeout(function () {
      if (!document.body.classList.contains("chamber-exit")) {
        document.body.classList.add("chamber-settled");
      }
    }, CHAMBER_DURATION_MS + 100);
  }

  settleChamber();
}

function initializeChamberGuardians() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Same call as the doors themselves: no sentries without the doors that
  // carry them, and a static, unanimated lion left sitting over the page
  // would just be clutter under reduced motion.
  if (reduceMotion) {
    return;
  }

  [
    ["chamber-guardian-left", "chamber-guardian-art"],
    ["chamber-guardian-right", "chamber-guardian-art"],
  ].forEach(function (classes) {
    const guardian = document.createElement("div");
    guardian.className = "chamber-guardian " + classes[0];
    guardian.setAttribute("aria-hidden", "true");

    const art = document.createElement("div");
    art.className = classes[1];
    guardian.appendChild(art);

    document.body.appendChild(guardian);
  });
}

function initializeMagneticFooterLinks() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    return;
  }

  const links = document.querySelectorAll(
    ".footer-navigation a, .footer-contact a, .footer-title a"
  );

  if (!links.length) {
    return;
  }

  // How far a link is allowed to be pulled toward the cursor, in pixels,
  // and how far outside its own box the pull field still reaches.
  const maxPull = 10;
  const catchRadius = 28;

  links.forEach(function (link) {
    let frame = null;

    const settle = function (x, y, ease) {
      link.style.transition = ease
        ? "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)"
        : "transform 0.05s linear";
      link.style.transform = "translate(" + x + "px, " + y + "px)";
    };

    const onMove = function (event) {
      if (event.pointerType === "touch") {
        return;
      }

      const rect = link.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = event.clientX - centerX;
      const dy = event.clientY - centerY;
      const reach = Math.max(rect.width, rect.height) / 2 + catchRadius;
      const distance = Math.hypot(dx, dy);

      if (distance > reach) {
        return;
      }

      // Pull strength fades to 0 at the edge of the catch radius and peaks
      // at the link's own center, so the tug feels magnetic, not linear.
      const pull = 1 - distance / reach;
      const targetX = (dx / reach) * maxPull * pull;
      const targetY = (dy / reach) * maxPull * pull;

      if (frame) {
        cancelAnimationFrame(frame);
      }

      frame = requestAnimationFrame(function () {
        settle(targetX, targetY, false);
      });
    };

    const onLeave = function () {
      if (frame) {
        cancelAnimationFrame(frame);
      }
      settle(0, 0, true);
    };

    link.addEventListener("pointermove", onMove);
    link.addEventListener("pointerleave", onLeave);
  });
}

function initializeLogoSignatureAnimation() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    return;
  }

  // The rose-medallion's sacred "breath" (grow, bloom with holy light,
  // settle) is driven by CSS on :hover/:focus-visible for pointer users.
  // Touch devices never fire :hover, so a tap here adds the same
  // .glyph-spin class the CSS keyframe listens for, and removes it once
  // the animation finishes so the very next tap can replay it.
  const marks = document.querySelectorAll(".navbar-brand, .footer-title a");

  marks.forEach(function (mark) {
    // Each mark now holds two stacked images (.logo-dark / .logo-light) so
    // the lion glyph can swap with the light/dark theme — only one is ever
    // visible at a time, but a tap should replay the breath on whichever
    // one that is, so both are wired up here rather than just the first.
    const glyphs = mark.querySelectorAll("img");

    if (!glyphs.length) {
      return;
    }

    glyphs.forEach(function (glyph) {
      glyph.addEventListener("animationend", function (event) {
        if (event.animationName === "glyph-awaken") {
          glyph.classList.remove("glyph-spin");
        }
      });
    });

    mark.addEventListener("click", function () {
      glyphs.forEach(function (glyph) {
        glyph.classList.remove("glyph-spin");
        void glyph.offsetWidth; // restart the animation even on rapid repeat taps
        glyph.classList.add("glyph-spin");
      });
    });
  });
}

function initializeWordHoverEffect() {
  if (typeof document === "undefined") {
    return;
  }

  const WRAPPED_ATTR = "data-word-hover";

  const wrapParagraph = function (p) {
    // Only fragment plain-text paragraphs. Paragraphs that already contain
    // elements (links, icons, etc.) are left alone so we never break markup.
    // Also skips anything explicitly opted out via data-no-word-hover — the
    // mission's opening paragraph uses this: wrapping every word in its
    // own inline-block .word span (see the CSS) breaks CSS ::first-letter's
    // ability to reach in from the <p> for its illuminated drop cap, since
    // ::first-letter can't see through an inline-block descendant.
    if (
      p.hasAttribute(WRAPPED_ATTR) ||
      p.children.length > 0 ||
      p.hasAttribute("data-no-word-hover")
    ) {
      return;
    }

    const text = p.textContent;

    if (!text || !text.trim()) {
      return;
    }

    const fragment = document.createDocumentFragment();

    // In a Persian (right-to-left) paragraph, a run of English words such as
    // "Lowe's Creative Workshop" must stay in one span: as separate
    // inline-blocks the browser lays them out right to left, so the run
    // would read "Workshop Creative Lowe's".
    const RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
    const LATIN = /[A-Za-z0-9]/;
    const rtlParagraph = RTL.test(text);
    // Persian punctuation stuck to a word ("Village،") doesn't make it Persian.
    const RTL_PUNCT = /[،؛؟٫٬۔]/g;
    const isLatin = function (token) {
      return LATIN.test(token) && !RTL.test(token.replace(RTL_PUNCT, ""));
    };
    let lastSpan = null;
    let pendingSpace = "";

    text.split(/(\s+)/).forEach(function (token) {
      if (token === "") {
        return;
      }

      if (/^\s+$/.test(token)) {
        pendingSpace = token;
        return;
      }

      if (rtlParagraph && lastSpan && isLatin(token) && isLatin(lastSpan.textContent)) {
        lastSpan.textContent += pendingSpace + token;
        pendingSpace = "";
        return;
      }

      if (pendingSpace) {
        fragment.appendChild(document.createTextNode(pendingSpace));
        pendingSpace = "";
      }

      const span = document.createElement("span");
      span.className = "word";
      span.textContent = token;
      fragment.appendChild(span);
      lastSpan = span;
    });

    if (pendingSpace) {
      fragment.appendChild(document.createTextNode(pendingSpace));
    }

    p.textContent = "";
    p.appendChild(fragment);
    p.setAttribute(WRAPPED_ATTR, "true");
  };

  const wrapParagraphsWithin = function (root) {
    if (!root || typeof root.querySelectorAll !== "function") {
      return;
    }

    if (root.tagName === "P") {
      wrapParagraph(root);
    }

    root.querySelectorAll("p").forEach(wrapParagraph);
  };

  // Wrap every paragraph already on the page.
  wrapParagraphsWithin(document.body);

  // Keep wrapping paragraphs that get added later (notes cards, the notes
  // popup panel, the mission popup, etc.) so the hover effect stays
  // consistent across the whole site, not just the initial page load.
  if (typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === 1) {
            wrapParagraphsWithin(node);
          }
        });
      });
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }
}

// Navbar brand: the Iranian flag that unfurls from the bar's lower
// border on hover. The unfurl itself is CSS (see .brand-flag in
// style.css); this only feeds it the two lengths CSS cannot work out on
// its own, as custom properties on each flag:
//   --brand-mark-w     the rendered width of the lion mark, which the
//                      flag's own width and hang length are both derived
//                      from. The mark is an SVG whose height follows an
//                      aspect ratio the stylesheet never states, and its
//                      width changes across four breakpoints.
//   --brand-flag-drop  the distance from the bottom of the mark down to
//                      the inside of the bar's lower border, so the
//                      flag hangs from the border rather than from the
//                      logo. It shifts with the bar's height — which
//                      grows when the mobile menu opens.
// Both have CSS fallbacks, so a page where this never runs still shows
// the flag in a sensible place.
function initializeBrandFlag() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const flags = Array.prototype.slice.call(
    document.querySelectorAll(".navbar-brand .brand-flag")
  );

  if (!flags.length) {
    return;
  }

  function measure() {
    flags.forEach(function (flag) {
      const mark = flag.parentElement;
      const navbar = flag.closest(".navbar");

      if (!mark || !navbar) {
        return;
      }

      // Whichever lion is showing for the current theme — the other is
      // display: none and reports a width of 0.
      const icon = Array.prototype.slice
        .call(mark.querySelectorAll(".icon"))
        .filter(function (img) {
          return img.offsetWidth > 0;
        })[0];

      const markRect = mark.getBoundingClientRect();
      const navRect = navbar.getBoundingClientRect();
      const border =
        parseFloat(window.getComputedStyle(navbar).borderBottomWidth) || 0;
      const drop = navRect.bottom - border - markRect.bottom;

      if (icon && icon.offsetWidth) {
        flag.style.setProperty("--brand-mark-w", icon.offsetWidth + "px");
      }

      // Not rounded: the mark can sit at a fractional offset, and it's the
      // unrounded drop that lands the flag's top exactly on the border's
      // whole-pixel edge, keeping the emblem crisp.
      flag.style.setProperty("--brand-flag-drop", Math.max(0, drop) + "px");
    });
  }

  let queued = false;

  function scheduleMeasure() {
    if (queued) {
      return;
    }

    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      measure();
    });
  }

  measure();
  window.addEventListener("resize", scheduleMeasure);

  // Cormorant Garamond loading can change the brand's height, and so the
  // drop, after first paint.
  if (document.fonts && typeof document.fonts.ready?.then === "function") {
    document.fonts.ready.then(scheduleMeasure);
  }

  // The bar itself grows and shrinks when the mobile menu collapses open
  // or shut, which moves the border the flag hangs from.
  if (typeof window.ResizeObserver === "function") {
    const observer = new ResizeObserver(scheduleMeasure);

    flags.forEach(function (flag) {
      const navbar = flag.closest(".navbar");

      if (navbar) {
        observer.observe(navbar);
      }
    });
  }
}

// Footer: the Lion and Sun flag along the bottom edge (#footer::before
// and ::after in style.css). Its emblem is a pre-scaled tile meant to be
// drawn 1:1, but at fractional display scaling (125%, 150%, 175%) the
// page usually ends between device pixels. Scrolled to the bottom, the
// whole page then sits a fraction of a pixel off the screen's grid and
// the browser resamples — and softens — the tile. This measures those
// remainders and hands CSS three small corrections:
//   --footer-flag-pad  extra footer padding (under 8px) so the page ends
//                      on a pixel whole in both CSS and device pixels
//   --footer-flag-nx   horizontal shift of the emblem tile
//   --footer-flag-ny   how far the flag grows upward so its top, where
//                      the tile is anchored, lands on a whole pixel
// All fall back to 0px in CSS, which is already exact at 100%/200%/300%.
function initializeFooterFlag() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const footer = document.getElementById("footer");

  if (!footer) {
    return;
  }

  function measure() {
    const dpr = window.devicePixelRatio || 1;
    const styles = window.getComputedStyle(footer);
    const flagHeight = parseFloat(styles.getPropertyValue("--footer-flag-h"));
    const emblemWidth = parseFloat(
      styles.getPropertyValue("--footer-flag-emblem-w")
    );

    if (!flagHeight || !emblemWidth) {
      return;
    }

    const rect = footer.getBoundingClientRect();
    const currentPad =
      parseFloat(footer.style.getPropertyValue("--footer-flag-pad")) || 0;
    // Page coordinates, without the padding this function added last time.
    const pageEnd = rect.bottom + window.scrollY - currentPad;
    // The browser's furthest scroll position is always a whole CSS pixel,
    // so the page has to end on a whole CSS pixel that is *also* a whole
    // device pixel (a multiple of 4px at 125%/175%, 2px at 150%) for the
    // flag to land on the screen's grid when scrolled to the bottom. At
    // unusual zoom levels with no such pixel close by, a whole CSS pixel
    // is the best available.
    let end = Math.ceil(pageEnd - 0.001);

    for (let candidate = end; candidate < end + 8; candidate += 1) {
      const devicePixels = candidate * dpr;

      if (Math.abs(devicePixels - Math.round(devicePixels)) < 0.01) {
        end = candidate;
        break;
      }
    }

    const top = (end - flagHeight) * dpr;
    // Same rule sideways: the browser places boxes on whole CSS pixels, so
    // the emblem takes the nearest one that's also a whole device pixel —
    // never more than 2px off true centre.
    const centred =
      rect.left + window.scrollX + (rect.width - emblemWidth) / 2;
    let left = Math.round(centred);

    for (let step = 0; step <= 4; step += 1) {
      const options = [Math.round(centred) - step, Math.round(centred) + step];
      const match = options.filter(function (candidate) {
        const devicePixels = candidate * dpr;
        return Math.abs(devicePixels - Math.round(devicePixels)) < 0.01;
      })[0];

      if (match !== undefined) {
        left = match;
        break;
      }
    }

    footer.style.setProperty(
      "--footer-flag-pad",
      Math.max(0, end - pageEnd) + "px"
    );
    footer.style.setProperty(
      "--footer-flag-ny",
      (top - Math.floor(top + 0.001)) / dpr + "px"
    );
    footer.style.setProperty("--footer-flag-nx", left - centred + "px");
  }

  let queued = false;

  function scheduleMeasure() {
    if (queued) {
      return;
    }

    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      measure();
    });
  }

  measure();
  // Resize also fires on browser zoom, which changes devicePixelRatio.
  window.addEventListener("resize", scheduleMeasure);
  window.addEventListener("load", scheduleMeasure);

  if (document.fonts && typeof document.fonts.ready?.then === "function") {
    document.fonts.ready.then(scheduleMeasure);
  }

  // Anything above the footer changing height (images and videos
  // loading, panels expanding) moves the footer's offset on the page.
  if (typeof window.ResizeObserver === "function") {
    new ResizeObserver(scheduleMeasure).observe(document.body);
  }
}

// About page: the beam of gold light that rises from the Ottawa point
// on the Canada map (.about-map-marker) to the bottom of the portrait frame
// (.about-portrait), as if the portrait emerges out of Ottawa. The two
// sit in different sections and move independently with the layout (two
// columns on desktop, stacked on phones), so the curve is measured in
// page coordinates and redrawn whenever the layout can change. The SVG
// is sized to the curve's own bounds so it never widens the page.
function initializeAboutConnector() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const connector = document.querySelector(".about-connector");
  const marker = document.querySelector(".about-map-marker");
  const portrait = document.querySelector(".about-portrait");

  if (!connector || !marker || !portrait) {
    return;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  const bloom = connector.querySelector(".about-beam-bloom");
  const glow = connector.querySelector(".about-beam-glow");
  const core = connector.querySelector(".about-beam-core");
  const source = connector.querySelector(".about-beam-source");
  const rays = connector.querySelector(".about-beam-rays");
  const motes = connector.querySelector(".about-beam-motes");
  const flare = connector.querySelector(".about-beam-flare");
  const gradients = connector.querySelectorAll("linearGradient");
  // Room around the curve for the widest, softest layer's blur.
  const PAD = 90;
  const SAMPLES = 64;

  // Fixed pseudo-random sequence, so the motes and rays land in the same
  // places on every visit rather than reshuffling on each load.
  function seeded(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  function cubic(p0, p1, p2, p3, t) {
    const u = 1 - t;
    return (
      u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
    );
  }

  // A closed shape that follows the curve, `from` wide at Ottawa and `to`
  // wide at the frame: the taper is what turns a line into a beam of
  // light spreading out as it rises.
  function taper(points, from, to, easing) {
    const leftSide = [];
    const rightSide = [];

    points.forEach(function (point, i) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const dx = next[0] - prev[0];
      const dy = next[1] - prev[1];
      const length = Math.hypot(dx, dy) || 1;
      const half =
        (from + (to - from) * Math.pow(i / (points.length - 1), easing)) / 2;
      const nx = (-dy / length) * half;
      const ny = (dx / length) * half;
      leftSide.push(
        (point[0] + nx).toFixed(1) + " " + (point[1] + ny).toFixed(1)
      );
      rightSide.unshift(
        (point[0] - nx).toFixed(1) + " " + (point[1] - ny).toFixed(1)
      );
    });

    return "M" + leftSide.join("L") + "L" + rightSide.join("L") + "Z";
  }

  function measure() {
    const markerRect = marker.getBoundingClientRect();
    const portraitRect = portrait.getBoundingClientRect();
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    // Ottawa (start) and the middle of the frame's lower edge (end).
    const sx = markerRect.left + markerRect.width / 2 + scrollX;
    const sy = markerRect.top + markerRect.height / 2 + scrollY;
    const ex = portraitRect.left + portraitRect.width / 2 + scrollX;
    const ey = portraitRect.bottom + scrollY;

    if (!markerRect.width || !portraitRect.width || sy <= ey) {
      connector.style.display = "none";
      return;
    }

    connector.style.display = "";

    const left = Math.min(sx, ex) - PAD;
    const top = ey - PAD;
    const width = Math.abs(sx - ex) + PAD * 2;
    const height = sy - ey + PAD * 2;
    const x0 = sx - left;
    const y0 = sy - top;
    const x1 = ex - left;
    const y1 = ey - top;
    // Leave Ottawa heading straight up and arrive straight up into the
    // frame, easing between the two in a single S-curve.
    const bend = (y0 - y1) * 0.5;
    const points = [];

    for (let i = 0; i <= SAMPLES; i += 1) {
      const t = i / SAMPLES;
      points.push([
        cubic(x0, x0, x1, x1, t),
        cubic(y0, y0 - bend, y1 + bend, y1, t),
      ]);
    }

    // The beam's reach at the frame scales with the frame, within limits.
    const reach = Math.max(40, Math.min(portraitRect.width * 0.42, 140));

    connector.style.left = left + "px";
    connector.style.top = top + "px";
    connector.style.width = width + "px";
    connector.style.height = height + "px";
    connector.setAttribute("viewBox", "0 0 " + width + " " + height);

    bloom.setAttribute("d", taper(points, 10, reach, 1.6));
    glow.setAttribute("d", taper(points, 5, reach * 0.3, 1.4));
    core.setAttribute("d", taper(points, 2.2, 3.2, 1));

    gradients.forEach(function (gradient) {
      gradient.setAttribute("x1", x0);
      gradient.setAttribute("y1", y0);
      gradient.setAttribute("x2", x1);
      gradient.setAttribute("y2", y1);
    });

    // Where the light is born: a glowing source and a starburst of rays,
    // longer upward, as if the light is being thrown toward the frame.
    source.setAttribute("cx", x0);
    source.setAttribute("cy", y0);
    source.setAttribute("r", 34);

    const random = seeded(19);
    rays.textContent = "";

    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2 + (random() - 0.5) * 0.25;
      const upward = Math.max(0, -Math.sin(angle));
      const length = 10 + random() * 8 + upward * 22;
      const ray = document.createElementNS(SVG_NS, "line");
      ray.setAttribute("x1", (x0 + Math.cos(angle) * 7).toFixed(1));
      ray.setAttribute("y1", (y0 + Math.sin(angle) * 7).toFixed(1));
      ray.setAttribute("x2", (x0 + Math.cos(angle) * (7 + length)).toFixed(1));
      ray.setAttribute("y2", (y0 + Math.sin(angle) * (7 + length)).toFixed(1));
      ray.setAttribute("stroke-opacity", (0.35 + random() * 0.45).toFixed(2));
      rays.appendChild(ray);
    }

    // Motes of light suspended in the beam, spreading with it.
    motes.textContent = "";

    for (let i = 0; i < 46; i += 1) {
      const t = Math.pow(random(), 0.8);
      const index = Math.round(t * SAMPLES);
      const spread = (10 + (reach - 10) * Math.pow(t, 1.6)) * 0.5;
      const mote = document.createElementNS(SVG_NS, "circle");
      mote.setAttribute(
        "cx",
        (points[index][0] + (random() - 0.5) * 2 * spread * 0.8).toFixed(1)
      );
      mote.setAttribute("cy", (points[index][1] + (random() - 0.5) * 6).toFixed(1));
      mote.setAttribute("r", (0.6 + random() * 1.5).toFixed(1));
      mote.setAttribute("fill-opacity", (0.3 + random() * 0.6).toFixed(2));
      motes.appendChild(mote);
    }

    // The light pooling along the frame's lower edge.
    flare.setAttribute("cx", x1);
    flare.setAttribute("cy", y1);
    flare.setAttribute("rx", Math.min(portraitRect.width * 0.4, 150));
    flare.setAttribute("ry", 12);
  }

  let queued = false;

  function scheduleMeasure() {
    if (queued) {
      return;
    }

    queued = true;
    window.requestAnimationFrame(function () {
      queued = false;
      measure();
    });
  }

  measure();
  window.addEventListener("resize", scheduleMeasure);
  window.addEventListener("load", scheduleMeasure);

  if (document.fonts && typeof document.fonts.ready?.then === "function") {
    document.fonts.ready.then(scheduleMeasure);
  }

  // Text reflowing or images loading above either end moves them.
  if (typeof window.ResizeObserver === "function") {
    new ResizeObserver(scheduleMeasure).observe(document.body);
  }
}

// About page: the Human / Digital switch above the portrait. "Digital"
// rebuilds the photo as a field of gold pixels on a canvas. The photo is
// sampled on a coarse grid; the cool grey studio backdrop drops out, and
// every remaining cell becomes a square whose size and gold follow the
// photo's light. Brightness is judged against each cell's surroundings
// rather than the whole picture, so the face keeps its features beside
// the much brighter shirt. Pixels near the cursor (or a tap) are pushed
// aside and spring back home; the canvas only animates while something
// is still moving, and is only built the first time "Digital" is chosen.
function initializeDigitalPortrait() {
  if (typeof document === "undefined" || typeof window === "undefined") {
    return;
  }

  const toggle = document.querySelector(".portrait-toggle");
  const portrait = document.querySelector(".about-portrait");
  const photo = portrait && portrait.querySelector(".about-portrait-img");
  const canvas =
    portrait && portrait.querySelector(".about-portrait-digital canvas");

  if (!toggle || !photo || !canvas || !canvas.getContext) {
    return;
  }

  const context = canvas.getContext("2d");
  const buttons = toggle.querySelectorAll("[data-portrait-mode]");
  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Grid pitch and the cursor's reach, both in CSS pixels.
  const CELL = 5;
  const RADIUS = 64;
  const PUSH = 3.2;
  const SPRING = 0.07;
  const DAMPING = 0.8;
  // Dark bronze → brand gold → hot gold → warm white, in 16 steps so the
  // whole field is drawn with 16 fill colours instead of one per pixel.
  const RAMP = [
    [70, 52, 22],
    [170, 135, 62],
    [232, 192, 105],
    [255, 226, 160],
    [255, 248, 228],
  ];
  const LEVELS = 16;
  const palette = [];

  for (let level = 0; level < LEVELS; level++) {
    const position = (level / (LEVELS - 1)) * (RAMP.length - 1);
    const index = Math.min(Math.floor(position), RAMP.length - 2);
    const mix = position - index;
    palette.push(
      "rgb(" +
        RAMP[index]
          .map(function (channel, c) {
            return Math.round(channel + (RAMP[index + 1][c] - channel) * mix);
          })
          .join(",") +
        ")"
    );
  }

  let field = null;
  let builtWidth = 0;
  let pointer = null;
  let frame = 0;
  let tapTimer = 0;

  function luminance(data, i) {
    return (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
  }

  // One square per kept cell, in typed arrays: home (hx, hy), position,
  // velocity and size, grouped by colour level for drawing.
  function build() {
    const width = portrait.clientWidth;
    const height = portrait.clientHeight;

    if (!width || !height || !photo.naturalWidth) {
      return false;
    }

    // Up to 3x, so the squares stay razor-edged on high-density phones.
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const cols = Math.floor(width / CELL);
    const rows = Math.floor(height / CELL);
    const offsetX = (width - cols * CELL) / 2 + CELL / 2;
    const offsetY = (height - rows * CELL) / 2 + CELL / 2;

    // Same crop as the <img>: object-fit cover, anchored to the top.
    const sample = document.createElement("canvas");
    sample.width = cols;
    sample.height = rows;
    const sampleContext = sample.getContext("2d", { willReadFrequently: true });
    const scale = Math.max(cols / photo.naturalWidth, rows / photo.naturalHeight);
    const drawWidth = photo.naturalWidth * scale;
    sampleContext.drawImage(
      photo,
      (cols - drawWidth) / 2,
      0,
      drawWidth,
      photo.naturalHeight * scale
    );

    // Each cell's surroundings: the grid shrunk sixfold and stretched
    // back with smoothing, i.e. a cheap blur.
    const blurred = document.createElement("canvas");
    blurred.width = Math.max(1, Math.round(cols / 6));
    blurred.height = Math.max(1, Math.round(rows / 6));
    blurred.getContext("2d").drawImage(sample, 0, 0, blurred.width, blurred.height);
    const surround = document.createElement("canvas");
    surround.width = cols;
    surround.height = rows;
    const surroundContext = surround.getContext("2d", { willReadFrequently: true });
    surroundContext.imageSmoothingQuality = "high";
    surroundContext.drawImage(blurred, 0, 0, cols, rows);

    let pixels;
    let means;

    try {
      pixels = sampleContext.getImageData(0, 0, cols, rows).data;
      means = surroundContext.getImageData(0, 0, cols, rows).data;
    } catch (error) {
      // A cross-origin or file:// photo can't be read back; stay human.
      return false;
    }

    const kept = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const i = (row * cols + col) * 4;
        const light = luminance(pixels, i);
        const warmth = pixels[i] - pixels[i + 2];

        // The backdrop is a dim, slightly blue grey: skin, tie and shirt
        // are all either warmer than it or much brighter.
        if (light <= 0.42 && !(warmth > 10 && light > 0.16)) {
          continue;
        }

        const mean = luminance(means, i);
        const tone = Math.min(
          1,
          Math.max(0, 0.56 + 0.5 * (mean - 0.55) + 2.4 * (light - mean))
        );
        kept.push(col, row, tone);
      }
    }

    const count = kept.length / 3;
    const byLevel = [];

    for (let level = 0; level < LEVELS; level++) {
      byLevel.push([]);
    }

    field = {
      count: count,
      ratio: ratio,
      width: width,
      height: height,
      hx: new Float32Array(count),
      hy: new Float32Array(count),
      x: new Float32Array(count),
      y: new Float32Array(count),
      vx: new Float32Array(count),
      vy: new Float32Array(count),
      size: new Float32Array(count),
      levels: null,
    };

    for (let n = 0; n < count; n++) {
      const tone = kept[n * 3 + 2];
      field.hx[n] = field.x[n] = offsetX + kept[n * 3] * CELL;
      field.hy[n] = field.y[n] = offsetY + kept[n * 3 + 1] * CELL;
      // Whole device pixels wide, so no square has a blurred edge.
      field.size[n] =
        Math.max(1, Math.round(CELL * (0.2 + 0.6 * tone) * ratio)) / ratio;
      byLevel[Math.round(tone * (LEVELS - 1))].push(n);
    }

    field.levels = byLevel.map(function (list) {
      return Uint32Array.from(list);
    });
    builtWidth = width;
    return true;
  }

  // Each square's corner is snapped to the device-pixel grid as well.
  function draw() {
    const ratio = field.ratio;
    context.clearRect(0, 0, field.width, field.height);

    for (let level = 0; level < LEVELS; level++) {
      const list = field.levels[level];
      context.fillStyle = palette[level];

      for (let k = 0; k < list.length; k++) {
        const n = list[k];
        const size = field.size[n];
        context.fillRect(
          Math.round((field.x[n] - size / 2) * ratio) / ratio,
          Math.round((field.y[n] - size / 2) * ratio) / ratio,
          size,
          size
        );
      }
    }
  }

  // Springs every square toward home, adds the cursor's push, and reports
  // whether anything is still visibly moving.
  function step() {
    const { hx, hy, x, y, vx, vy } = field;
    const reach = RADIUS * RADIUS;
    let moving = false;

    for (let n = 0; n < field.count; n++) {
      let ax = (hx[n] - x[n]) * SPRING;
      let ay = (hy[n] - y[n]) * SPRING;

      if (pointer) {
        const dx = x[n] - pointer.x;
        const dy = y[n] - pointer.y;
        const distance2 = dx * dx + dy * dy;

        if (distance2 < reach && distance2 > 0.01) {
          const distance = Math.sqrt(distance2);
          const force = (1 - distance / RADIUS) * PUSH;
          ax += (dx / distance) * force;
          ay += (dy / distance) * force;
        }
      }

      vx[n] = (vx[n] + ax) * DAMPING;
      vy[n] = (vy[n] + ay) * DAMPING;
      x[n] += vx[n];
      y[n] += vy[n];

      if (
        !moving &&
        (Math.abs(vx[n]) > 0.02 ||
          Math.abs(vy[n]) > 0.02 ||
          Math.abs(hx[n] - x[n]) > 0.05 ||
          Math.abs(hy[n] - y[n]) > 0.05)
      ) {
        moving = true;
      }
    }

    return moving;
  }

  function tick() {
    frame = 0;
    const moving = step();
    draw();

    if (moving) {
      frame = window.requestAnimationFrame(tick);
    }
  }

  function wake() {
    if (!frame && field && !reduceMotion) {
      frame = window.requestAnimationFrame(tick);
    }
  }

  function setMode(mode) {
    const digital = mode === "digital";

    if (digital) {
      if (!photo.complete || !photo.naturalWidth) {
        photo.addEventListener(
          "load",
          function () {
            setMode(mode);
          },
          { once: true }
        );
        return;
      }

      if ((!field || builtWidth !== portrait.clientWidth) && !build()) {
        toggle.hidden = true;
        return;
      }

      draw();
    } else if (frame) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    }

    portrait.classList.toggle("is-digital", digital);
    toggle.dataset.mode = mode;
    buttons.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.portraitMode === mode)
      );
    });
  }

  function pointAt(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  canvas.addEventListener("pointermove", function (event) {
    if (event.pointerType === "mouse") {
      pointer = pointAt(event);
      wake();
    }
  });

  canvas.addEventListener("pointerleave", function () {
    pointer = null;
    wake();
  });

  // Touch has no hover: a tap pushes the pixels aside for a moment.
  canvas.addEventListener("pointerdown", function (event) {
    pointer = pointAt(event);
    wake();
    window.clearTimeout(tapTimer);
    tapTimer = window.setTimeout(function () {
      if (event.pointerType !== "mouse") {
        pointer = null;
      }
    }, 220);
  });

  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      setMode(button.dataset.portraitMode);
    });
  });

  // The grid is built for the frame's width; rebuild when the layout
  // changes it (two columns ↔ stacked), but only while it's on show.
  if (typeof window.ResizeObserver === "function") {
    new ResizeObserver(function () {
      if (
        field &&
        portrait.classList.contains("is-digital") &&
        builtWidth !== portrait.clientWidth &&
        build()
      ) {
        draw();
      }
    }).observe(portrait);
  }

  toggle.hidden = false;
}

// About page — Background section: expands/collapses the truncated
// "Influence" panel (the only column long enough to need a "Read More"
// toggle; see .background-copy.collapsible in style.css, scoped to
// desktop widths only). Generic over any `.read-more-btn` /
// `.collapsible` pair so a second panel could opt in later just by
// carrying the same markup — nothing here is Influence-specific.
function initializeReadMoreSections() {
  if (typeof document === "undefined") {
    return;
  }

  const buttons = document.querySelectorAll(".read-more-btn");

  buttons.forEach(function (button) {
    const targetId = button.getAttribute("aria-controls");
    const copy = targetId ? document.getElementById(targetId) : null;

    if (!copy) {
      return;
    }

    button.addEventListener("click", function () {
      const isExpanded = copy.classList.toggle("expanded");
      button.setAttribute("aria-expanded", String(isExpanded));
      button.textContent = isExpanded
        ? tr("Read Less", "کمتر بخوانید")
        : tr("Read More", "بیشتر بخوانید");
    });
  });
}

if (typeof module !== "undefined") {
  module.exports = {
    initializeContactHints,
    initializeContactForm,
    initializeWordHoverEffect,
    initializeMagneticFooterLinks,
    initializePageTransitions,
    initializeLogoSignatureAnimation,
    initializeChamberGuardians,
    initializeReadMoreSections,
    initializeBrandFlag,
    initializeFooterFlag,
    initializeAboutConnector,
    initializeDigitalPortrait,
  };
}

if (typeof document !== "undefined") {
  const openButton = document.querySelector(".mission-open");
  const closeButton = document.querySelector(".popup-close");
  const popup = document.querySelector(".mission-popup");

  initializeThemeToggle();
  initializeContactHints();
  initializeContactForm();
  initializeWordHoverEffect();
  initializeMagneticFooterLinks();
  initializePageTransitions();
  initializeLogoSignatureAnimation();
  initializeChamberGuardians();
  initializeReadMoreSections();
  initializeBrandFlag();
  initializeFooterFlag();
  initializeAboutConnector();
  initializeDigitalPortrait();

  if (openButton) {
    const focusableSelector =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    // <html> has its own overflow-x in style.css, so the body's overflow no
    // longer propagates to the viewport — the lock has to go on <html> too.
    const lockBodyScroll = function () {
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
    };

    const unlockBodyScroll = function () {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };

    const closePopup = function () {
      popup.classList.remove("show");
      popup.setAttribute("aria-hidden", "true");
      unlockBodyScroll();
      openButton.focus();
    };

    openButton.addEventListener("click", function () {
      popup.classList.add("show");
      popup.setAttribute("aria-hidden", "false");
      lockBodyScroll();
      requestAnimationFrame(function () {
        const dialog = popup.querySelector(".popup-container");
        if (dialog) {
          dialog.focus();
        } else {
          closeButton.focus();
        }
      });
    });

    closeButton.addEventListener("click", closePopup);

    popup.addEventListener("click", function (event) {
      if (event.target === popup) {
        closePopup();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && popup.classList.contains("show")) {
        closePopup();
      }

      if (event.key === "Tab" && popup.classList.contains("show")) {
        const container = popup.querySelector(".popup-container");
        const focusableElements = container
          ? container.querySelectorAll(focusableSelector)
          : [];

        if (!focusableElements.length) {
          event.preventDefault();
          return;
        }

        const first = focusableElements[0];
        const last = focusableElements[focusableElements.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });
  }

  function normalizePathname(pathname) {
    if (!pathname) {
      return "/";
    }

    const normalized = pathname.replace(/\/index\.html$/i, "/");

    if (normalized.length > 1 && normalized.endsWith("/")) {
      return normalized.slice(0, -1);
    }

    return normalized || "/";
  }

  // Pages that live "inside" the Archive section but have no nav-link of
  // their own (category pages, vault pages nested under Archive) — these
  // should still light up "Archive" in the navbar/footer instead of
  // falling through to the "Home" default below.
  var ARCHIVE_FAMILY_PATHS = [
    "/pages/typography.html",
    "/pages/motion-graphics.html",
    "/pages/bharat.html",
    "/pages/iran.html",
    "/pages/design-systems.html",
    "/pages/golden-ages-of-iran.html",
    "/pages/graphic-design.html",
    "/pages/Personl_Vault.html",
    "/pages/Inspiration_Vault.html",
    "/pages/Motion_Vault.html",
    "/pages/handmade_vault.html",
    "/pages/Cyborg_vault.html",
  ];

  // Shared by the navbar's .nav-link list and the footer's NAVIGATION
  // column — same "which link matches the current page" logic, same
  // active/aria-current bookkeeping, just pointed at a different list
  // each time so both stay in sync with each other automatically
  // instead of the footer relying on a hardcoded (and easily stale)
  // aria-current in the markup.
  function syncActiveNavState(linkSelector) {
    const navLinks = document.querySelectorAll(linkSelector);

    if (!navLinks.length) {
      return;
    }

    const currentPath = normalizePathname(window.location.pathname);
    const currentHash = window.location.hash;
    let activeLink = null;

    navLinks.forEach(function (link) {
      link.classList.remove("active");
      link.removeAttribute("aria-current");

      const href = link.getAttribute("href");
      const rawHref = (href || "").trim();

      if (!rawHref) {
        return;
      }

      // Ignore placeholder hash links so they cannot steal active state from real pages.
      if (rawHref === "#") {
        return;
      }

      const url = new URL(rawHref, window.location.origin);
      const linkPath = normalizePathname(url.pathname);
      const linkHash = url.hash;

      if (linkHash) {
        if (linkHash === "#mission") {
          const isMissionPage =
            currentPath === "/" && currentHash === "#mission";

          if (isMissionPage) {
            activeLink = link;
          }
        } else if (linkPath === currentPath && linkHash === currentHash) {
          activeLink = link;
        }

        return;
      }

      if (linkPath === currentPath) {
        activeLink = link;
      }
    });

    if (!activeLink && ARCHIVE_FAMILY_PATHS.indexOf(currentPath) !== -1) {
      activeLink = document.querySelector(
        `${linkSelector}[href="/pages/archive.html"]`,
      );
    }

    if (!activeLink) {
      activeLink = document.querySelector(`${linkSelector}[href="/"]`);
    }

    if (activeLink) {
      activeLink.classList.add("active");
      activeLink.setAttribute("aria-current", "page");
    }

    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        navLinks.forEach(function (item) {
          item.classList.remove("active");
          item.removeAttribute("aria-current");
        });

        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      });
    });
  }

  syncActiveNavState(".navbar .nav-link");
  syncActiveNavState(".footer-navigation a");

  // The sliding gilded-glass pill behind the navbar / footer NAVIGATION /
  // footer CONTACT links (see .nav-pill-indicator in style.css). One
  // indicator element per list, moved with plain top/left/width/height so
  // CSS's own `transition` on those properties does the actual gliding —
  // this just measures the target link's box and hands the numbers over.
  function initializeNavPillIndicator(containerSelector) {
    const container = document.querySelector(containerSelector);

    if (!container) {
      return;
    }

    const links = Array.from(container.querySelectorAll(":scope > li > a"));

    if (!links.length) {
      return;
    }

    const indicator = document.createElement("span");
    indicator.className = "nav-pill-indicator";
    indicator.setAttribute("aria-hidden", "true");
    container.insertBefore(indicator, container.firstChild);

    function getActiveLink() {
      return container.querySelector(
        ":scope > li > a.active, :scope > li > a[aria-current='page']",
      );
    }

    // The link the pill currently sits on, so it can be re-fitted in place.
    let currentLink = null;

    function placeIndicator(link, options) {
      const opts = options || {};
      currentLink = link;

      if (!link) {
        indicator.classList.remove("is-visible", "is-current");
        return;
      }

      if (opts.instant) {
        indicator.classList.add("nav-pill-indicator--instant");
      }

      indicator.style.top = `${link.offsetTop}px`;
      indicator.style.left = `${link.offsetLeft}px`;
      indicator.style.width = `${link.offsetWidth}px`;
      indicator.style.height = `${link.offsetHeight}px`;
      indicator.classList.add("is-visible");
      indicator.classList.toggle("is-current", Boolean(opts.current));

      if (opts.instant) {
        // Force layout now, synchronously, so the instant jump actually
        // lands before the class is removed and transitions resume on
        // the very next (real) move.
        void indicator.offsetHeight;
        indicator.classList.remove("nav-pill-indicator--instant");
      }
    }

    function settleOnActive(options) {
      const activeLink = getActiveLink();
      placeIndicator(activeLink, { current: true, ...(options || {}) });
    }

    // Click-only: the pill glides from whichever option it's currently
    // sitting on straight to the one just clicked, and nothing else ever
    // moves it — no hover/focus preview, no snapping back when the
    // pointer leaves the list. Deliberately not wired to mouseenter/
    // focus/mouseleave/focusout any more; it used to also live-preview
    // on hover and settle back on the active page when the pointer left,
    // but that made it drift back and forth with ordinary mouse movement
    // instead of reading as a deliberate "you picked this" motion.
    links.forEach(function (link) {
      // The "chamber" page-transition (initializePageTransitions) holds
      // the current page for ~650ms before actually navigating away, so
      // sliding the pill onto the clicked link here has real time to
      // play out rather than being cut off mid-flight by navigation.
      link.addEventListener("click", function () {
        placeIndicator(link, { current: true });
      });
    });

    // Initial placement lands on the current page instantly — no slide-in
    // from the corner of the list on first paint.
    settleOnActive({ instant: true });

    // A mobile hamburger menu starts collapsed (display: none), so the
    // initial placement above measured a zero-size box. Recompute once
    // Bootstrap finishes expanding it.
    const collapseAncestor = container.closest(".collapse");

    if (collapseAncestor) {
      collapseAncestor.addEventListener("shown.bs.collapse", function () {
        settleOnActive({ instant: true });
      });
    }

    window.addEventListener("resize", function () {
      settleOnActive({ instant: true });
    });

    // Re-fit whenever a link's own box changes — the web font finishing
    // loading after first paint, or the EN/پ switch swapping "Mission" for
    // "آرمان" — otherwise the pill keeps the stale size and position.
    function refit() {
      if (currentLink) {
        placeIndicator(currentLink, { current: true, instant: true });
      }
    }

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(refit);
      links.forEach(function (link) {
        observer.observe(link);
      });
    }

    document.addEventListener("languagechange", refit);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(refit);
    }
  }

  initializeNavPillIndicator(".navbar .navbar-nav");
  initializeNavPillIndicator(".footer-navigation ul");
  initializeNavPillIndicator(".footer-contact ul");

  // Category pages (Typography/Graphic Design/Motion Graphics/Computer
  // Graphics): each project's image sits beside its own "Read More"
  // link but wasn't clickable itself, which reads as a dead thumbnail
  // on a card everything else about visually invites tapping. Wired to
  // trigger that same link — rather than duplicating its href onto a
  // second element — so if/when Read More starts pointing at a real
  // project page instead of today's "#" placeholder, the image follows
  // automatically with no second place to remember to update.
  function initializeCategoryProjectMediaLinks() {
    document.querySelectorAll(".category-project").forEach(function (project) {
      const media = project.querySelector(".category-project-media");
      const readMore = project.querySelector(".category-project-copy .btn");

      if (!media || !readMore) {
        return;
      }

      const title = project.querySelector(".category-project-copy h2");

      media.setAttribute("role", "link");
      media.setAttribute("tabindex", "0");

      // Re-run on EN/پ so the label follows the title's own language.
      const labelMedia = function () {
        const titleText = title ? title.textContent.trim() : "";
        media.setAttribute(
          "aria-label",
          titleText
            ? tr(`Read more: ${titleText}`, `بیشتر بخوانید: ${titleText}`)
            : tr("Read more", "بیشتر بخوانید"),
        );
      };
      labelMedia();
      document.addEventListener("languagechange", labelMedia);

      media.addEventListener("click", function () {
        readMore.click();
      });

      media.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          readMore.click();
        }
      });
    });
  }

  initializeCategoryProjectMediaLinks();

  function optimizeImageLoading() {
    const images = document.querySelectorAll("img");

    if (!images.length) {
      return;
    }

    const foldThreshold = window.innerHeight * 1.2;

    images.forEach(function (image, index) {
      if (!image.getAttribute("decoding")) {
        image.decoding = "async";
      }

      if (image.closest(".image-modal")) {
        return;
      }

      if (image.getAttribute("loading")) {
        return;
      }

      const rect = image.getBoundingClientRect();
      const likelyAboveTheFold = index === 0 || rect.top < foldThreshold;

      image.loading = likelyAboveTheFold ? "eager" : "lazy";

      if (likelyAboveTheFold && !image.getAttribute("fetchpriority")) {
        image.fetchPriority = "high";
      }
    });
  }

  optimizeImageLoading();

  function createImageModal() {
    const modal = document.createElement("div");
    modal.className = "image-modal";
    modal.setAttribute("aria-hidden", "true");

    modal.innerHTML = `
      <div class="image-modal-dialog" role="dialog" aria-modal="true" aria-label="Artwork preview">
        <button class="image-modal-close" type="button" aria-label="Close image preview">X</button>
        <figure class="image-modal-figure">
          <div class="image-modal-image-wrap" title="Scroll to zoom in and out">
            <img class="image-modal-image" alt="" />
          </div>
          <figcaption class="image-modal-caption">
            <h3 class="image-modal-title"></h3>
            <p class="image-modal-description" title="Scroll to read more"></p>
          </figcaption>
        </figure>
      </div>
    `;

    document.body.appendChild(modal);

    return {
      modal,
      dialog: modal.querySelector(".image-modal-dialog"),
      imageWrap: modal.querySelector(".image-modal-image-wrap"),
      image: modal.querySelector(".image-modal-image"),
      title: modal.querySelector(".image-modal-title"),
      description: modal.querySelector(".image-modal-description"),
      closeButton: modal.querySelector(".image-modal-close"),
    };
  }

  const imageModal = createImageModal();

  const defaultImageModalDescription =
    "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

  // Hovering the artwork itself zooms it (mouse wheel / trackpad scroll),
  // while hovering the caption text below scrolls that text instead — two
  // similar-looking scroll gestures, kept deliberately distinct so neither
  // area steals the other's input. Zoom and pan are tracked as an explicit
  // translate+scale pair (rather than leaning on native scroll) so every
  // part of the artwork — corners included — stays reachable by dragging,
  // and zooming always keeps whatever point is under the cursor in place.
  const IMAGE_MODAL_MIN_ZOOM = 1;
  const IMAGE_MODAL_MAX_ZOOM = 4;
  const IMAGE_MODAL_ZOOM_STEP = 0.35;
  let imageModalZoom = IMAGE_MODAL_MIN_ZOOM;
  let imageModalPanX = 0;
  let imageModalPanY = 0;

  // Keeps the image centered/contained in the wrap at low zoom, and — once
  // the scaled image is bigger than the wrap — stops panning from dragging
  // the artwork's edge past the wrap's edge, so it never flies off into
  // empty space.
  function clampImageModalPan(scale, x, y) {
    const wrapWidth = imageModal.imageWrap.clientWidth;
    const wrapHeight = imageModal.imageWrap.clientHeight;
    const baseWidth = imageModal.image.offsetWidth;
    const baseHeight = imageModal.image.offsetHeight;
    const scaledWidth = baseWidth * scale;
    const scaledHeight = baseHeight * scale;

    const clampedX =
      scaledWidth <= wrapWidth
        ? (wrapWidth - scaledWidth) / 2
        : Math.min(0, Math.max(wrapWidth - scaledWidth, x));
    const clampedY =
      scaledHeight <= wrapHeight
        ? (wrapHeight - scaledHeight) / 2
        : Math.min(0, Math.max(wrapHeight - scaledHeight, y));

    return { x: clampedX, y: clampedY };
  }

  function applyImageModalTransform() {
    imageModal.image.style.transform = `translate(${imageModalPanX}px, ${imageModalPanY}px) scale(${imageModalZoom})`;
    imageModal.imageWrap.classList.toggle(
      "is-zoomed",
      imageModalZoom > IMAGE_MODAL_MIN_ZOOM
    );
  }

  // Zooms toward a given point (the cursor, a touch, or — with no point
  // given — the wrap's center) so that exact point on the artwork stays
  // under the cursor as the scale changes, instead of always zooming from
  // a fixed corner and drifting other areas out of reach.
  function setImageModalZoom(nextZoom, anchorClientX, anchorClientY) {
    const clampedZoom = Math.min(
      IMAGE_MODAL_MAX_ZOOM,
      Math.max(IMAGE_MODAL_MIN_ZOOM, nextZoom)
    );
    const wrapRect = imageModal.imageWrap.getBoundingClientRect();
    const anchorX =
      (anchorClientX != null ? anchorClientX : wrapRect.left + wrapRect.width / 2) -
      wrapRect.left;
    const anchorY =
      (anchorClientY != null ? anchorClientY : wrapRect.top + wrapRect.height / 2) -
      wrapRect.top;

    const pointX = (anchorX - imageModalPanX) / imageModalZoom;
    const pointY = (anchorY - imageModalPanY) / imageModalZoom;

    const nextPanX = anchorX - pointX * clampedZoom;
    const nextPanY = anchorY - pointY * clampedZoom;
    const clampedPan = clampImageModalPan(clampedZoom, nextPanX, nextPanY);

    imageModalZoom = clampedZoom;
    imageModalPanX = clampedPan.x;
    imageModalPanY = clampedPan.y;
    applyImageModalTransform();
  }

  function resetImageModalZoom() {
    imageModalZoom = IMAGE_MODAL_MIN_ZOOM;
    const centered = clampImageModalPan(IMAGE_MODAL_MIN_ZOOM, 0, 0);
    imageModalPanX = centered.x;
    imageModalPanY = centered.y;
    applyImageModalTransform();
  }

  // Click-and-drag panning, reachable across the whole artwork once zoomed
  // in. Each artwork gets a clean slate — imageModalDrag is reset to null
  // on every open/close (below) and only ever tracks the one artwork
  // currently open in this shared popup, so a drag started on one piece
  // can never bleed into another.
  let imageModalDrag = null;

  imageModal.imageWrap.addEventListener("pointerdown", function (event) {
    if (imageModalZoom <= IMAGE_MODAL_MIN_ZOOM || event.button !== 0) {
      return;
    }

    imageModalDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startPanX: imageModalPanX,
      startPanY: imageModalPanY,
    };

    imageModal.imageWrap.setPointerCapture(event.pointerId);
    imageModal.imageWrap.classList.add("is-dragging");
    event.preventDefault();
  });

  imageModal.imageWrap.addEventListener("pointermove", function (event) {
    if (!imageModalDrag || event.pointerId !== imageModalDrag.pointerId) {
      return;
    }

    const nextPanX =
      imageModalDrag.startPanX + (event.clientX - imageModalDrag.startX);
    const nextPanY =
      imageModalDrag.startPanY + (event.clientY - imageModalDrag.startY);
    const clampedPan = clampImageModalPan(imageModalZoom, nextPanX, nextPanY);

    imageModalPanX = clampedPan.x;
    imageModalPanY = clampedPan.y;
    applyImageModalTransform();
  });

  function endImageModalDrag(event) {
    if (!imageModalDrag || event.pointerId !== imageModalDrag.pointerId) {
      return;
    }

    imageModal.imageWrap.releasePointerCapture(imageModalDrag.pointerId);
    imageModal.imageWrap.classList.remove("is-dragging");
    imageModalDrag = null;
  }

  imageModal.imageWrap.addEventListener("pointerup", endImageModalDrag);
  imageModal.imageWrap.addEventListener("pointercancel", endImageModalDrag);

  function closeImageModal() {
    imageModal.modal.classList.remove("is-open");
    imageModal.modal.setAttribute("aria-hidden", "true");
    document.documentElement.classList.remove("modal-open");
    document.body.classList.remove("modal-open");
    imageModal.image.removeAttribute("src");
    imageModal.image.alt = "";
    imageModal.title.textContent = "";
    imageModal.description.textContent = "";
    imageModalDrag = null;
    imageModal.imageWrap.classList.remove("is-dragging");
    resetImageModalZoom();
  }

  function openImageModal(image) {
    // Artworks keep their short title in data-title and a fuller
    // description in alt (for search engines and screen readers); the
    // viewer's heading shows the title. Both follow the EN/پ switch.
    const imageTitle = image.dataset.title || image.alt || tr("Artwork preview", "پیش‌نمایش اثر");
    // Labels are set on every open (not once in createImageModal) so
    // they follow the EN/پ switch.
    imageModal.dialog.setAttribute("aria-label", tr("Artwork preview", "پیش‌نمایش اثر"));
    imageModal.closeButton.setAttribute(
      "aria-label",
      tr("Close image preview", "بستن پیش‌نمایش تصویر"),
    );
    const imageDescription =
      image.dataset.description || defaultImageModalDescription;

    // Grids that load thumbnails keep the original in data-full, so the
    // popup always shows the full-resolution artwork.
    imageModal.image.src = image.dataset.full || image.currentSrc || image.src;
    imageModal.image.alt = image.alt || imageTitle;
    imageModal.title.textContent = imageTitle;
    imageModal.description.textContent = imageDescription;
    // Featured Artworks cards, every artwork on the Personal Vault page
    // (the only page with #personal-hero) and the Inspiration Vault's
    // Dreams and Dreamers open as a still plate: no zoom, and the dialog
    // grows to show the whole introduction instead of a scroll box (see
    // .image-modal.is-static in style.css).
    const isStatic = Boolean(
      image.closest("#featured, #dreams, #dreamers") ||
        document.getElementById("personal-hero")
    );
    imageModal.modal.classList.toggle("is-static", isStatic);
    imageModal.imageWrap.title = isStatic
      ? ""
      : tr("Scroll to zoom in and out", "برای بزرگ‌نمایی و کوچک‌نمایی بچرخانید");
    imageModal.description.title = isStatic
      ? ""
      : tr("Scroll to read more", "برای خواندن ادامه بچرخانید");
    resetImageModalZoom();
    imageModal.modal.classList.add("is-open");
    imageModal.modal.setAttribute("aria-hidden", "false");
    document.documentElement.classList.add("modal-open");
    document.body.classList.add("modal-open");
  }

  imageModal.closeButton.addEventListener("click", closeImageModal);

  imageModal.modal.addEventListener("click", function (event) {
    if (event.target === imageModal.modal) {
      closeImageModal();
    }
  });

  // Scrolling over the artwork zooms it in/out — toward the cursor — instead
  // of scrolling the dialog behind it.
  imageModal.imageWrap.addEventListener(
    "wheel",
    function (event) {
      if (imageModal.modal.classList.contains("is-static")) {
        return;
      }
      event.preventDefault();
      const direction = event.deltaY > 0 ? -1 : 1;
      setImageModalZoom(
        imageModalZoom + direction * IMAGE_MODAL_ZOOM_STEP,
        event.clientX,
        event.clientY
      );
    },
    { passive: false }
  );

  imageModal.imageWrap.addEventListener("dblclick", function (event) {
    if (imageModal.modal.classList.contains("is-static")) {
      return;
    }
    setImageModalZoom(
      imageModalZoom > IMAGE_MODAL_MIN_ZOOM
        ? IMAGE_MODAL_MIN_ZOOM
        : IMAGE_MODAL_MIN_ZOOM + IMAGE_MODAL_ZOOM_STEP * 3,
      event.clientX,
      event.clientY
    );
  });

  // The wrap resizing (e.g. the viewport rotating or resizing) can leave the
  // current pan out of bounds for the new dimensions — re-clamp it in place.
  window.addEventListener("resize", function () {
    if (!imageModal.modal.classList.contains("is-open")) {
      return;
    }
    const clampedPan = clampImageModalPan(
      imageModalZoom,
      imageModalPanX,
      imageModalPanY
    );
    imageModalPanX = clampedPan.x;
    imageModalPanY = clampedPan.y;
    applyImageModalTransform();
  });

  // Scrolling over the caption text scrolls the text within its own box,
  // never the wider dialog — stop the wheel event there too so it can't
  // leak through to the page/dialog scroll behind it.
  imageModal.description.addEventListener(
    "wheel",
    function (event) {
      event.stopPropagation();
    },
    { passive: true }
  );

  document.addEventListener("keydown", function (event) {
    if (
      event.key === "Escape" &&
      imageModal.modal.classList.contains("is-open")
    ) {
      closeImageModal();
    }

    if (
      event.key === "Escape" &&
      notesPanel.panel.classList.contains("is-open")
    ) {
      closeNotesPanel();
    }
  });

  // Artwork on a project page (The Golden Ages of Iran): every image in a
  // .case-study-figure opens in the same enlarged viewer as the carousel
  // artworks, loading its data-full original.
  const caseStudyImages = document.querySelectorAll(".case-study-figure img");

  function labelCaseStudyImage(image) {
    image.setAttribute(
      "aria-label",
      image.dataset.title || image.alt
        ? tr(`Open enlarged view of ${image.dataset.title || image.alt}`, `نمایش بزرگ‌تر ${image.dataset.title || image.alt}`)
        : tr("Open enlarged view of artwork", "نمایش بزرگ‌تر اثر"),
    );
  }

  // The page picks AVIF or WebP through <picture>. If this browser fell
  // back to WebP, give the viewer the WebP original too, not the AVIF.
  function useSupportedOriginal(image) {
    if (image.dataset.fullFallback && !/\.avif(\?|$)/i.test(image.currentSrc)) {
      image.dataset.full = image.dataset.fullFallback;
    }
  }

  caseStudyImages.forEach(function (image) {
    image.classList.add("previewable-image");
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    labelCaseStudyImage(image);

    function prefetchFullImage() {
      useSupportedOriginal(image);
      if (image.dataset.full && !image.dataset.prefetched) {
        image.dataset.prefetched = "true";
        new Image().src = image.dataset.full;
      }
    }
    image.addEventListener("pointerenter", prefetchFullImage);
    image.addEventListener("focus", prefetchFullImage);

    image.addEventListener("click", function () {
      useSupportedOriginal(image);
      openImageModal(image);
    });
    image.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        useSupportedOriginal(image);
        openImageModal(image);
      }
    });
  });

  document.addEventListener("languagechange", function () {
    caseStudyImages.forEach(labelCaseStudyImage);
  });

  const carousels = document.querySelectorAll(".carousel");

  carousels.forEach(function (carousel) {
    const track = carousel.querySelector(".carousel-track");
    const carouselWindow = carousel.querySelector(".car-window");
    const items = carousel.querySelectorAll(".car-item");

    const nextButton = carousel.querySelector(".next-btn");
    const previousButton = carousel.querySelector(".previous-btn");
    const previewImages = carousel.querySelectorAll(".car-item img");

    let currentSlide = 0;
    let motionTimer;

    function markCarouselMoving() {
      track.classList.add("is-moving");
      clearTimeout(motionTimer);

      motionTimer = setTimeout(function () {
        track.classList.remove("is-moving");
      }, 560);
    }

    function getMeasurements() {
      const firstItem = items[0];

      if (!firstItem) {
        return {
          distance: 0,
          maximumSlide: 0,
        };
      }

      const itemWidth = firstItem.getBoundingClientRect().width;

      const trackStyles = getComputedStyle(track);
      const gap = parseFloat(trackStyles.columnGap) || 0;

      const distance = itemWidth + gap;

      const visibleItems = Math.max(
        1,
        Math.floor((carouselWindow.clientWidth + gap) / distance),
      );

      const maximumSlide = Math.max(0, items.length - visibleItems);

      return {
        distance,
        maximumSlide,
      };
    }

    function updateCarousel(shouldAnimate = false) {
      const { distance, maximumSlide } = getMeasurements();

      currentSlide = Math.min(currentSlide, maximumSlide);

      // In Persian (RTL) the flex track lines up from the right edge and
      // its later cards overflow to the left, so it has to slide the
      // other way — rightwards — to bring them into view.
      const direction = getComputedStyle(track).direction === "rtl" ? 1 : -1;
      track.style.transform = `translateX(${direction * currentSlide * distance}px)`;

      if (shouldAnimate) {
        markCarouselMoving();
      }

      const hasMultipleSlides = maximumSlide > 0;
      previousButton.disabled = !hasMultipleSlides;
      nextButton.disabled = !hasMultipleSlides;
      renderCarouselCounter(maximumSlide);
    }

    nextButton.addEventListener("click", function () {
      const { maximumSlide } = getMeasurements();

      if (maximumSlide === 0) {
        return;
      }

      currentSlide = currentSlide >= maximumSlide ? 0 : currentSlide + 1;
      updateCarousel(true);
    });

    previousButton.addEventListener("click", function () {
      const { maximumSlide } = getMeasurements();

      if (maximumSlide === 0) {
        return;
      }

      currentSlide = currentSlide <= 0 ? maximumSlide : currentSlide - 1;
      updateCarousel(true);
    });

    // data-title / alt are themselves swapped by the EN/پ switch (data-i18n-attr), so
    // the label is rebuilt from it whenever the language changes.
    function labelPreviewImage(image) {
      image.setAttribute(
        "aria-label",
        image.dataset.title || image.alt
          ? tr(`Open enlarged view of ${image.dataset.title || image.alt}`, `نمایش بزرگ‌تر ${image.dataset.title || image.alt}`)
          : tr("Open enlarged view of artwork", "نمایش بزرگ‌تر اثر"),
      );
    }

    document.addEventListener("languagechange", function () {
      document.querySelectorAll(".previewable-image").forEach(labelPreviewImage);
    });

    previewImages.forEach(function (image) {
      if (image.closest("a")) {
        return;
      }

      image.classList.add("previewable-image");
      image.tabIndex = 0;
      image.setAttribute("role", "button");
      labelPreviewImage(image);

      image.addEventListener("click", function () {
        openImageModal(image);
      });

      // Warm the cache with the full-size original on hover/focus (once per
      // image), so the popup usually opens with it already downloaded.
      function prefetchFullImage() {
        if (!image.dataset.full || image.dataset.prefetched) {
          return;
        }
        image.dataset.prefetched = "true";
        new Image().src = image.dataset.full;
      }

      image.addEventListener("pointerenter", prefetchFullImage);
      image.addEventListener("focus", prefetchFullImage);

      image.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openImageModal(image);
        }
      });
    });

    // ---- Position counter ----
    // On a phone the carousel shows one card at a time, so a quiet
    // "3 / 47" under the controls tells the visitor where they are and
    // how far the gallery runs. Hidden when every card already fits.
    const carouselCounter = document.createElement("p");
    carouselCounter.className = "carousel-counter";
    carouselCounter.dir = "ltr";
    carouselCounter.setAttribute("aria-live", "polite");
    // A position readout, not prose: keep the word-hover ripple off it.
    carouselCounter.setAttribute("data-no-word-hover", "");
    carousel.appendChild(carouselCounter);

    function formatCarouselNumber(value) {
      return typeof isPersianActive === "function" && isPersianActive()
        ? value.toLocaleString("fa-IR")
        : String(value);
    }

    function renderCarouselCounter(maximumSlide) {
      if (maximumSlide === 0) {
        carouselCounter.hidden = true;
        return;
      }

      const total = items.length;
      const visible = total - maximumSlide;
      const first = formatCarouselNumber(currentSlide + 1);
      const position =
        visible > 1
          ? `${first}–${formatCarouselNumber(currentSlide + visible)}`
          : first;

      carouselCounter.hidden = false;
      carouselCounter.textContent = `${position} / ${formatCarouselNumber(total)}`;
    }

    // Moves by `delta` cards without wrapping (swipes and focus stop at
    // the ends; only the Previous/Next buttons loop around).
    function stepCarousel(delta) {
      const { maximumSlide } = getMeasurements();
      const target = Math.min(maximumSlide, Math.max(0, currentSlide + delta));

      if (target !== currentSlide) {
        currentSlide = target;
        updateCarousel(true);
      }
    }

    function isCarouselRtl() {
      return getComputedStyle(track).direction === "rtl";
    }

    // ---- Touch swipe ----
    // .car-window has `touch-action: pan-y pinch-zoom` (style.css), so the
    // page still scrolls vertically and zooms natively while a horizontal
    // flick is left to this handler. Mouse users keep the buttons.
    let swipeStart = null;
    let suppressClickUntil = 0;

    carouselWindow.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" || !event.isPrimary) {
        return;
      }

      swipeStart = { x: event.clientX, y: event.clientY };
    });

    carouselWindow.addEventListener("pointercancel", function () {
      swipeStart = null;
    });

    carouselWindow.addEventListener("pointerup", function (event) {
      if (!swipeStart) {
        return;
      }

      const dx = event.clientX - swipeStart.x;
      const dy = event.clientY - swipeStart.y;
      swipeStart = null;

      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) {
        return;
      }

      // A swipe must not also open the artwork or follow a card's link.
      suppressClickUntil = Date.now() + 400;

      // Content follows the finger: in LTR the later cards wait to the
      // right, so a leftward flick moves forward; RTL mirrors it.
      const forward = isCarouselRtl() ? dx > 0 : dx < 0;
      stepCarousel(forward ? 1 : -1);
    });

    carouselWindow.addEventListener(
      "click",
      function (event) {
        if (Date.now() < suppressClickUntil) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true,
    );

    // ---- Keyboard and focus ----
    // Arrow keys walk from artwork to artwork, and whichever card receives
    // focus (by arrow or Tab) is slid into view. Without this, tabbing to
    // a hidden card made the browser scroll the clipped window itself,
    // knocking the cards out of step with the transform-driven paging.
    const content = carousel.querySelector(".carousel-content");

    [carouselWindow, content].forEach(function (clip) {
      if (!clip) {
        return;
      }

      clip.addEventListener("scroll", function () {
        if (clip.scrollLeft !== 0) {
          clip.scrollLeft = 0;
        }
      });
    });

    carousel.addEventListener("keydown", function (event) {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
        return;
      }

      const focusables = Array.from(
        track.querySelectorAll(".previewable-image, a[href]"),
      );
      const index = focusables.indexOf(event.target);

      if (index === -1) {
        return;
      }

      const forward = (event.key === "ArrowRight") !== isCarouselRtl();
      const next = focusables[index + (forward ? 1 : -1)];

      if (next) {
        event.preventDefault();
        next.focus({ preventScroll: true });
      }
    });

    carousel.addEventListener("focusin", function (event) {
      const item = event.target.closest(".car-item");

      if (!item || !track.contains(item)) {
        return;
      }

      const index = Array.prototype.indexOf.call(items, item);
      const { maximumSlide } = getMeasurements();
      const visible = items.length - maximumSlide;

      if (index < currentSlide) {
        stepCarousel(index - currentSlide);
      } else if (index > currentSlide + visible - 1) {
        stepCarousel(index - (currentSlide + visible - 1));
      }
    });

    window.addEventListener("resize", updateCarousel);

    // EN/پ flips the layout direction, so the current slide's offset has
    // to be recomputed for the new side.
    document.addEventListener("languagechange", function () {
      updateCarousel();
    });

    updateCarousel();
  });

  function formatPostDate(value) {
    const fallback = value || "";
    // A bare "2026-07-20" is read as midnight UTC, which is still the 19th
    // anywhere west of Greenwich (Ottawa included), so every card showed
    // the day before. A plain calendar date is built as a local date.
    const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
    const parsed = day ? new Date(Number(day[1]), Number(day[2]) - 1, Number(day[3])) : new Date(value);

    if (Number.isNaN(parsed.getTime())) {
      return fallback;
    }

    return parsed.toLocaleDateString(isPersianActive() ? "fa-IR" : "en-CA", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  // Posts can optionally carry an "image" path in posts/index.json for a
  // real photo; any post without one falls back to the site's own lion
  // mark (the same light/dark-swapped pair the navbar/footer use) so
  // every card still gets a thumbnail instead of an empty gap.
  function createNotesPostElement(post) {
    const article = document.createElement("article");
    article.className = "notes-post";

    const title = post.title || tr("Untitled Note", "یادداشت بی‌نام");
    const thumbMarkup = post.image
      ? `<img class="post-thumb-img" src="${post.image}" alt="" />`
      : `<img class="post-thumb-img logo-dark" src="../Assets/Icons/Yellow Lion logo of january8th website b&amp;w.svg" alt="" />
         <img class="post-thumb-img logo-light" src="../Assets/Icons/Lion logo of january8th website b&amp;w.svg" alt="" />`;

    article.innerHTML = `
      <div class="post-img">
        <time class="post-date" datetime="${post.date || ""}">${formatPostDate(post.date)}</time>
      </div>
      <div class="post-info">
        <h2 class="post-title">${title}</h2>
        <p class="info-body">${post.summary || ""}</p>
        <button class="btn info-btn" type="button">${tr("Read More", "بیشتر بخوانید")}</button>
      </div>
      <a class="post-thumb${post.image ? "" : " post-thumb-mark"}" href="#" aria-label="${tr("Open full note", "گشودن کامل یادداشت")}: ${title}">
        ${thumbMarkup}
      </a>
    `;

    return article;
  }

  function createNotesPanel() {
    const panel = document.createElement("aside");
    panel.className = "notes-panel";
    panel.setAttribute("aria-hidden", "true");

    panel.innerHTML = `
      <div class="notes-panel-shell" role="dialog" aria-modal="true" aria-label="Blog post">
        <button class="notes-panel-close" type="button" aria-label="Close blog post">Close</button>
        <div class="notes-panel-header">
          <p class="notes-panel-date"></p>
          <h2 class="notes-panel-title"></h2>
        </div>
        <article class="notes-panel-content"></article>
      </div>
    `;

    document.body.appendChild(panel);

    return {
      panel,
      closeButton: panel.querySelector(".notes-panel-close"),
      date: panel.querySelector(".notes-panel-date"),
      title: panel.querySelector(".notes-panel-title"),
      content: panel.querySelector(".notes-panel-content"),
    };
  }

  function sortNotesNewestFirst(posts) {
    return [...posts].sort(function (a, b) {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      const safeA = Number.isNaN(dateA) ? -Infinity : dateA;
      const safeB = Number.isNaN(dateB) ? -Infinity : dateB;

      if (safeA !== safeB) {
        return safeB - safeA;
      }

      return String(a.title || "").localeCompare(String(b.title || ""));
    });
  }

  const notesPanel = createNotesPanel();

  function closeNotesPanel() {
    notesPanel.panel.classList.remove("is-open");
    notesPanel.panel.setAttribute("aria-hidden", "true");
    document.body.classList.remove("notes-panel-open");
  }

  function openNotesPanel(post, html) {
    notesPanel.date.textContent = formatPostDate(post.date);
    notesPanel.title.textContent = post.title || tr("Untitled Note", "یادداشت بی‌نام");
    notesPanel.closeButton.textContent = tr("Close", "بستن");
    notesPanel.closeButton.setAttribute("aria-label", tr("Close blog post", "بستن یادداشت"));
    notesPanel.panel
      .querySelector(".notes-panel-shell")
      .setAttribute("aria-label", tr("Blog post", "یادداشت"));
    notesPanel.content.innerHTML = html;
    notesPanel.panel.classList.add("is-open");
    notesPanel.panel.setAttribute("aria-hidden", "false");
    document.body.classList.add("notes-panel-open");
  }

  notesPanel.closeButton.addEventListener("click", closeNotesPanel);

  notesPanel.panel.addEventListener("click", function (event) {
    if (event.target === notesPanel.panel) {
      closeNotesPanel();
    }
  });

  const NOTES_PAGE_SIZE = 3;

  // Reads ?page=N from the current URL so a direct link/bookmark/back-
  // button lands on the same page of notes instead of always resetting
  // to page 1.
  function getNotesPageFromQuery() {
    try {
      const params = new URLSearchParams(window.location.search);
      const page = parseInt(params.get("page"), 10);
      return Number.isFinite(page) && page > 0 ? page : 1;
    } catch (error) {
      return 1;
    }
  }

  // Reflects the active page in the URL (pushState, not replace) so the
  // browser's own back/forward buttons step through pages the visitor
  // already viewed, and a page can be shared/bookmarked directly —
  // without ever leaving/reloading the notes page itself.
  function setNotesPageQuery(page) {
    try {
      const url = new URL(window.location.href);

      if (page <= 1) {
        url.searchParams.delete("page");
      } else {
        url.searchParams.set("page", String(page));
      }

      window.history.pushState({ notesPage: page }, "", url);
    } catch (error) {
      // History/URL API unsupported (or blocked) — pagination still
      // works via clicks, it just won't be reflected in the address bar.
    }
  }

  async function loadNotesMarkdownPosts() {
    const notesList = document.querySelector("#notes-list");
    const pagination = document.querySelector("#notes-pagination");

    if (!notesList) {
      return;
    }

    if (typeof marked === "undefined") {
      notesList.innerHTML = tr(
        "<p>Markdown renderer is not available.</p>",
        "<p>نمایشگر یادداشت‌ها در دسترس نیست.</p>"
      );
      return;
    }

    try {
      const response = await fetch("../posts/index.json");

      if (!response.ok) {
        throw new Error(`Failed to load posts index (${response.status})`);
      }

      const posts = await response.json();

      if (!Array.isArray(posts) || posts.length === 0) {
        notesList.innerHTML = tr(
          "<p>No posts available yet.</p>",
          "<p>هنوز یادداشتی در اینجا نیست.</p>"
        );
        return;
      }

      const sortedPosts = sortNotesNewestFirst(posts);
      const totalPages = Math.max(
        1,
        Math.ceil(sortedPosts.length / NOTES_PAGE_SIZE),
      );
      const postCache = new Map();
      let currentPage = Math.min(
        Math.max(getNotesPageFromQuery(), 1),
        totalPages,
      );

      function renderNotesPagination() {
        if (!pagination) {
          return;
        }

        pagination.innerHTML = "";

        // A single page needs no page-number chrome at all.
        if (totalPages <= 1) {
          return;
        }

        const fragment = document.createDocumentFragment();

        const makePageControl = function (label, targetPage, options) {
          const opts = options || {};
          const button = document.createElement("button");
          button.type = "button";
          button.className = opts.className || "btn notes-page-btn";
          button.textContent = label;

          if (opts.disabled) {
            button.disabled = true;
          }

          if (opts.current) {
            button.classList.add("is-active");
            button.setAttribute("aria-current", "page");
          }

          if (opts.ariaLabel) {
            button.setAttribute("aria-label", opts.ariaLabel);
          }

          button.addEventListener("click", function () {
            if (opts.disabled || targetPage === currentPage) {
              return;
            }

            renderNotesPage(targetPage);
          });

          return button;
        };

        fragment.appendChild(
          makePageControl(tr("Previous", "پیشین"), currentPage - 1, {
            className: "btn notes-page-nav",
            disabled: currentPage <= 1,
            ariaLabel: tr("Go to previous page of notes", "رفتن به برگ پیشین یادداشت‌ها"),
          }),
        );

        for (let page = 1; page <= totalPages; page += 1) {
          fragment.appendChild(
            makePageControl(tr(String(page), toPersianDigits(page)), page, {
              current: page === currentPage,
              ariaLabel: tr(`Go to notes page ${page}`, `رفتن به برگ ${toPersianDigits(page)} یادداشت‌ها`),
            }),
          );
        }

        fragment.appendChild(
          makePageControl(tr("Next", "پسین"), currentPage + 1, {
            className: "btn notes-page-nav",
            disabled: currentPage >= totalPages,
            ariaLabel: tr("Go to next page of notes", "رفتن به برگ پسین یادداشت‌ها"),
          }),
        );

        pagination.appendChild(fragment);
      }

      function renderNotesPage(page, options) {
        const opts = options || {};
        currentPage = Math.min(Math.max(page, 1), totalPages);

        const start = (currentPage - 1) * NOTES_PAGE_SIZE;
        const pagePosts = sortedPosts.slice(start, start + NOTES_PAGE_SIZE);

        notesList.innerHTML = "";

        pagePosts.forEach(function (sourcePost) {
          // Persian mode reads the post's *_fa fields from posts/index.json
          // when it has them, and falls back to the English ones.
          const post = isPersianActive()
            ? {
                ...sourcePost,
                title: sourcePost.title_fa || sourcePost.title,
                summary: sourcePost.summary_fa || sourcePost.summary,
                file: sourcePost.file_fa || sourcePost.file,
              }
            : sourcePost;
          const article = createNotesPostElement(post);
          const button = article.querySelector(".info-btn");
          const thumb = article.querySelector(".post-thumb");

          // Shared by the "Read More" button and the thumbnail on the
          // card's right side — both open the exact same post panel, so
          // the fetch/cache/render logic lives in one place instead of
          // being duplicated per trigger.
          async function openThisPost() {
            try {
              let renderedHtml = postCache.get(post.file);

              if (!renderedHtml) {
                const postResponse = await fetch(`../posts/${post.file}`);

                if (!postResponse.ok) {
                  throw new Error(
                    `Failed to load post (${postResponse.status})`,
                  );
                }

                const markdown = await postResponse.text();
                renderedHtml = marked.parse(markdown);
                postCache.set(post.file, renderedHtml);
              }

              openNotesPanel(post, renderedHtml);
            } catch (error) {
              openNotesPanel(
                post,
                tr(
                  "<p>Unable to load this post right now.</p>",
                  "<p>اکنون نمی‌توان این یادداشت را بارگذاری کرد.</p>"
                )
              );
            }
          }

          button.addEventListener("click", async function () {
            button.disabled = true;
            button.textContent = tr("Loading...", "در حال بارگذاری...");
            await openThisPost();
            button.disabled = false;
            button.textContent = tr("Read More", "بیشتر بخوانید");
          });

          if (thumb) {
            thumb.addEventListener("click", function (event) {
              // It's an <a href="#"> purely so it's a real link (native
              // keyboard/focus/cursor semantics) — the click always
              // opens the panel in place, never navigates.
              event.preventDefault();
              openThisPost();
            });
          }

          notesList.appendChild(article);
        });

        renderNotesPagination();

        if (!opts.skipHistory) {
          setNotesPageQuery(currentPage);
        }

        if (opts.scrollIntoView) {
          notesList.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }

      renderNotesPage(currentPage, { skipHistory: true });

      window.addEventListener("popstate", function () {
        renderNotesPage(getNotesPageFromQuery(), { skipHistory: true });
      });

      // Rebuild the cards in the other language when EN/پ is switched.
      document.addEventListener("languagechange", function () {
        renderNotesPage(currentPage, { skipHistory: true });
      });
    } catch (error) {
      notesList.innerHTML =
        tr(
          "<p>Unable to load notes. If you are opening files directly, run a local server first.</p>",
          "<p>اکنون نمی‌توان یادداشت‌ها را بارگذاری کرد. اگر فایل‌ها را مستقیم باز می‌کنید، نخست یک سرور محلی راه بیندازید.</p>"
        );
    }
  }

  loadNotesMarkdownPosts();

  // Same page-locator feature as the Notes page's Previous/1 2 3/Next
  // row (loadNotesMarkdownPosts above) — reused for the Chronological
  // Archive's four category pages (Typography/Graphic Design/Motion
  // Graphics/Design Systems), one independent instance per page since
  // each has its own `.category-projects` section. Lighter than the
  // Notes version: those posts are fetched from a JSON index and
  // rendered from Markdown per page; a category's projects are already
  // static markup on the page, so "changing page" here just show/hides
  // the existing `.category-project` articles rather than re-fetching
  // anything. Reuses the exact same `.notes-pagination` /
  // `.notes-page-btn` / `.notes-page-nav` classes for a pixel-identical
  // gilded-glass pill row, and the same `?page=` URL sync so a direct
  // link/bookmark/the browser's own back-forward buttons land on the
  // right page here too.
  function initializeCategoryProjectPagination() {
    const PAGE_SIZE = 2;

    function getPageFromQuery() {
      try {
        const params = new URLSearchParams(window.location.search);
        const page = parseInt(params.get("page"), 10);
        return Number.isFinite(page) && page > 0 ? page : 1;
      } catch (error) {
        return 1;
      }
    }

    function setPageQuery(page) {
      try {
        const url = new URL(window.location.href);

        if (page <= 1) {
          url.searchParams.delete("page");
        } else {
          url.searchParams.set("page", String(page));
        }

        window.history.pushState({ categoryPage: page }, "", url);
      } catch (error) {
        // History/URL API unsupported (or blocked) — pagination still
        // works via clicks, it just won't be reflected in the address bar.
      }
    }

    document.querySelectorAll(".category-projects").forEach(function (section) {
      const projects = Array.from(
        section.querySelectorAll(":scope > .category-project"),
      );

      if (!projects.length) {
        return;
      }

      const totalPages = Math.max(1, Math.ceil(projects.length / PAGE_SIZE));
      // A single page needs no Previous/1/Next row (Design Systems has
      // one project), so leave its cards as they are.
      if (totalPages < 2) {
        return;
      }
      const pagination = document.createElement("div");
      pagination.className = "notes-pagination";
      section.insertAdjacentElement("afterend", pagination);

      let currentPage = Math.min(Math.max(getPageFromQuery(), 1), totalPages);

      function renderControls() {
        pagination.innerHTML = "";

        const fragment = document.createDocumentFragment();

        const makeControl = function (label, targetPage, options) {
          const opts = options || {};
          const button = document.createElement("button");
          button.type = "button";
          button.className = opts.className || "btn notes-page-btn";
          button.textContent = label;

          if (opts.disabled) {
            button.disabled = true;
          }

          if (opts.current) {
            button.classList.add("is-active");
            button.setAttribute("aria-current", "page");
          }

          if (opts.ariaLabel) {
            button.setAttribute("aria-label", opts.ariaLabel);
          }

          button.addEventListener("click", function () {
            if (opts.disabled || targetPage === currentPage) {
              return;
            }

            renderPage(targetPage, { scrollIntoView: true });
          });

          return button;
        };

        fragment.appendChild(
          makeControl(tr("Previous", "پیشین"), currentPage - 1, {
            className: "btn notes-page-nav",
            disabled: currentPage <= 1,
            ariaLabel: tr("Go to previous page of projects", "رفتن به برگ پیشین پروژه‌ها"),
          }),
        );

        for (let page = 1; page <= totalPages; page += 1) {
          fragment.appendChild(
            makeControl(tr(String(page), toPersianDigits(page)), page, {
              current: page === currentPage,
              ariaLabel: tr(`Go to page ${page}`, `رفتن به برگ ${toPersianDigits(page)}`),
            }),
          );
        }

        fragment.appendChild(
          makeControl(tr("Next", "پسین"), currentPage + 1, {
            className: "btn notes-page-nav",
            disabled: currentPage >= totalPages,
            ariaLabel: tr("Go to next page of projects", "رفتن به برگ پسین پروژه‌ها"),
          }),
        );

        pagination.appendChild(fragment);
      }

      function renderPage(page, options) {
        const opts = options || {};
        currentPage = Math.min(Math.max(page, 1), totalPages);

        projects.forEach(function (project, index) {
          const projectPage = Math.floor(index / PAGE_SIZE) + 1;
          project.style.display = projectPage === currentPage ? "" : "none";
        });

        renderControls();

        if (!opts.skipHistory) {
          setPageQuery(currentPage);
        }

        if (opts.scrollIntoView) {
          // The navbar is position:fixed, so scrolling the section itself to
          // the top hid the first project's title under it. Land the new
          // page's first project just below the navbar instead.
          const firstShown =
            projects.find(function (project) {
              return project.style.display !== "none";
            }) || section;
          const navbar = document.querySelector(".navbar");
          const navBottom = navbar
            ? Math.max(0, navbar.getBoundingClientRect().bottom)
            : 0;
          const top =
            firstShown.getBoundingClientRect().top +
            window.scrollY -
            navBottom -
            24;
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        }
      }

      renderPage(currentPage, { skipHistory: true });

      window.addEventListener("popstate", function () {
        renderPage(getPageFromQuery(), { skipHistory: true });
      });

      // Rebuild the Previous/Next buttons in the other language on EN/پ.
      document.addEventListener("languagechange", renderControls);
    });
  }

  initializeCategoryProjectPagination();

  // Click-to-load YouTube facade: an embedded YouTube <iframe> pulls in
  // the full player bundle (scripts, styles, its own tracking requests —
  // typically several hundred KB to 1MB+) the instant it's in the DOM,
  // whether or not a visitor ever presses play. Handmade/Cyborg
  // Vault each embed 9 of them, so that cost was paid 9 times over on
  // every page load. This swaps each iframe for a lightweight
  // thumbnail + play button (`.youtube-facade`, styled to sit in
  // exactly the same box as `.gallery-item iframe` did — no layout or
  // design change) and only builds the real iframe once a visitor
  // actually clicks it, matching the "click to load" pattern most
  // major sites use for embedded video for exactly this reason.
  function initializeYoutubeFacades() {
    const facades = document.querySelectorAll(".youtube-facade");

    facades.forEach(function (facade) {
      const videoId = facade.getAttribute("data-video-id");

      if (!videoId) {
        return;
      }

      const loadVideo = function () {
        const iframe = document.createElement("iframe");
        iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
        iframe.title =
          facade.getAttribute("data-video-title") ||
          tr("YouTube video player", "پخش‌کننده‌ی ویدیوی یوتیوب");
        iframe.setAttribute("frameborder", "0");
        iframe.setAttribute(
          "allow",
          "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
        );
        iframe.setAttribute(
          "referrerpolicy",
          "strict-origin-when-cross-origin",
        );
        iframe.setAttribute("allowfullscreen", "");

        facade.replaceWith(iframe);
      };

      facade.addEventListener("click", loadVideo);
      facade.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          loadVideo();
        }
      });
    });
  }

  initializeYoutubeFacades();
}

// Liquid-glass cursor: a tiny glass bead that follows the mouse exactly
// (no easing lag, so its centre is always the true click point). Only
// runs on real mice/trackpads; touch devices keep their native behaviour.
// Styles live under "Liquid-glass cursor" in style.css.
(function initializeGlassCursor() {
  if (
    typeof window === "undefined" ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    return;
  }

  const start = function () {
    if (document.querySelector(".glass-cursor")) {
      return;
    }

    const cursor = document.createElement("div");
    cursor.className = "glass-cursor";
    cursor.setAttribute("aria-hidden", "true");
    const drop = document.createElement("div");
    drop.className = "glass-cursor-drop";
    cursor.appendChild(drop);
    document.body.appendChild(cursor);
    document.documentElement.classList.add("glass-cursor-active");

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // The liquid lens. Everything is in objectBoundingBox units so it
    // scales with the drop as it grows over links. Two passes over the
    // page behind the drop:
    //   1. ripple — slowly drifting turbulence nudges the pixels, so the
    //      words beneath wobble as if seen through moving water;
    //   2. lens — a red/green gradient map pulls every pixel toward the
    //      centre, magnifying the text like a drop of water on paper.
    // Chromium is currently the only engine that applies an SVG filter
    // inside backdrop-filter, so the liquid is switched on only there.
    const lensMap =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100">' +
          '<defs><linearGradient id="r" x2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient>' +
          '<linearGradient id="g" y2="1" x2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient></defs>' +
          '<rect width="100" height="100" fill="#000080"/>' +
          '<rect width="100" height="100" fill="url(#r)" style="mix-blend-mode:screen"/>' +
          '<rect width="100" height="100" fill="url(#g)" style="mix-blend-mode:screen"/>' +
          "</svg>",
      );
    const svgNS = "http://www.w3.org/2000/svg";
    const filterHost = document.createElementNS(svgNS, "svg");
    filterHost.setAttribute("width", "0");
    filterHost.setAttribute("height", "0");
    filterHost.setAttribute("aria-hidden", "true");
    filterHost.style.position = "absolute";
    filterHost.innerHTML = `
      <filter id="glass-cursor-liquid" x="0" y="0" width="1" height="1"
        primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="2.4 2.8" numOctaves="2" seed="8" result="noise">
          ${reduceMotion ? "" : '<animate attributeName="baseFrequency" dur="7s" repeatCount="indefinite" values="2.4 2.8;3 2.3;2.2 3.1;2.4 2.8"/>'}
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="0.07"
          xChannelSelector="R" yChannelSelector="G" result="ripple"/>
        <feImage href="${lensMap}" x="0" y="0" width="1" height="1"
          preserveAspectRatio="none" result="lens"/>
        <feDisplacementMap in="ripple" in2="lens" scale="-0.32"
          xChannelSelector="R" yChannelSelector="G"/>
      </filter>`;
    document.body.appendChild(filterHost);
    const ripple = filterHost.querySelector("feDisplacementMap");

    const brands =
      (navigator.userAgentData && navigator.userAgentData.brands) || [];
    if (brands.some((entry) => /Chromium/.test(entry.brand))) {
      cursor.classList.add("is-liquid");
    }

    // Safari/Firefox: build the same effect from a mirror — a static copy
    // of the page kept inside the drop and shifted every frame so the
    // point under the pointer sits at the drop's centre. The liquid
    // filter then runs on that copy as an ordinary element filter, which
    // both engines support.
    let lens = null;
    let mirror = null;
    let fixedCopies = [];
    let mirrorDirty = true;
    let lastBuild = 0;
    let buildTimer = 0;
    let observer = null;

    const buildMirror = function () {
      const body = document.body;
      // Detach the cursor while copying so the mirror never copies itself.
      cursor.remove();
      filterHost.remove();

      const copy = body.cloneNode(true);
      const originals = body.querySelectorAll("*");
      const copies = copy.querySelectorAll("*");
      fixedCopies = [];

      for (let i = 0; i < originals.length; i += 1) {
        const original = originals[i];
        const clone = copies[i];
        const tag = original.tagName;

        if (tag === "SCRIPT" || tag === "NOSCRIPT" || tag === "TEMPLATE") {
          clone.remove();
          continue;
        }

        // Never re-load embedded players/media inside the mirror — a
        // dark box of the same size stands in for them.
        if (/^(IFRAME|VIDEO|AUDIO|OBJECT|EMBED)$/.test(tag)) {
          const rect = original.getBoundingClientRect();
          const stand = document.createElement("div");
          stand.className = original.className;
          stand.style.cssText = `width:${rect.width}px;height:${rect.height}px;background:#0a0a0b;`;
          clone.replaceWith(stand);
          continue;
        }

        if (tag === "CANVAS") {
          try {
            clone.getContext("2d").drawImage(original, 0, 0);
          } catch (error) {
            // Tainted or WebGL canvas: leave the copy blank.
          }
        } else if (tag === "IMG" && original.complete) {
          // Already downloaded, so the copy can show it straight from cache.
          clone.loading = "eager";
        }

        // Fixed elements (navbar, popups) are pinned to the viewport, but
        // inside the mirror they'd pin to the mirror's top-left instead —
        // so they're re-placed absolutely where they currently sit.
        if (getComputedStyle(original).position === "fixed") {
          const rect = original.getBoundingClientRect();
          const style = clone.style;
          style.setProperty("position", "absolute", "important");
          style.setProperty("right", "auto", "important");
          style.setProperty("bottom", "auto", "important");
          style.setProperty("margin", "0", "important");
          style.setProperty("transform", "none", "important");
          style.setProperty("width", `${rect.width}px`, "important");
          style.setProperty("height", `${rect.height}px`, "important");
          fixedCopies.push({ el: clone, top: rect.top, left: rect.left });
        }
      }

      body.appendChild(cursor);
      body.appendChild(filterHost);

      copy.setAttribute("aria-hidden", "true");
      copy.inert = true;
      mirror.style.width = `${document.documentElement.clientWidth}px`;
      mirror.replaceChildren(copy);
      lastScrollX = NaN;
      mirrorDirty = false;
      lastBuild = Date.now();
      if (observer) {
        observer.takeRecords();
      }
    };

    // Rebuilt at most about once a second, and only while the drop is on
    // screen, so carousels/popups/theme changes show up in the lens
    // without the copy being rebuilt constantly.
    const scheduleMirror = function () {
      if (!mirror || buildTimer || !mirrorDirty) {
        return;
      }
      if (!cursor.classList.contains("is-visible")) {
        return;
      }
      buildTimer = setTimeout(
        function () {
          buildTimer = 0;
          buildMirror();
          requestRender();
        },
        Math.max(16, 1000 - (Date.now() - lastBuild)),
      );
    };

    if (!cursor.classList.contains("is-liquid")) {
      cursor.classList.add("is-mirror");
      lens = document.createElement("div");
      lens.className = "glass-cursor-lens";
      mirror = document.createElement("div");
      mirror.className = "glass-cursor-mirror";
      lens.appendChild(mirror);
      drop.insertBefore(lens, drop.firstChild);

      observer = new MutationObserver(function (records) {
        const relevant = records.some(function (record) {
          return (
            !cursor.contains(record.target) &&
            !filterHost.contains(record.target)
          );
        });
        if (relevant) {
          mirrorDirty = true;
          scheduleMirror();
        }
      });
      observer.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["class", "src", "hidden", "open", "aria-expanded"],
      });
      window.addEventListener("resize", function () {
        mirrorDirty = true;
        scheduleMirror();
      });
      window.addEventListener(
        "scroll",
        function () {
          requestRender();
        },
        { passive: true },
      );
    }

    const interactiveSelector =
      'a, button, summary, label, select, [role="button"], [tabindex]:not([tabindex="-1"]), .btn, .carousel-link, .category-project-media';
    const textSelector =
      'input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, [contenteditable="true"]';

    let x = 0;
    let y = 0;
    let lastX = 0;
    let lastY = 0;
    let speed = 0;
    let angle = 0;
    let frame = 0;
    let lastScrollX = NaN;
    let lastScrollY = NaN;

    // Runs while the mouse is moving and for a moment after: the drop
    // stretches along its direction of travel and the ripple sloshes
    // harder the faster it goes, then both settle back to a calm bead.
    const render = function () {
      const dx = x - lastX;
      const dy = y - lastY;
      lastX = x;
      lastY = y;
      // Capped so re-entering the window doesn't register as a huge fling.
      const instant = Math.min(Math.hypot(dx, dy), 60);
      speed += (instant - speed) * 0.25;
      if (instant > 0.5) {
        angle = Math.atan2(dy, dx);
      }

      cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (mirror) {
        const scrollX = window.scrollX;
        const scrollY = window.scrollY;
        mirror.style.transform = `translate3d(${-(x + scrollX)}px, ${-(y + scrollY)}px, 0)`;
        if (scrollX !== lastScrollX || scrollY !== lastScrollY) {
          lastScrollX = scrollX;
          lastScrollY = scrollY;
          fixedCopies.forEach(function (fixed) {
            fixed.el.style.setProperty("top", `${fixed.top + scrollY}px`, "important");
            fixed.el.style.setProperty("left", `${fixed.left + scrollX}px`, "important");
          });
        }
      }
      if (!reduceMotion) {
        const stretch = 1 + Math.min(speed / 70, 0.32);
        drop.style.setProperty("--drop-stretch", stretch.toFixed(3));
        drop.style.setProperty("--drop-angle", `${angle}rad`);
        ripple.setAttribute(
          "scale",
          (0.07 + Math.min(speed / 400, 0.1)).toFixed(3),
        );
      }

      frame = speed > 0.05 ? requestAnimationFrame(render) : 0;
    };

    const requestRender = function () {
      if (!frame) {
        frame = requestAnimationFrame(render);
      }
    };

    document.addEventListener(
      "mousemove",
      function (event) {
        x = event.clientX;
        y = event.clientY;
        if (!cursor.classList.contains("is-visible")) {
          lastX = x;
          lastY = y;
        }
        if (!frame) {
          frame = requestAnimationFrame(render);
        }

        const target = event.target instanceof Element ? event.target : null;
        // Over text fields the native I-beam takes over; over iframes the
        // embedded page owns the pointer, so the bead steps aside.
        const hidden =
          !target || target.closest(textSelector) || target.closest("iframe");
        cursor.classList.toggle("is-visible", !hidden);
        scheduleMirror();
        cursor.classList.toggle(
          "is-hovering",
          Boolean(target && target.closest(interactiveSelector)),
        );
      },
      { passive: true },
    );

    document.addEventListener("mousedown", function () {
      cursor.classList.add("is-pressed");
    });
    document.addEventListener("mouseup", function () {
      cursor.classList.remove("is-pressed");
    });
    document.addEventListener("mouseout", function (event) {
      if (!event.relatedTarget) {
        cursor.classList.remove("is-visible", "is-pressed");
      }
    });
    window.addEventListener("blur", function () {
      cursor.classList.remove("is-visible", "is-pressed");
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
