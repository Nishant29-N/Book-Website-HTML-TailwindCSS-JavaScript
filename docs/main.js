document.addEventListener("DOMContentLoaded", () => {
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  const readStorage = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };

  const writeStorage = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage errors
    }
  };

  const toastContainer = document.getElementById("toast-container");
  function showToast(message, iconClass = "fa-solid fa-circle-check text-[#7C5CFF]") {
    if (!toastContainer) return;
    while (toastContainer.children.length >= 3) {
      toastContainer.firstElementChild?.remove();
    }
    const toast = document.createElement("div");
    toast.className = "toast-pill";
    toast.innerHTML = `<i class="${iconClass}"></i><span></span>`;
    toast.querySelector("span").textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add("is-leaving");
      setTimeout(() => toast.remove(), 240);
    }, 2400);
  }

  /* Theme Toggle (Defaults to Light like your portfolio) */
  const rootEl = document.documentElement;
  const themeToggleBtn = document.getElementById("theme-toggle-nav");
  const applyTheme = (theme) => {
    const isDark = theme === "dark";
    rootEl.setAttribute("data-theme", theme);
    themeToggleBtn?.classList.toggle("is-dark", isDark);
    themeToggleBtn?.setAttribute("aria-pressed", String(isDark));
    writeStorage("boundless_theme", theme);
  };
  applyTheme(readStorage("boundless_theme", "light"));
  themeToggleBtn?.addEventListener("click", () => {
    applyTheme(rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* Overlay Manager */
  const setOverlayOpen = (el, open) => {
    if (!el) return;
    el.classList.toggle("active", open);
    el.setAttribute("aria-hidden", String(!open));
    const anyOpen = Boolean(
      document.querySelector(".drawer-overlay.active, .modal-overlay.active")
    );
    document.body.style.overflow = anyOpen ? "hidden" : "";
  };
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document
      .querySelectorAll(".drawer-overlay.active, .modal-overlay.active")
      .forEach((el) => setOverlayOpen(el, false));
  });

  /* Custom Cursor */
  const dotEl = document.getElementById("cursor-dot");
  const ringEl = document.getElementById("cursor-ring");
  if (!prefersReducedMotion && dotEl && ringEl && window.matchMedia("(pointer: fine)").matches) {
    const pos = { x: -100, y: -100, rx: -100, ry: -100 };
    let hovering = false;
    window.addEventListener("mousemove", (e) => {
      pos.x = e.clientX;
      pos.y = e.clientY;
      dotEl.style.opacity = "1";
      ringEl.style.opacity = "1";
      hovering = Boolean(e.target.closest?.('a, button, input, [data-interactive="true"]'));
    }, { passive: true });
    document.addEventListener("mouseleave", () => {
      dotEl.style.opacity = "0";
      ringEl.style.opacity = "0";
    });
    const loop = () => {
      pos.rx += (pos.x - pos.rx) * 0.16;
      pos.ry += (pos.y - pos.ry) * 0.16;
      dotEl.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`;
      ringEl.style.transform = `translate3d(${pos.rx}px, ${pos.ry}px, 0) translate(-50%, -50%) scale(${hovering ? 1.55 : 1})`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* Magnetic Buttons */
  if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".magnetic-btn").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const rect = btn.getBoundingClientRect();
        btn.style.transform = `translate3d(${(e.clientX - rect.left - rect.width / 2) * 0.16}px, ${(e.clientY - rect.top - rect.height / 2) * 0.16}px, 0)`;
      });
      btn.addEventListener("mouseleave", () => { btn.style.transform = ""; });
    });
  }

  /* Subtle 3D Tilt Cards */
  if (!prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".tilt-card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(800px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg) translateY(-3px)`;
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }

  /* Hero Bundle Slider */
  const slider = document.getElementById("slider");
  const dots = document.querySelectorAll(".dot");
  if (slider && slider.children.length > 0) {
    let idx = 0;
    let timer = null;
    const total = slider.children.length;
    const show = (i) => {
      idx = (i + total) % total;
      slider.style.transform = `translateX(-${idx * 100}%)`;
      dots.forEach((d, n) => d.classList.toggle("is-active", n === idx));
    };
    const start = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => show(idx + 1), 3800);
    };
    dots.forEach((d, n) => d.addEventListener("click", () => { show(n); start(); }));
    document.getElementById("hero-prev")?.addEventListener("click", () => { show(idx - 1); start(); });
    document.getElementById("hero-next")?.addEventListener("click", () => { show(idx + 1); start(); });
    slider.closest(".hero-stage")?.addEventListener("mouseenter", () => clearInterval(timer));
    slider.closest(".hero-stage")?.addEventListener("mouseleave", start);
    show(0);
    start();
  }

  /* Books Filter, Search & Wishlist */
  const searchInput = document.getElementById("search-input");
  const mobileSearchInput = document.getElementById("mobile-search-input");
  const searchClear = document.getElementById("search-clear");
  const filterChips = document.querySelectorAll(".filter-chip");
  const bookCards = Array.from(document.querySelectorAll(".book-card"));
  const booksCount = document.getElementById("books-count");
  const booksEmpty = document.getElementById("books-empty");
  const wishlistCountEl = document.getElementById("wishlist-count");

  let activeFilter = "all";
  let searchQuery = "";
  const savedIds = new Set(Array.isArray(readStorage("boundless_wishlist", [])) ? readStorage("boundless_wishlist", []) : []);

  const syncWishlist = () => {
    bookCards.forEach((card) => {
      const saved = savedIds.has(card.dataset.id);
      const btn = card.querySelector(".wishlist-toggle-btn");
      const icon = btn?.querySelector("i");
      btn?.classList.toggle("is-saved", saved);
      icon?.classList.toggle("fa-solid", saved);
      icon?.classList.toggle("fa-regular", !saved);
    });
    if (wishlistCountEl) {
      wishlistCountEl.textContent = String(savedIds.size);
      wishlistCountEl.classList.toggle("hidden", savedIds.size === 0);
    }
  };

  const applyFilters = () => {
    const q = searchQuery.trim().toLowerCase();
    let visible = 0;
    bookCards.forEach((card) => {
      const title = (card.dataset.title || "").toLowerCase();
      const cat = (card.dataset.category || "").toLowerCase();
      const show =
        (activeFilter === "all" || (activeFilter === "saved" ? savedIds.has(card.dataset.id) : cat === activeFilter)) &&
        (!q || title.includes(q) || cat.includes(q));
      card.classList.toggle("hidden", !show);
      if (show) visible += 1;
    });
    if (booksCount) booksCount.textContent = `${visible} ${visible === 1 ? "title" : "titles"}`;
    booksEmpty?.classList.toggle("hidden", visible > 0);
    if (searchClear) {
      searchClear.classList.toggle("hidden", !q);
      searchClear.classList.toggle("flex", Boolean(q));
    }
  };

  const setChip = (val) => {
    activeFilter = val;
    filterChips.forEach((c) => c.classList.toggle("is-active", c.dataset.filter === val));
    applyFilters();
  };

  filterChips.forEach((c) => c.addEventListener("click", () => setChip(c.dataset.filter || "all")));
  searchInput?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (mobileSearchInput) mobileSearchInput.value = searchQuery;
    applyFilters();
  });
  mobileSearchInput?.addEventListener("input", (e) => {
    searchQuery = e.target.value;
    if (searchInput) searchInput.value = searchQuery;
    applyFilters();
  });
  searchClear?.addEventListener("click", () => {
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    if (mobileSearchInput) mobileSearchInput.value = "";
    applyFilters();
  });
  document.getElementById("reset-filters-btn")?.addEventListener("click", () => {
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    if (mobileSearchInput) mobileSearchInput.value = "";
    setChip("all");
  });

  document.querySelectorAll("[data-category-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setChip(btn.dataset.categoryJump || "all");
      document.getElementById("books")?.scrollIntoView({ behavior: "smooth" });
      showToast(`Showing ${btn.dataset.categoryLabel}`, "fa-solid fa-compass text-[#7C5CFF]");
    });
  });

  bookCards.forEach((card) => {
    card.querySelector(".wishlist-toggle-btn")?.addEventListener("click", () => {
      const id = card.dataset.id;
      if (savedIds.has(id)) {
        savedIds.delete(id);
        showToast("Removed from saved", "fa-regular fa-heart text-[var(--text-secondary)]");
      } else {
        savedIds.add(id);
        showToast("Saved to wishlist", "fa-solid fa-heart text-rose-400");
      }
      writeStorage("boundless_wishlist", Array.from(savedIds));
      syncWishlist();
      if (activeFilter === "saved") applyFilters();
    });
  });

  const openSaved = () => {
    setOverlayOpen(mobileNavContainer, false);
    setChip("saved");
    document.getElementById("books")?.scrollIntoView({ behavior: "smooth" });
  };
  document.getElementById("wishlist-btn")?.addEventListener("click", openSaved);
  document.getElementById("mobile-wishlist-btn")?.addEventListener("click", openSaved);

  syncWishlist();
  applyFilters();

  /* Cart Drawer */
  const FREE_SHIPPING = 499;
  const cartDrawer = document.getElementById("cart-drawer-container");
  const cartItemsEl = document.getElementById("cart-items");
  const cartCountEl = document.getElementById("cart-count");
  const cartSubtotalEl = document.getElementById("cart-subtotal");
  const cartSavingsEl = document.getElementById("cart-savings");
  const shippingTextEl = document.getElementById("shipping-text");
  const shippingBarFillEl = document.getElementById("shipping-bar-fill");
  let cart = Array.isArray(readStorage("boundless_cart", [])) ? readStorage("boundless_cart", []) : [];

  const updateQty = (id, delta) => {
    const idx = cart.findIndex((i) => i.id === id);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    writeStorage("boundless_cart", cart);
    renderCart();
  };

  const renderCart = () => {
    if (!cartItemsEl) return;
    cartItemsEl.innerHTML = "";
    let qtyTotal = 0, subtotal = 0, savings = 0;

    if (cart.length === 0) {
      cartItemsEl.innerHTML = `<div class="py-10 text-center text-xs text-[var(--text-secondary)]"><i class="fa-solid fa-bag-shopping mb-2 block text-xl opacity-50"></i>Your bag is empty</div>`;
    } else {
      cart.forEach((item) => {
        qtyTotal += item.qty;
        subtotal += item.price * item.qty;
        savings += Math.max(0, item.mrp - item.price) * item.qty;
        const row = document.createElement("div");
        row.className = "flex items-center gap-2.5 rounded-xl border border-[var(--surface-border)] bg-[var(--bg-secondary)] p-2";
        row.innerHTML = `
          <img src="${item.image}" alt="" class="h-14 w-10 shrink-0 rounded-md object-cover" />
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs font-bold text-[var(--text-primary)]"></p>
            <p class="font-mono text-[10px] text-[var(--accent-primary)]">₹${item.price}</p>
            <div class="mt-1 flex items-center gap-1.5">
              <button type="button" data-act="dec" class="icon-circle flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[10px]">−</button>
              <span class="w-4 text-center font-mono text-[10px]">${item.qty}</span>
              <button type="button" data-act="inc" class="icon-circle flex h-5 w-5 cursor-pointer items-center justify-center rounded-full text-[10px]">+</button>
            </div>
          </div>
          <button type="button" data-act="del" class="cursor-pointer p-1 text-[11px] text-[var(--text-secondary)] hover:text-rose-400"><i class="fa-solid fa-trash-can"></i></button>
        `;
        row.querySelector("p").textContent = item.title;
        row.querySelector('[data-act="dec"]').addEventListener("click", () => updateQty(item.id, -1));
        row.querySelector('[data-act="inc"]').addEventListener("click", () => updateQty(item.id, 1));
        row.querySelector('[data-act="del"]').addEventListener("click", () => {
          cart = cart.filter((c) => c.id !== item.id);
          writeStorage("boundless_cart", cart);
          renderCart();
        });
        cartItemsEl.appendChild(row);
      });
    }

    if (cartCountEl) {
      cartCountEl.textContent = String(qtyTotal);
      cartCountEl.classList.toggle("hidden", qtyTotal === 0);
    }
    if (cartSubtotalEl) cartSubtotalEl.textContent = `₹${subtotal}`;
    if (cartSavingsEl) cartSavingsEl.textContent = `₹${savings}`;
    if (shippingBarFillEl && shippingTextEl) {
      shippingBarFillEl.style.width = `${Math.min(100, (subtotal / FREE_SHIPPING) * 100)}%`;
      shippingTextEl.textContent =
        subtotal >= FREE_SHIPPING ? "Free delivery unlocked!" : `Add ₹${FREE_SHIPPING - subtotal} more for free delivery`;
    }
  };

  document.querySelectorAll(".add-to-cart-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".book-card");
      if (!card) return;
      const existing = cart.find((i) => i.id === card.dataset.id);
      if (existing) existing.qty += 1;
      else cart.push({
        id: card.dataset.id,
        title: card.dataset.title || "Book",
        price: Number(card.dataset.price || 199),
        mrp: Number(card.dataset.mrp || 249),
        image: card.dataset.image || "",
        qty: 1,
      });
      writeStorage("boundless_cart", cart);
      renderCart();
      showToast(`Added "${card.dataset.title}"`, "fa-solid fa-bag-shopping text-[#7C5CFF]");
    });
  });

  document.getElementById("cart-btn")?.addEventListener("click", () => setOverlayOpen(cartDrawer, true));
  document.getElementById("cart-close-btn")?.addEventListener("click", () => setOverlayOpen(cartDrawer, false));
  cartDrawer?.addEventListener("click", (e) => { if (e.target === cartDrawer) setOverlayOpen(cartDrawer, false); });
  document.getElementById("cart-clear-btn")?.addEventListener("click", () => {
    cart = [];
    writeStorage("boundless_cart", cart);
    renderCart();
    showToast("Bag cleared");
  });
  document.getElementById("cart-checkout-btn")?.addEventListener("click", () => {
    showToast(cart.length ? "Checkout demo ready!" : "Add a book first!");
  });
  renderCart();

  /* Mobile Nav */
  const mobileNavContainer = document.getElementById("mobile-nav-container");
  document.getElementById("nav-btn")?.addEventListener("click", () => setOverlayOpen(mobileNavContainer, true));
  document.getElementById("nav-close-btn")?.addEventListener("click", () => setOverlayOpen(mobileNavContainer, false));
  mobileNavContainer?.addEventListener("click", (e) => { if (e.target === mobileNavContainer) setOverlayOpen(mobileNavContainer, false); });
  document.querySelectorAll(".mobile-nav-link").forEach((l) => l.addEventListener("click", () => setOverlayOpen(mobileNavContainer, false)));

  /* Auth Modal */
  const loginModal = document.getElementById("login-modal");
  const authTabs = document.querySelectorAll(".auth-tab");
  const authName = document.getElementById("auth-name");
  const authTitle = document.getElementById("auth-title");
  const authSubmit = document.getElementById("auth-submit-btn");
  let authMode = "signin";

  const setAuthMode = (mode) => {
    authMode = mode;
    authTabs.forEach((t) => t.classList.toggle("is-active", t.dataset.mode === mode));
    authName?.classList.toggle("hidden", mode !== "signup");
    if (authTitle) authTitle.textContent = mode === "signup" ? "Create Account" : "Welcome Back";
    if (authSubmit) authSubmit.textContent = mode === "signup" ? "Sign Up" : "Sign In";
  };

  document.getElementById("login-btn")?.addEventListener("click", () => { setAuthMode("signin"); setOverlayOpen(loginModal, true); });
  document.getElementById("mobile-login-btn")?.addEventListener("click", () => { setOverlayOpen(mobileNavContainer, false); setAuthMode("signin"); setOverlayOpen(loginModal, true); });
  document.getElementById("close-login-btn")?.addEventListener("click", () => setOverlayOpen(loginModal, false));
  loginModal?.addEventListener("click", (e) => { if (e.target === loginModal) setOverlayOpen(loginModal, false); });
  authTabs.forEach((t) => t.addEventListener("click", () => setAuthMode(t.dataset.mode || "signin")));
  document.getElementById("auth-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    showToast(authMode === "signup" ? "Account created (demo)" : "Signed in (demo)", "fa-solid fa-circle-check text-emerald-400");
    e.target.reset();
    setOverlayOpen(loginModal, false);
  });

  /* Quick-View Modal */
  const qvModal = document.getElementById("quick-view-modal");
  const qvWishBtn = document.getElementById("qv-wish-btn");
  const descriptions = {
    "book-1": "A gentle reflection on embracing solitude and building quiet confidence.",
    "book-2": "A candid take on cutting noise and focusing only on what truly matters.",
    "book-3": "Notes on building original startups and thinking differently about progress.",
    "book-4": "An emotional romance exploring tension, vulnerability, and second chances.",
    "book-5": "A focused playbook for beating procrastination first thing each morning.",
    "book-6": "An introduction to persuasion cues and everyday behavioral psychology.",
    "book-7": "Actionable habits for sustaining drive and turning goals into momentum.",
    "book-8": "Frameworks for reshaping limiting assumptions for long-term growth.",
    "book-9": "How small shifts in perspective reshape resilience and opportunity.",
    "book-10": "A practical system for building small habits that compound daily.",
    "book-11": "Reflective prose on heartbreak, closure, and finding clarity afterward.",
    "book-12": "Hardcover edition packed with exercises for lasting discipline.",
  };
  let activeCard = null;
  const syncQvHeart = (card) => {
    const saved = Boolean(card?.querySelector(".wishlist-toggle-btn.is-saved"));
    qvWishBtn?.classList.toggle("is-saved", saved);
    qvWishBtn?.querySelector("i")?.classList.toggle("fa-solid", saved);
    qvWishBtn?.querySelector("i")?.classList.toggle("fa-regular", !saved);
  };

  bookCards.forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest("button, a")) return;
      activeCard = card;
      document.getElementById("qv-img").src = card.dataset.image || "";
      document.getElementById("qv-category").textContent = (card.dataset.category || "").replace("-", " ");
      document.getElementById("qv-title").textContent = card.dataset.title || "";
      document.getElementById("qv-rating").textContent = card.dataset.rating || "4.5";
      document.getElementById("qv-desc").textContent = descriptions[card.dataset.id] || "Curated bestseller edition.";
      document.getElementById("qv-price").textContent = `₹${card.dataset.price || 199}`;
      document.getElementById("qv-mrp").textContent = `₹${card.dataset.mrp || 249}`;
      document.getElementById("qv-save").textContent = "-20%";
      syncQvHeart(card);
      setOverlayOpen(qvModal, true);
    });
  });
  document.getElementById("qv-add-btn")?.addEventListener("click", () => activeCard?.querySelector(".add-to-cart-btn")?.click());
  qvWishBtn?.addEventListener("click", () => { if (!activeCard) return; activeCard.querySelector(".wishlist-toggle-btn")?.click(); syncQvHeart(activeCard); });
  document.getElementById("qv-close-btn")?.addEventListener("click", () => setOverlayOpen(qvModal, false));
  qvModal?.addEventListener("click", (e) => { if (e.target === qvModal) setOverlayOpen(qvModal, false); });

  /* Order Track, Newsletter & Back to Top */
  document.getElementById("order-track-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const code = (document.getElementById("order-id-input")?.value || "").trim().toUpperCase() || "BR-2026-841";
    document.getElementById("order-display-id").textContent = code;
    document.getElementById("order-track-result")?.classList.remove("hidden");
    showToast(`Status loaded for ${code}`);
  });
  document.getElementById("newsletter-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    showToast("Subscribed! Weekly picks incoming.", "fa-solid fa-envelope-circle-check text-emerald-400");
    e.target.reset();
  });
  document.getElementById("back-to-top")?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" }));

  /* Scroll-Spy Active Nav Pill */
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const sections = navLinks.map((l) => document.querySelector(l.getAttribute("href"))).filter(Boolean);
  const updateSpy = () => {
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
    let current = sections[0]?.id || "home";
    if (atBottom && sections.length) current = sections[sections.length - 1].id;
    else sections.forEach((s) => { if (s.getBoundingClientRect().top <= 170) current = s.id; });
    navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${current}`));
  };
  window.addEventListener("scroll", updateSpy, { passive: true });
  updateSpy();

  /* Scroll Reveal */
  const fadeEls = document.querySelectorAll(".fade-in");
  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entries, o) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("show");
          o.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });
    fadeEls.forEach((el) => obs.observe(el));
  } else {
    fadeEls.forEach((el) => el.classList.add("show"));
  }
});
