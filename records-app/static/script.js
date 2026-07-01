/* ============================================================
   AURORA — Student Records System
   Frontend logic: API, animations, parallax, tilt, search, etc.
   ============================================================ */

(() => {
    "use strict";

    const API_BASE = "/api/students";

    // ---- DOM refs ---------------------------------------------------
    const grid          = document.getElementById("students-grid");
    const loadingState  = document.getElementById("loading-state");
    const emptyState    = document.getElementById("empty-state");
    const resultsCount  = document.getElementById("results-count");
    const searchInput   = document.getElementById("search-input");
    const yearFilters   = document.getElementById("year-filters");
    const viewToggle    = document.querySelector(".view-toggle");
    const sortSelect    = document.getElementById("sort-select");
    const statValues    = document.querySelectorAll(".stat-value");
    const cursorSpot    = document.querySelector(".cursor-spotlight");
    const modalBackdrop = document.getElementById("modal-backdrop");
    const modal         = document.getElementById("modal");
    const modalTitle    = document.getElementById("modal-title");
    const modalSubtitle = document.getElementById("modal-subtitle");
    const form          = document.getElementById("student-form");
    const formError     = document.getElementById("form-error");
    const idField       = document.getElementById("record-id");
    const cancelBtn     = document.getElementById("cancel-btn");
    const closeModalBtn = document.getElementById("modal-close");
    const addBtn        = document.getElementById("add-student-btn");
    const emptyAddBtn   = document.getElementById("empty-add-btn");
    const toastWrap     = document.getElementById("toast-container");

    // ---- State ------------------------------------------------------
    let allStudents   = [];
    let activeYear    = "all";
    let searchTerm    = "";
    let viewMode      = "grid";
    let currentSort   = "newest";

    // ---- Helpers ----------------------------------------------------
    const escapeHtml = (str = "") => {
        const div = document.createElement("div");
        div.textContent = str ?? "";
        return div.innerHTML;
    };

    const initials = (first = "", last = "") => {
        return ((first[0] || "") + (last[0] || "")).toUpperCase() || "?";
    };

    const avatarClass = (s) => {
        const key = (s.student_id || s.id || "").toString();
        let h = 0;
        for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
        return `a-${(h % 6) + 1}`;
    };

    const formatDate = (iso) => {
        if (!iso) return "—";
        const d = new Date(iso);
        return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    };

    const gpaClass = (g) => (g >= 3.5 ? "" : g >= 2 ? "" : "low");
    const gpaText  = (g) => (g == null || isNaN(g) ? "—" : Number(g).toFixed(2));

    // ---- Toasts -----------------------------------------------------
    const showToast = (message, type = "success") => {
        const t = document.createElement("div");
        t.className = `toast ${type}`;
        const icon = {
            success: '<path d="M20 6 9 17l-5-5"/>',
            error:   '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
            info:    '<line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
        }[type] || "";
        t.innerHTML = `
            <div class="toast-icon">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
                     stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>
            </div>
            <span>${escapeHtml(message)}</span>
        `;
        toastWrap.appendChild(t);
        requestAnimationFrame(() => t.classList.add("show"));
        setTimeout(() => {
            t.classList.remove("show");
            setTimeout(() => t.remove(), 500);
        }, 3200);
    };

    // ---- Stats counters --------------------------------------------
    const animateCounter = (el, target, duration = 1200, decimals = 0) => {
        const start = performance.now();
        const from = 0;
        const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            // easeOutExpo
            const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
            const value = from + (target - from) * eased;
            el.textContent = decimals
                ? value.toFixed(decimals)
                : Math.round(value).toString();
            if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };

    const updateStats = () => {
        const total = allStudents.length;
        const courses = new Set(allStudents.map((s) => s.course).filter(Boolean)).size;
        const avgGpa = total
            ? allStudents.reduce((a, s) => a + (Number(s.gpa) || 0), 0) / total
            : 0;
        const now = new Date();
        const thisMonth = allStudents.filter((s) => {
            if (!s.created_at) return false;
            const d = new Date(s.created_at);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }).length;

        const cards = document.querySelectorAll(".stat-card");
        if (cards[0]) animateCounter(cards[0].querySelector(".stat-value"), total);
        if (cards[1]) animateCounter(cards[1].querySelector(".stat-value"), courses);
        if (cards[2]) animateCounter(cards[2].querySelector(".stat-value"), avgGpa, 1200, 2);
        if (cards[3]) animateCounter(cards[3].querySelector(".stat-value"), thisMonth);
    };

    // ---- API --------------------------------------------------------
    const api = async (path, opts = {}) => {
        const res = await fetch(path, {
            headers: { "Content-Type": "application/json" },
            ...opts,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
        return data;
    };

    // ---- Render -----------------------------------------------------
    const applyFilters = () => {
        const term = searchTerm.trim().toLowerCase();
        let list = allStudents.filter((s) => {
            if (activeYear !== "all" && String(s.year_level) !== String(activeYear)) return false;
            if (!term) return true;
            return [
                s.first_name, s.last_name, s.email, s.student_id,
                s.course, s.phone, s.address, s.notes,
            ]
                .filter(Boolean)
                .some((v) => String(v).toLowerCase().includes(term));
        });

        const cmp = {
            newest:    (a, b) => new Date(b.created_at) - new Date(a.created_at),
            oldest:    (a, b) => new Date(a.created_at) - new Date(b.created_at),
            name:      (a, b) => (`${a.first_name} ${a.last_name}`).localeCompare(`${b.first_name} ${b.last_name}`),
            "gpa-desc":(a, b) => (b.gpa || 0) - (a.gpa || 0),
            "gpa-asc": (a, b) => (a.gpa || 0) - (b.gpa || 0),
        }[currentSort] || ((a, b) => 0);

        return list.sort(cmp);
    };

    const renderCard = (s, index) => {
        const card = document.createElement("article");
        card.className = "student-card enter";
        card.style.setProperty("--enter-delay", `${Math.min(index, 12) * 50}ms`);
        card.dataset.id = s.id;
        card.innerHTML = `
            <div class="card-aura"></div>
            <div class="card-head">
                <div class="avatar ${avatarClass(s)}">${escapeHtml(initials(s.first_name, s.last_name))}</div>
                <div class="card-name">
                    <h3>${escapeHtml(s.first_name)} ${escapeHtml(s.last_name)}</h3>
                    <span class="student-id">${escapeHtml(s.student_id || "—")}</span>
                </div>
                <div class="card-menu-wrap">
                    <button class="card-menu" type="button" aria-label="More actions">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor"
                             stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="5"  r="1.5"/>
                            <circle cx="12" cy="12" r="1.5"/>
                            <circle cx="12" cy="19" r="1.5"/>
                        </svg>
                    </button>
                    <div class="card-menu-dropdown">
                        <button class="menu-item" data-action="edit">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
                                 stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4z"/>
                            </svg>
                            Edit
                        </button>
                        <button class="menu-item danger" data-action="delete">
                            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
                                 stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6 17.5 20a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2L5 6"/>
                                <path d="M10 11v6M14 11v6"/>
                            </svg>
                            Delete
                        </button>
                    </div>
                </div>
            </div>
            <div class="card-meta">
                ${s.email ? `<div class="meta-row">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
                         stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                        <polyline points="22,6 12,13 2,6"/>
                    </svg>
                    <span>${escapeHtml(s.email)}</span>
                </div>` : ""}
                ${s.phone ? `<div class="meta-row">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"
                         stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                    <span>${escapeHtml(s.phone)}</span>
                </div>` : ""}
                ${!s.email && !s.phone ? `<div class="meta-row">
                    <span style="color: var(--text-faint); font-style: italic;">No contact info</span>
                </div>` : ""}
            </div>
            <div class="badges">
                ${s.course ? `<span class="badge badge-course">${escapeHtml(s.course)}</span>` : ""}
                ${s.year_level ? `<span class="badge badge-year">Year ${escapeHtml(s.year_level)}</span>` : ""}
                <span class="badge badge-gpa ${gpaClass(s.gpa)}">GPA ${gpaText(s.gpa)}</span>
            </div>
        `;
        attachCardInteractions(card, s);
        return card;
    };

    const renderStudents = () => {
        const list = applyFilters();

        // Clear (with quick fade)
        grid.innerHTML = "";

        // Update view class
        grid.className = `students-grid ${viewMode === "list" ? "list-view" : ""}`;

        // Update count
        if (allStudents.length === 0) {
            resultsCount.textContent = "No students yet";
            loadingState.hidden = true;
            emptyState.hidden = false;
            document.getElementById("empty-title").textContent = "No students yet";
            document.getElementById("empty-message").textContent = "Add your first student to see them here.";
            return;
        }

        if (list.length === 0) {
            resultsCount.textContent = `0 of ${allStudents.length} students match`;
            loadingState.hidden = true;
            emptyState.hidden = false;
            document.getElementById("empty-title").textContent = "No matches";
            document.getElementById("empty-message").textContent = "Try a different search or year filter.";
            return;
        }

        emptyState.hidden = true;
        loadingState.hidden = true;
        resultsCount.textContent = `Showing ${list.length} of ${allStudents.length} student${allStudents.length === 1 ? "" : "s"}`;

        const frag = document.createDocumentFragment();
        list.forEach((s, i) => frag.appendChild(renderCard(s, i)));
        grid.appendChild(frag);
    };

    // ---- Card interactions (tilt, cursor aura, menu) ----------------
    const attachCardInteractions = (card, student) => {
        const menuBtn   = card.querySelector(".card-menu");
        const dropdown  = card.querySelector(".card-menu-dropdown");
        const aura      = card.querySelector(".card-aura");

        // Tilt + aura
        const onMove = (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const cx = rect.width / 2;
            const cy = rect.height / 2;
            const rx = ((y - cy) / cy) * -6;  // rotateX
            const ry = ((x - cx) / cx) * 6;   // rotateY
            card.classList.add("tilt");
            card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
            card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
            if (aura) {
                aura.style.left = `${x}px`;
                aura.style.top  = `${y}px`;
            }
        };
        const onLeave = () => {
            card.classList.remove("tilt");
            card.style.setProperty("--rx", "0deg");
            card.style.setProperty("--ry", "0deg");
        };
        card.addEventListener("mousemove", onMove);
        card.addEventListener("mouseleave", onLeave);

        // Dropdown menu
        menuBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            // Close others
            document.querySelectorAll(".card-menu-dropdown.show").forEach((d) => {
                if (d !== dropdown) {
                    d.classList.remove("show");
                    d.previousElementSibling?.classList.remove("open");
                }
            });
            dropdown.classList.toggle("show");
            menuBtn.classList.toggle("open");
        });

        dropdown.querySelectorAll(".menu-item").forEach((item) => {
            item.addEventListener("click", (e) => {
                e.stopPropagation();
                const action = item.dataset.action;
                dropdown.classList.remove("show");
                menuBtn.classList.remove("open");
                if (action === "edit")   openModalForEdit(student);
                if (action === "delete") handleDelete(student, card);
            });
        });
    };

    // Close any open dropdown when clicking outside
    document.addEventListener("click", () => {
        document.querySelectorAll(".card-menu-dropdown.show").forEach((d) => {
            d.classList.remove("show");
            d.previousElementSibling?.classList.remove("open");
        });
    });

    // ---- Fetch ------------------------------------------------------
    const fetchStudents = async () => {
        loadingState.hidden = false;
        emptyState.hidden = true;
        try {
            const data = await api(API_BASE);
            allStudents = Array.isArray(data) ? data : [];
            renderStudents();
            updateStats();
        } catch (err) {
            showToast(err.message, "error");
            loadingState.hidden = true;
        }
    };

    // ---- Modal ------------------------------------------------------
    const openModal = () => {
        formError.hidden = true;
        modalBackdrop.hidden = false;
        requestAnimationFrame(() => {
            modalBackdrop.classList.add("show");
            setTimeout(() => document.getElementById("first_name").focus(), 200);
        });
        document.body.style.overflow = "hidden";
    };

    const closeModal = () => {
        modalBackdrop.classList.remove("show");
        setTimeout(() => {
            modalBackdrop.hidden = true;
            document.body.style.overflow = "";
        }, 300);
        resetForm();
    };

    const resetForm = () => {
        form.reset();
        idField.value = "";
        modalTitle.textContent = "Add Student";
        modalSubtitle.textContent = "Fill in the student's details";
        formError.hidden = true;
    };

    const openModalForEdit = (student) => {
        resetForm();
        idField.value = student.id;
        document.getElementById("student_id").value = student.student_id || "";
        document.getElementById("first_name").value = student.first_name || "";
        document.getElementById("last_name").value  = student.last_name  || "";
        document.getElementById("email").value      = student.email      || "";
        document.getElementById("phone").value      = student.phone      || "";
        document.getElementById("course").value     = student.course     || "";
        document.getElementById("year_level").value = student.year_level || "";
        document.getElementById("gpa").value        = student.gpa ?? "";
        document.getElementById("address").value    = student.address    || "";
        document.getElementById("notes").value      = student.notes      || "";

        modalTitle.textContent = "Edit Student";
        modalSubtitle.textContent = `Update ${student.first_name}'s details`;
        openModal();
    };

    const showFormError = (msg) => {
        formError.textContent = msg;
        formError.hidden = false;
        // Re-trigger shake
        formError.style.animation = "none";
        formError.offsetHeight;
        formError.style.animation = "";
    };

    // ---- Delete -----------------------------------------------------
    const handleDelete = async (student, card) => {
        if (!confirm(`Delete ${student.first_name} ${student.last_name}?`)) return;
        try {
            card.classList.add("exit");
            await api(`${API_BASE}/${student.id}`, { method: "DELETE" });
            setTimeout(async () => {
                await fetchStudents();
                showToast(`${student.first_name} removed`, "info");
            }, 320);
        } catch (err) {
            card.classList.remove("exit");
            showToast(err.message, "error");
        }
    };

    // ---- Form submit ------------------------------------------------
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        formError.hidden = true;

        const payload = {
            student_id: document.getElementById("student_id").value.trim(),
            first_name: document.getElementById("first_name").value.trim(),
            last_name:  document.getElementById("last_name").value.trim(),
            email:      document.getElementById("email").value.trim(),
            phone:      document.getElementById("phone").value.trim(),
            course:     document.getElementById("course").value.trim(),
            year_level: document.getElementById("year_level").value,
            gpa:        document.getElementById("gpa").value,
            address:    document.getElementById("address").value.trim(),
            notes:      document.getElementById("notes").value.trim(),
        };

        if (!payload.student_id || !payload.first_name || !payload.last_name) {
            showFormError("Student ID, first name, and last name are required.");
            return;
        }

        const id   = idField.value;
        const url  = id ? `${API_BASE}/${id}` : API_BASE;
        const meth = id ? "PUT" : "POST";

        try {
            const saved = await api(url, { method: meth, body: JSON.stringify(payload) });
            closeModal();
            await fetchStudents();
            showToast(id ? `${saved.first_name} updated` : `${saved.first_name} added`, "success");
        } catch (err) {
            showFormError(err.message);
        }
    });

    // ---- Modal open/close handlers ---------------------------------
    addBtn.addEventListener("click", () => {
        resetForm();
        openModal();
    });
    emptyAddBtn?.addEventListener("click", () => {
        resetForm();
        openModal();
    });
    cancelBtn.addEventListener("click", closeModal);
    closeModalBtn.addEventListener("click", closeModal);
    modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeModal();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !modalBackdrop.hidden) closeModal();
    });

    // ---- Search & filters -------------------------------------------
    let searchTimer;
    searchInput.addEventListener("input", (e) => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => {
            searchTerm = e.target.value;
            renderStudents();
        }, 120);
    });

    yearFilters.addEventListener("click", (e) => {
        const chip = e.target.closest(".chip");
        if (!chip) return;
        yearFilters.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        activeYear = chip.dataset.year;
        renderStudents();
    });

    viewToggle.addEventListener("click", (e) => {
        const btn = e.target.closest(".view-btn");
        if (!btn) return;
        viewToggle.querySelectorAll(".view-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        viewMode = btn.dataset.view;
        renderStudents();
    });

    sortSelect.addEventListener("change", (e) => {
        currentSort = e.target.value;
        renderStudents();
    });

    // ---- Reveal on scroll -------------------------------------------
    const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add("in");
                io.unobserve(entry.target);
            }
        });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

    // ---- Parallax (orbs follow scroll) ------------------------------
    const orbs = document.querySelectorAll(".orb, .aurora-mesh");
    let ticking = false;
    const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
            const y = window.scrollY;
            orbs.forEach((o) => {
                const speed = parseFloat(o.dataset.parallax || "0.03");
                o.style.transform = `translate3d(0, ${y * speed}px, 0)`;
            });
            ticking = false;
        });
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // ---- Cursor spotlight -------------------------------------------
    let mx = window.innerWidth / 2, my = window.innerHeight / 2;
    document.addEventListener("mousemove", (e) => {
        mx = e.clientX; my = e.clientY;
        if (cursorSpot) {
            cursorSpot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
        }
        // Magnetic effect on primary buttons
        document.querySelectorAll(".magnetic").forEach((btn) => {
            const r = btn.getBoundingClientRect();
            const cx = r.left + r.width / 2;
            const cy = r.top  + r.height / 2;
            const dx = (e.clientX - cx) * 0.15;
            const dy = (e.clientY - cy) * 0.15;
            const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
            if (dist < 120) {
                btn.style.transform = `translate(${dx}px, ${dy}px)`;
            } else {
                btn.style.transform = "";
            }
        });
    });
    document.addEventListener("mouseleave", () => {
        if (cursorSpot) cursorSpot.style.opacity = "0";
    });
    document.addEventListener("mouseenter", () => {
        if (cursorSpot) cursorSpot.style.opacity = "1";
    });

    // ---- Keyboard shortcut: ⌘K / Ctrl+K focuses search -------------
    document.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            searchInput.focus();
            searchInput.select();
        }
    });

    // ---- Init -------------------------------------------------------
    fetchStudents();
})();
