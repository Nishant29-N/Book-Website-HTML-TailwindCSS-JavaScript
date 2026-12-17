document.addEventListener("DOMContentLoaded", () => {
  /* ------------------------------
   * Helpers & Safe Storage
   ------------------------------- */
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
      // Ignore storage quota or privacy restrictions
    }
  };

  const toastContainer = document.getElementById("toast-container");

  function showToast(
    message,
    iconClass = "fa-solid fa-circle-check text-sky-300"
  ) {
    if (!toastContainer) return;

    while (toastContainer.children.length >= 3) {
      toastContainer.firstElementChild?.remove();
    }

    const toast = document.createElement("div");
    toast.className = "glass-toast";

    const icon = document.createElement("i");
    icon.className = iconClass;

    const text = document.createElement("span");
    text.textContent = message;

    toast.append(icon, text);
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("is-leaving");
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  /* ------------------------------
   * Shared Overlay Manager (Drawers & Modals)
   ------------------------------- */
  const setOverlayOpen = (el, open) => {
    if (!el) return;
    el.classList.toggle("active", open);
    el.setAttribute("aria-hidden", String(!open));
    const anyOpen = Boolean(
      document.querySelector(
        ".drawer-overlay.active, .login-form-container.active"
      )
    );
    document.body.style.overflow = anyOpen ? "hidden" : "";
  };

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document
      .querySelectorAll(
        ".drawer-overlay.active, .login-form-container.active"
      )
      .forEach((el) => setOverlayOpen(el, false));
  });

  /* ------------------------------
   * Sticky Glass Navbar Scroll State
   ------------------------------- */
  const navbar = document.getElementById("navbar");
  const syncNavbarState = () => {
    navbar?.classList.toggle("scrolled", window.scrollY > 24);
  };
  window.addEventListener("scroll", syncNavbarState, { passive: true });
  syncNavbarState();

  /* ------------------------------
   * Hero Carousel
   ------------------------------- */
  const slider = document.getElementById("slider");
  const dots = document.querySelectorAll(".dot");
  const heroPrev = document.getElementById("hero-prev");
  const heroNext = document.getElementById("hero-next");

  if (slider && slider.children.length > 0) {
    let heroIndex = 0;
    let heroTimer = null;
    const slideCount = slider.children.length;

    const showHeroSlide = (index) => {
      heroIndex = (index + slideCount) % slideCount;
      slider.style.transform = `translateX(-${heroIndex * 100}%)`;
      dots.forEach((dot, idx) => {
        dot.classList.toggle("is-active", idx === heroIndex);
      });
    };

    const stopHeroAuto = () => {
      if (heroTimer) clearInterval(heroTimer);
      heroTimer = null;
    };

    const startHeroAuto = () => {
      stopHeroAuto();
      heroTimer = setInterval(() => showHeroSlide(heroIndex + 1), 3800);
    };

    dots.forEach((dot, idx) => {
      dot.addEventListener("click", () => {
        showHeroSlide(idx);
        startHeroAuto();
      });
    });

    heroPrev?.addEventListener("click", () => {
      showHeroSlide(heroIndex - 1);
      startHeroAuto();
    });

    heroNext?.addEventListener("click", () => {
      showHeroSlide(heroIndex + 1);
      startHeroAuto();
    });

    const showcase = slider.closest(".glass-showcase");
    showcase?.addEventListener("mouseenter", stopHeroAuto);
    showcase?.addEventListener("mouseleave", startHeroAuto);

    showHeroSlide(0);
    startHeroAuto();
  }

  /* ------------------------------
   * Infinite Categories Carousel
   ------------------------------- */
  const cardSlider = document.getElementById("cardSlider");
  const prevBtn = document.getElementById("prev");
  const nextBtn = document.getElementById("next");

  if (cardSlider && cardSlider.children.length > 3) {
    const visibleCards = 3;
    const originalCount = cardSlider.children.length;
    let currentIndex = 0;
    let isSliding = false;
    let autoSlideInterval = null;
    let slideFallback = null;

    // Clone first 3 slides for seamless wrap
    for (let i = 0; i < visibleCards; i++) {
      const clone = cardSlider.children[i].cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      cardSlider.appendChild(clone);
    }

    const getCardWidth = () => {
      const first = cardSlider.children[0];
      return first ? first.getBoundingClientRect().width : 0;
    };

    const applySlidePosition = (animate = true) => {
      const width = getCardWidth();
      if (width === 0) return; // Hidden on mobile
      cardSlider.style.transition = animate
        ? "transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)"
        : "none";
      cardSlider.style.transform = `translateX(-${currentIndex * width}px)`;
    };

    const bindSlideEnd = (callback) => {
      const done = () => {
        if (slideFallback) {
          clearTimeout(slideFallback);
          slideFallback = null;
        }
        callback();
      };
      cardSlider.addEventListener("transitionend", done, { once: true });
      slideFallback = setTimeout(done, 620); // Fallback if tab is backgrounded
    };

    const goNext = () => {
      if (isSliding || getCardWidth() === 0) return;
      isSliding = true;
      currentIndex += 1;
      applySlidePosition(true);

      bindSlideEnd(() => {
        if (currentIndex >= originalCount) {
          currentIndex = 0;
          applySlidePosition(false);
        }
        isSliding = false;
      });
    };

    const goPrev = () => {
      if (isSliding || getCardWidth() === 0) return;
      isSliding = true;

      if (currentIndex <= 0) {
        currentIndex = originalCount;
        applySlidePosition(false);
        // Force layout reflow before animating backward
        void cardSlider.offsetWidth;
      }

      currentIndex -= 1;
      applySlidePosition(true);

      bindSlideEnd(() => {
        isSliding = false;
      });
    };

    const stopAutoSlide = () => {
      if (autoSlideInterval) clearInterval(autoSlideInterval);
      autoSlideInterval = null;
    };

    const startAutoSlide = () => {
      stopAutoSlide();
      autoSlideInterval = setInterval(goNext, 3500);
    };

    nextBtn?.addEventListener("click", () => {
      goNext();
      startAutoSlide();
    });

    prevBtn?.addEventListener("click", () => {
      goPrev();
      startAutoSlide();
    });

    cardSlider.addEventListener("mouseenter", stopAutoSlide);
    cardSlider.addEventListener("mouseleave", startAutoSlide);
    window.addEventListener("resize", () => applySlidePosition(false));

    applySlidePosition(false);
    startAutoSlide();
  }

  /* ------------------------------
   * Dynamic Cursor Glass Spotlight
   * (Runs after carousel cloning so clones glow too)
   ------------------------------- */
  document.querySelectorAll(".spotlight-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
      card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
    });
  });

  /* ------------------------------
   * Books Filtering, Live Search & Wishlist
   ------------------------------- */
  const searchInput = document.getElementById("search-input");
  const mobileSearchInput = document.getElementById("mobile-search-input");
  const searchClear = document.getElementById("search-clear");
  const filterChips = document.querySelectorAll(".filter-chip");
  const bookCards = Array.from(document.querySelectorAll(".book-card"));
  const booksCount = document.getElementById("books-count");
  const booksEmpty = document.getElementById("books-empty");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");
  const wishlistBtn = document.getElementById("wishlist-btn");
  const wishlistCountEl = document.getElementById("wishlist-count");

  let activeFilter = "all";
  let searchQuery = "";
  const storedWishlist = readStorage("boundless_wishlist", []);
  const savedIds = new Set(Array.isArray(storedWishlist) ? storedWishlist : []);

  const syncWishlistUI = () => {
    bookCards.forEach((card) => {
      const id = card.dataset.id;
      const btn = card.querySelector(".wishlist-toggle-btn");
      const icon = btn?.querySelector("i");
      const isSaved = savedIds.has(id);
      btn?.classList.toggle("is-saved", isSaved);
      if (icon) {
        icon.classList.toggle("fa-solid", isSaved);
        icon.classList.toggle("fa-regular", !isSaved);
      }
    });

    if (wishlistCountEl) {
      wishlistCountEl.textContent = String(savedIds.size);
      wishlistCountEl.classList.toggle("hidden", savedIds.size === 0);
    }
  };

  const applyBookFilters = () => {
    const query = searchQuery.trim().toLowerCase();
    let visible = 0;

    bookCards.forEach((card) => {
      const title = (card.dataset.title || "").toLowerCase();
      const category = (card.dataset.category || "").toLowerCase();
      const id = card.dataset.id;

      const matchesCategory =
        activeFilter === "all"
          ? true
          : activeFilter === "saved"
          ? savedIds.has(id)
          : category === activeFilter;

      const matchesSearch =
        !query || title.includes(query) || category.includes(query);

      const show = matchesCategory && matchesSearch;
      card.classList.toggle("hidden", !show);
      if (show) visible += 1;
    });

    if (booksCount) {
      booksCount.textContent = `${visible} ${visible === 1 ? "title" : "titles"}`;
    }
    booksEmpty?.classList.toggle("hidden", visible > 0);

    if (searchClear) {
      searchClear.classList.toggle("hidden", !query);
      searchClear.classList.toggle("flex", Boolean(query));
    }
  };

  const setActiveChip = (filterValue) => {
    activeFilter = filterValue;
    filterChips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.filter === filterValue);
    });
    applyBookFilters();
  };

  filterChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      setActiveChip(chip.dataset.filter || "all");
    });
  });

  const handleSearch = (val, source) => {
    searchQuery = val;
    if (source === "desktop" && mobileSearchInput) {
      mobileSearchInput.value = val;
    } else if (source === "mobile" && searchInput) {
      searchInput.value = val;
    }
    applyBookFilters();
  };

  searchInput?.addEventListener("input", (e) =>
    handleSearch(e.target.value, "desktop")
  );
  mobileSearchInput?.addEventListener("input", (e) =>
    handleSearch(e.target.value, "mobile")
  );

  searchClear?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    if (mobileSearchInput) mobileSearchInput.value = "";
    searchQuery = "";
    applyBookFilters();
    searchInput?.focus();
  });

  resetFiltersBtn?.addEventListener("click", () => {
    searchQuery = "";
    if (searchInput) searchInput.value = "";
    if (mobileSearchInput) mobileSearchInput.value = "";
    setActiveChip("all");
  });

  bookCards.forEach((card) => {
    const btn = card.querySelector(".wishlist-toggle-btn");
    btn?.addEventListener("click", () => {
      const id = card.dataset.id;
      const title = card.dataset.title || "Book";
      if (savedIds.has(id)) {
        savedIds.delete(id);
        showToast(
          `Removed "${title}" from saved`,
          "fa-regular fa-heart text-slate-300"
        );
      } else {
        savedIds.add(id);
        showToast(
          `Saved "${title}" to wishlist`,
          "fa-solid fa-heart text-rose-400"
        );
      }
      writeStorage("boundless_wishlist", Array.from(savedIds));
      syncWishlistUI();
      if (activeFilter === "saved") applyBookFilters();
    });
  });

  wishlistBtn?.addEventListener("click", () => {
    setActiveChip("saved");
    document.getElementById("books")?.scrollIntoView({ behavior: "smooth" });
    if (savedIds.size === 0) {
      showToast(
        "No saved books yet — tap a heart to bookmark",
        "fa-regular fa-heart text-sky-300"
      );
    }
  });

  // Category "View Now" jumps (delegated to cover cloned slides)
  document.getElementById("categories")?.addEventListener("click", (e) => {
    const jumpBtn = e.target.closest("[data-category-jump]");
    if (!jumpBtn) return;
    const target = jumpBtn.dataset.categoryJump || "all";
    const label = jumpBtn.dataset.categoryLabel || "Featured";
    setActiveChip(target);
    document.getElementById("books")?.scrollIntoView({ behavior: "smooth" });
    showToast(
      target === "all"
        ? `Showing featured picks for ${label}`
        : `Filtered by ${label}`,
      "fa-solid fa-compass text-sky-300"
    );
  });

  syncWishlistUI();
  applyBookFilters();

  /* ------------------------------
   * Slide-Over Glass Cart Drawer + Free-Shipping Meter
   ------------------------------- */
  const FREE_SHIPPING_THRESHOLD = 499;
  const cartDrawerContainer = document.getElementById("cart-drawer-container");
  const cartDrawerEl = document.getElementById("cart-drawer");
  const cartBtn = document.getElementById("cart-btn");
  const cartCloseBtn = document.getElementById("cart-close-btn");
  const cartItemsEl = document.getElementById("cart-items");
  const cartCountEl = document.getElementById("cart-count");
  const cartSubtotalEl = document.getElementById("cart-subtotal");
  const cartSavingsEl = document.getElementById("cart-savings");
  const cartClearBtn = document.getElementById("cart-clear-btn");
  const cartCheckoutBtn = document.getElementById("cart-checkout-btn");

  let shippingTextEl = null;
  let shippingBarFillEl = null;

  if (cartDrawerEl && cartItemsEl) {
    const shippingBox = document.createElement("div");
    shippingBox.className = "glass-stat rounded-2xl p-3 mt-3";

    shippingTextEl = document.createElement("p");
    shippingTextEl.className = "text-xs text-slate-200 mb-2";

    const barTrack = document.createElement("div");
    barTrack.className = "h-1.5 w-full rounded-full bg-white/10 overflow-hidden";

    shippingBarFillEl = document.createElement("div");
    shippingBarFillEl.className =
      "h-full rounded-full bg-gradient-to-r from-sky-400 to-indigo-400 transition-all duration-500";
    shippingBarFillEl.style.width = "0%";

    barTrack.appendChild(shippingBarFillEl);
    shippingBox.append(shippingTextEl, barTrack);
    cartDrawerEl.insertBefore(shippingBox, cartItemsEl);
  }

  const updateShippingBar = (subtotal) => {
    if (!shippingTextEl || !shippingBarFillEl) return;
    const pct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
    shippingBarFillEl.style.width = `${pct}%`;

    if (subtotal >= FREE_SHIPPING_THRESHOLD) {
      shippingTextEl.textContent = "Free express delivery unlocked!";
      shippingBarFillEl.classList.add("from-emerald-400", "to-sky-400");
      shippingBarFillEl.classList.remove("from-sky-400", "to-indigo-400");
    } else {
      const remaining = FREE_SHIPPING_THRESHOLD - subtotal;
      shippingTextEl.textContent = `Add ₹${remaining} more for free express delivery`;
      shippingBarFillEl.classList.add("from-sky-400", "to-indigo-400");
      shippingBarFillEl.classList.remove("from-emerald-400", "to-sky-400");
    }
  };

  const storedCart = readStorage("boundless_cart", []);
  let cart = Array.isArray(storedCart) ? storedCart : [];

  const updateCartQty = (id, delta) => {
    const idx = cart.findIndex((item) => item.id === id);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      cart.splice(idx, 1);
    }
    writeStorage("boundless_cart", cart);
    renderCart();
  };

  const renderCart = () => {
    if (!cartItemsEl) return;
    cartItemsEl.innerHTML = "";

    let totalQty = 0;
    let subtotal = 0;
    let savings = 0;

    if (cart.length === 0) {
      const empty = document.createElement("div");
      empty.className = "py-14 text-center text-slate-300/80";
      empty.innerHTML = `
        <i class="fa-solid fa-bag-shopping text-3xl text-slate-400/70 mb-3 block"></i>
        <p class="font-semibold text-white">Your bag is empty</p>
        <p class="text-xs mt-1">Add a few titles to get started.</p>
      `;
      cartItemsEl.appendChild(empty);
    } else {
      cart.forEach((item) => {
        totalQty += item.qty;
        subtotal += item.price * item.qty;
        savings += Math.max(0, item.mrp - item.price) * item.qty;

        const row = document.createElement("div");
        row.className = "glass-stat rounded-2xl p-3 flex items-center gap-3";

        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.title;
        img.className = "w-14 h-20 rounded-lg object-cover shrink-0";

        const info = document.createElement("div");
        info.className = "flex-1 min-w-0";

        const titleEl = document.createElement("p");
        titleEl.className = "text-sm font-semibold text-white truncate";
        titleEl.textContent = item.title;

        const priceEl = document.createElement("p");
        priceEl.className = "text-xs text-sky-300 font-semibold mt-0.5";
        priceEl.textContent = `₹${item.price}`;

        const controls = document.createElement("div");
        controls.className = "flex items-center gap-2 mt-2";

        const minusBtn = document.createElement("button");
        minusBtn.type = "button";
        minusBtn.className =
          "glass-icon-btn w-6 h-6 rounded-full text-[11px] flex items-center justify-center cursor-pointer";
        minusBtn.textContent = "−";
        minusBtn.addEventListener("click", () => updateCartQty(item.id, -1));

        const qtySpan = document.createElement("span");
        qtySpan.className = "text-xs font-semibold w-5 text-center text-white";
        qtySpan.textContent = String(item.qty);

        const plusBtn = document.createElement("button");
        plusBtn.type = "button";
        plusBtn.className =
          "glass-icon-btn w-6 h-6 rounded-full text-[11px] flex items-center justify-center cursor-pointer";
        plusBtn.textContent = "+";
        plusBtn.addEventListener("click", () => updateCartQty(item.id, 1));

        controls.append(minusBtn, qtySpan, plusBtn);
        info.append(titleEl, priceEl, controls);

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.setAttribute("aria-label", `Remove ${item.title}`);
        removeBtn.className =
          "text-slate-400 hover:text-rose-300 text-xs p-1.5 cursor-pointer transition";
        removeBtn.innerHTML = `<i class="fa-solid fa-trash-can"></i>`;
        removeBtn.addEventListener("click", () => {
          cart = cart.filter((c) => c.id !== item.id);
          writeStorage("boundless_cart", cart);
          renderCart();
        });

        row.append(img, info, removeBtn);
        cartItemsEl.appendChild(row);
      });
    }

    if (cartCountEl) {
      cartCountEl.textContent = String(totalQty);
      cartCountEl.classList.toggle("hidden", totalQty === 0);
    }
    if (cartSubtotalEl) cartSubtotalEl.textContent = `₹${subtotal}`;
    if (cartSavingsEl) cartSavingsEl.textContent = `₹${savings}`;
    updateShippingBar(subtotal);
  };

  document.querySelectorAll(".add-to-cart-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const card = btn.closest(".book-card");
      if (!card) return;
      const id = card.dataset.id;
      const existing = cart.find((item) => item.id === id);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.push({
          id,
          title: card.dataset.title || "Book",
          price: Number(card.dataset.price || 199),
          mrp: Number(card.dataset.mrp || 249),
          image: card.dataset.image || "",
          qty: 1,
        });
      }
      writeStorage("boundless_cart", cart);
      renderCart();
      showToast(
        `Added "${card.dataset.title}" to bag`,
        "fa-solid fa-bag-shopping text-sky-300"
      );
    });
  });

  cartBtn?.addEventListener("click", () =>
    setOverlayOpen(cartDrawerContainer, true)
  );
  cartCloseBtn?.addEventListener("click", () =>
    setOverlayOpen(cartDrawerContainer, false)
  );
  cartDrawerContainer?.addEventListener("click", (e) => {
    if (e.target === cartDrawerContainer) {
      setOverlayOpen(cartDrawerContainer, false);
    }
  });

  cartClearBtn?.addEventListener("click", () => {
    if (cart.length === 0) return;
    cart = [];
    writeStorage("boundless_cart", cart);
    renderCart();
    showToast("Bag cleared", "fa-solid fa-trash-can text-slate-300");
  });

  cartCheckoutBtn?.addEventListener("click", () => {
    if (cart.length === 0) {
      showToast(
        "Add a book before checking out",
        "fa-solid fa-circle-info text-amber-300"
      );
      return;
    }
    showToast(
      "Checkout demo ready — connect a payment gateway!",
      "fa-solid fa-circle-check text-emerald-300"
    );
  });

  renderCart();

  /* ------------------------------
   * Mobile Navigation Drawer
   ------------------------------- */
  const mobileNavContainer = document.getElementById("mobile-nav-container");
  const navBtn = document.getElementById("nav-btn");
  const navCloseBtn = document.getElementById("nav-close-btn");

  navBtn?.addEventListener("click", () =>
    setOverlayOpen(mobileNavContainer, true)
  );
  navCloseBtn?.addEventListener("click", () =>
    setOverlayOpen(mobileNavContainer, false)
  );
  mobileNavContainer?.addEventListener("click", (e) => {
    if (e.target === mobileNavContainer) {
      setOverlayOpen(mobileNavContainer, false);
    }
  });
  document.querySelectorAll(".mobile-nav-link").forEach((link) => {
    link.addEventListener("click", () =>
      setOverlayOpen(mobileNavContainer, false)
    );
  });

  /* ------------------------------
   * Glass Auth Modal (Sign In / Sign Up / Reset)
   ------------------------------- */
  const loginModal = document.getElementById("login-modal");
  const loginBtn = document.getElementById("login-btn");
  const closeLoginBtn = document.getElementById("close-login-btn");
  const authTabs = document.querySelectorAll(".auth-tab");
  const authTitle = document.getElementById("auth-title");
  const authSubtitle = document.getElementById("auth-subtitle");
  const authNameGroup = document.getElementById("auth-name-group");
  const authPasswordGroup = document.getElementById("auth-password-group");
  const authPasswordInput = document.getElementById("auth-password");
  const authRememberGroup = document.getElementById("auth-remember-group");
  const authSubmitBtn = document.getElementById("auth-submit-btn");
  const forgotPasswordBtn = document.getElementById("forgot-password-btn");
  const togglePasswordBtn = document.getElementById("toggle-password");
  const authForm = document.getElementById("auth-form");

  let authMode = "signin";

  const setAuthMode = (mode) => {
    authMode = mode;
    authTabs.forEach((tab) => {
      tab.classList.toggle("is-active", tab.dataset.mode === mode);
    });

    if (mode === "signin") {
      if (authTitle) authTitle.textContent = "Welcome Back";
      if (authSubtitle) {
        authSubtitle.textContent = "Sign in to sync your saved shelf and orders.";
      }
      authNameGroup?.classList.add("hidden");
      authNameGroup?.classList.remove("flex");
      authPasswordGroup?.classList.remove("hidden");
      if (authPasswordInput) authPasswordInput.required = true;
      authRememberGroup?.classList.remove("hidden");
      if (authSubmitBtn) authSubmitBtn.textContent = "Sign In";
    } else if (mode === "signup") {
      if (authTitle) authTitle.textContent = "Join Boundless Reads";
      if (authSubtitle) {
        authSubtitle.textContent = "Create an account to bookmark favorites.";
      }
      authNameGroup?.classList.remove("hidden");
      authNameGroup?.classList.add("flex");
      authPasswordGroup?.classList.remove("hidden");
      if (authPasswordInput) authPasswordInput.required = true;
      authRememberGroup?.classList.add("hidden");
      if (authSubmitBtn) authSubmitBtn.textContent = "Create Account";
    } else {
      if (authTitle) authTitle.textContent = "Reset Password";
      if (authSubtitle) {
        authSubtitle.textContent =
          "Enter your email and we will send a reset link.";
      }
      authNameGroup?.classList.add("hidden");
      authNameGroup?.classList.remove("flex");
      authPasswordGroup?.classList.add("hidden");
      if (authPasswordInput) authPasswordInput.required = false;
      authRememberGroup?.classList.add("hidden");
      if (authSubmitBtn) authSubmitBtn.textContent = "Send Reset Link";
    }
  };

  loginBtn?.addEventListener("click", () => {
    setAuthMode("signin");
    setOverlayOpen(loginModal, true);
  });
  closeLoginBtn?.addEventListener("click", () =>
    setOverlayOpen(loginModal, false)
  );
  loginModal?.addEventListener("click", (e) => {
    if (e.target === loginModal) setOverlayOpen(loginModal, false);
  });

  authTabs.forEach((tab) => {
    tab.addEventListener("click", () =>
      setAuthMode(tab.dataset.mode || "signin")
    );
  });
  forgotPasswordBtn?.addEventListener("click", () => setAuthMode("reset"));

  togglePasswordBtn?.addEventListener("click", () => {
    if (!authPasswordInput) return;
    const isHidden = authPasswordInput.type === "password";
    authPasswordInput.type = isHidden ? "text" : "password";
    togglePasswordBtn.innerHTML = isHidden
      ? `<i class="fa-regular fa-eye-slash"></i>`
      : `<i class="fa-regular fa-eye"></i>`;
  });

  authForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const message =
      authMode === "signin"
        ? "Signed in (demo mode)"
        : authMode === "signup"
        ? "Account created (demo mode)"
        : "Password reset link sent (demo mode)";
    showToast(message, "fa-solid fa-circle-check text-emerald-300");
    authForm.reset();
    if (authPasswordInput) authPasswordInput.type = "password";
    if (togglePasswordBtn) {
      togglePasswordBtn.innerHTML = `<i class="fa-regular fa-eye"></i>`;
    }
    setOverlayOpen(loginModal, false);
  });

  /* ------------------------------
   * Book Quick-View Glass Modal
   ------------------------------- */
  const bookDescriptions = {
    "book-1":
      "A gentle reflection on embracing solitude, building self-trust, and finding quiet confidence in your own company.",
    "book-2":
      "A candid, counterintuitive take on cutting through noise and choosing only what genuinely deserves your energy.",
    "book-3":
      "Notes on building original companies, spotting untapped ideas, and thinking differently about progress.",
    "book-4":
      "An emotional romance exploring tension, vulnerability, and the quiet pull between two guarded hearts.",
    "book-5":
      "A focused playbook for beating procrastination by tackling your highest-impact task first each morning.",
    "book-6":
      "An accessible introduction to persuasion, body language cues, and recognizing everyday psychological tactics.",
    "book-7":
      "Actionable habits for sustaining drive, resetting focus, and turning scattered goals into daily momentum.",
    "book-8":
      "Frameworks for reshaping limiting assumptions and aligning your mindset with long-term personal growth.",
    "book-9":
      "How small shifts in perspective and daily language can reshape relationships, resilience, and opportunity.",
    "book-10":
      "A practical system for building small, repeatable habits that compound into remarkable long-term results.",
    "book-11":
      "Reflective prose on heartbreak, closure, and finding clarity after chapters that come to an end.",
    "book-12":
      "Hardcover edition designed for your shelf, packed with structured exercises for building lasting discipline.",
  };

  let activeQuickCard = null;

  const qvModal = document.createElement("div");
  qvModal.id = "quick-view-modal";
  qvModal.className = "login-form-container";
  qvModal.setAttribute("aria-hidden", "true");
  qvModal.setAttribute("role", "dialog");
  qvModal.setAttribute("aria-modal", "true");
  qvModal.setAttribute("aria-labelledby", "qv-title");

  const qvPanel = document.createElement("div");
  qvPanel.className =
    "glass-modal relative w-full max-w-2xl rounded-[2rem] p-6 sm:p-8 mx-4 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center";

  const qvClose = document.createElement("button");
  qvClose.type = "button";
  qvClose.setAttribute("aria-label", "Close quick view");
  qvClose.className =
    "glass-icon-btn absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center cursor-pointer z-10";
  qvClose.innerHTML = `<i class="fa-solid fa-xmark"></i>`;

  const qvImgWrap = document.createElement("div");
  qvImgWrap.className =
    "aspect-[3/4] rounded-2xl overflow-hidden bg-slate-900/50 border border-white/15";
  const qvImg = document.createElement("img");
  qvImg.className = "w-full h-full object-cover";
  qvImgWrap.appendChild(qvImg);

  const qvBody = document.createElement("div");
  qvBody.className = "flex flex-col";

  const qvCategory = document.createElement("span");
  qvCategory.className =
    "text-[11px] uppercase tracking-[0.2em] text-sky-300 font-semibold";

  const qvTitle = document.createElement("h3");
  qvTitle.id = "qv-title";
  qvTitle.className = "text-2xl font-bold text-white mt-1.5 leading-snug";

  const qvRatingSlot = document.createElement("div");
  qvRatingSlot.className = "mt-2";

  const qvDesc = document.createElement("p");
  qvDesc.className = "text-sm text-slate-300/85 mt-3 leading-relaxed";

  const qvPriceRow = document.createElement("div");
  qvPriceRow.className = "flex items-center gap-2.5 mt-4";
  const qvPrice = document.createElement("span");
  qvPrice.className = "text-2xl font-bold text-white";
  const qvMrp = document.createElement("span");
  qvMrp.className = "text-sm text-rose-300/80 line-through";
  const qvSave = document.createElement("span");
  qvSave.className = "glass-discount-badge";
  qvPriceRow.append(qvPrice, qvMrp, qvSave);

  const qvActions = document.createElement("div");
  qvActions.className = "flex items-center gap-2.5 mt-6";

  const qvAddBtn = document.createElement("button");
  qvAddBtn.type = "button";
  qvAddBtn.className =
    "glass-btn-primary flex-1 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer";
  qvAddBtn.innerHTML = `<i class="fa-solid fa-bag-shopping text-xs"></i> Add to Cart`;

  const qvWishBtn = document.createElement("button");
  qvWishBtn.type = "button";
  qvWishBtn.setAttribute("aria-label", "Toggle wishlist");
  qvWishBtn.className =
    "wishlist-toggle-btn glass-icon-btn w-12 h-11 rounded-xl flex items-center justify-center cursor-pointer shrink-0";
  qvWishBtn.innerHTML = `<i class="fa-regular fa-heart"></i>`;

  qvActions.append(qvAddBtn, qvWishBtn);
  qvBody.append(
    qvCategory,
    qvTitle,
    qvRatingSlot,
    qvDesc,
    qvPriceRow,
    qvActions
  );
  qvPanel.append(qvClose, qvImgWrap, qvBody);
  qvModal.appendChild(qvPanel);
  document.body.appendChild(qvModal);

  const syncQuickViewHeart = (sourceCard) => {
    const saved = Boolean(
      sourceCard?.querySelector(".wishlist-toggle-btn.is-saved")
    );
    qvWishBtn.classList.toggle("is-saved", saved);
    const icon = qvWishBtn.querySelector("i");
    icon?.classList.toggle("fa-solid", saved);
    icon?.classList.toggle("fa-regular", !saved);
  };

  const openQuickView = (card) => {
    activeQuickCard = card;
    const id = card.dataset.id || "";
    const title = card.dataset.title || "Book";
    const category = card.dataset.category || "featured";
    const price = Number(card.dataset.price || 199);
    const mrp = Number(card.dataset.mrp || 249);
    const pctOff = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

    qvImg.src = card.dataset.image || "";
    qvImg.alt = title;
    qvCategory.textContent = category.replace("-", " ");
    qvTitle.textContent = title;
    qvDesc.textContent =
      bookDescriptions[id] ||
      "A reader-favorite title curated for your personal Boundless Reads shelf.";
    qvPrice.textContent = `₹${price}`;
    qvMrp.textContent = `₹${mrp}`;
    qvSave.textContent = `-${pctOff}%`;
    qvSave.classList.toggle("hidden", pctOff <= 0);

    qvRatingSlot.innerHTML = "";
    const ratingSource = card.querySelector(".fa-star")?.parentElement;
    if (ratingSource) qvRatingSlot.appendChild(ratingSource.cloneNode(true));

    syncQuickViewHeart(card);
    setOverlayOpen(qvModal, true);
  };

  bookCards.forEach((card) => {
    card.querySelector(".book-cover")?.classList.add("cursor-pointer");
    card.querySelector("h3")?.classList.add("cursor-pointer");

    card.addEventListener("click", (e) => {
      if (e.target.closest("button, a")) return;
      openQuickView(card);
    });
  });

  qvAddBtn.addEventListener("click", () => {
    activeQuickCard?.querySelector(".add-to-cart-btn")?.click();
  });

  qvWishBtn.addEventListener("click", () => {
    if (!activeQuickCard) return;
    activeQuickCard.querySelector(".wishlist-toggle-btn")?.click();
    syncQuickViewHeart(activeQuickCard);
  });

  qvClose.addEventListener("click", () => setOverlayOpen(qvModal, false));
  qvModal.addEventListener("click", (e) => {
    if (e.target === qvModal) setOverlayOpen(qvModal, false);
  });

  /* ------------------------------
   * Track Your Order & Newsletter
   ------------------------------- */
  const trackForm = document.getElementById("order-track-form");
  const orderIdInput = document.getElementById("order-id-input");
  const orderTrackResult = document.getElementById("order-track-result");
  const orderDisplayId = document.getElementById("order-display-id");

  trackForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const code =
      (orderIdInput?.value || "").trim().toUpperCase() || "BR-2026-841";
    if (orderDisplayId) orderDisplayId.textContent = code;
    orderTrackResult?.classList.remove("hidden");
    showToast(
      `Showing status for ${code}`,
      "fa-solid fa-truck-fast text-sky-300"
    );
  });

  const newsletterForm = document.getElementById("newsletter-form");
  const newsletterEmail = document.getElementById("newsletter-email");

  newsletterForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = (newsletterEmail?.value || "").trim();
    if (!email) return;
    showToast(
      "Subscribed! Check your inbox for picks.",
      "fa-solid fa-envelope-circle-check text-emerald-300"
    );
    newsletterForm.reset();
  });

  /* ------------------------------
   * Touch Swipe for Hero & Categories Carousels
   ------------------------------- */
  const attachSwipe = (element, onSwipeLeft, onSwipeRight) => {
    if (!element) return;
    let startX = 0;
    let startY = 0;

    element.addEventListener(
      "touchstart",
      (e) => {
        const touch = e.changedTouches[0];
        startX = touch.clientX;
        startY = touch.clientY;
      },
      { passive: true }
    );

    element.addEventListener(
      "touchend",
      (e) => {
        const touch = e.changedTouches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) onSwipeLeft();
        else onSwipeRight();
      },
      { passive: true }
    );
  };

  attachSwipe(
    slider,
    () => heroNext?.click(),
    () => heroPrev?.click()
  );
  attachSwipe(
    cardSlider,
    () => nextBtn?.click(),
    () => prevBtn?.click()
  );

  /* ------------------------------
   * Scroll-Spy Active Nav Highlight
   ------------------------------- */
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));
  const trackedSections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
    })
    .filter(Boolean);

  const activeNavClasses = [
    "bg-white/15",
    "text-white",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]",
  ];

  let navTicking = false;
  const updateActiveNav = () => {
    const scrollPos = window.scrollY + 140;
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 40;

    let currentId = trackedSections[0]?.id || "home";
    if (atBottom && trackedSections.length > 0) {
      currentId = trackedSections[trackedSections.length - 1].id;
    } else {
      trackedSections.forEach((sec) => {
        if (sec.offsetTop <= scrollPos) {
          currentId = sec.id;
        }
      });
    }

    navLinks.forEach((link) => {
      const isCurrent = link.getAttribute("href") === `#${currentId}`;
      activeNavClasses.forEach((cls) => link.classList.toggle(cls, isCurrent));
      link.classList.toggle("text-slate-200/85", !isCurrent);
    });
    navTicking = false;
  };

  if (trackedSections.length > 0) {
    window.addEventListener(
      "scroll",
      () => {
        if (!navTicking) {
          requestAnimationFrame(updateActiveNav);
          navTicking = true;
        }
      },
      { passive: true }
    );
    updateActiveNav();
  }

  /* ------------------------------
   * Ambient Orb Cursor Parallax (Desktop)
   ------------------------------- */
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const orbs = Array.from(document.querySelectorAll(".ambient-bg .orb"));

  if (
    !prefersReducedMotion &&
    orbs.length > 0 &&
    window.matchMedia("(pointer: fine)").matches
  ) {
    let orbFrame = null;
    window.addEventListener(
      "pointermove",
      (e) => {
        if (orbFrame) return;
        orbFrame = requestAnimationFrame(() => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          orbs.forEach((orb, idx) => {
            const strength = (idx + 1) * 14;
            orb.style.translate = `${nx * strength}px ${ny * strength}px`;
          });
          orbFrame = null;
        });
      },
      { passive: true }
    );
  }

  /* ------------------------------
   * Floating Back-to-Top Glass Button
   ------------------------------- */
  const backToTop = document.createElement("button");
  backToTop.type = "button";
  backToTop.setAttribute("aria-label", "Back to top");
  backToTop.className =
    "glass-icon-btn fixed bottom-6 right-5 z-40 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer opacity-0 pointer-events-none translate-y-3 transition-all duration-300";
  backToTop.innerHTML = `<i class="fa-solid fa-arrow-up text-sm"></i>`;
  document.body.appendChild(backToTop);

  backToTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const syncBackToTop = () => {
    const visible = window.scrollY > 450;
    backToTop.classList.toggle("opacity-0", !visible);
    backToTop.classList.toggle("pointer-events-none", !visible);
    backToTop.classList.toggle("translate-y-3", !visible);
    backToTop.classList.toggle("opacity-100", visible);
    backToTop.classList.toggle("translate-y-0", visible);
  };
  window.addEventListener("scroll", syncBackToTop, { passive: true });
  syncBackToTop();

  /* ------------------------------
   * Scroll Reveal Animations
   ------------------------------- */
  const fadeEls = document.querySelectorAll(".fade-in");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("show");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    fadeEls.forEach((el) => observer.observe(el));
  } else {
    fadeEls.forEach((el) => el.classList.add("show"));
  }
});
