/*
 * fx.js - Efek interaktif Pantai Sendang Sikucing
 *  - Loader dengan progress
 *  - CAHAYA MENGIKUTI SCROLL: orb + kilau lebar + progress header
 *    (makin cepat digeser, makin terang dan besar)
 *  - Paralaks bentuk melayang, panggung 3D hero, kursor, tombol magnetik
 *  - Gelembung/percikan di kanvas (ikut ngebut saat scroll)
 *  - Sidebar drawer, scrollspy, hitung naik, judul menyala
 */
(function () {
    "use strict";

    var root = document.documentElement;
    var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var FINE = !RM && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var SMALL = window.innerWidth < 760;
    var $ = function (id) { return document.getElementById(id); };

    /* ================= loader ================= */
    var bar = $("ld-bar"), txt = $("ld-txt");
    var persen = 0, termuat = document.readyState === "complete";
    window.addEventListener("load", function () { termuat = true; });

    function selesai() {
        var l = $("loader");
        if (l) l.classList.add("done");
        root.classList.add("ready");
    }

    if (RM || !bar) {
        selesai();
    } else {
        var t0 = performance.now();
        (function langkah(n) {
            if (root.classList.contains("ready")) return;
            var target = termuat ? 100 : Math.min(88, ((n - t0) / 1500) * 100);
            persen += (target - persen) * 0.12 + 0.25;
            if (persen > 100) persen = 100;
            bar.style.transform = "scaleX(" + (persen / 100).toFixed(3) + ")";
            txt.textContent = "Menyiapkan pantai " + Math.round(persen) + "%";
            if (persen >= 99.5 && termuat) setTimeout(selesai, 180);
            else requestAnimationFrame(langkah);
        })(t0);
        setTimeout(selesai, 5000);
    }

    /* ================= elemen ================= */
    var header = $("header");
    var prog = $("prog"), progHead = $("prog-head");
    var orb = $("glow-orb"), wash = $("glow-wash");
    var shapes = Array.prototype.slice.call(document.querySelectorAll(".shape"));
    var layers = Array.prototype.slice.call(document.querySelectorAll(".layer"));
    var stage = $("hero-stage");
    var sunEl = document.querySelector(".sun-orb");
    var spot = $("spot");
    var dot = $("cur-dot"), ring = $("cur-ring");

    /* ================= gerak per frame ================= */
    var lastY = window.pageYOffset, vel = 0, ey = 40;
    var mx = 0, my = 0, px = 0, py = 0;
    var cx = -100, cy = -100, rx = -100, ry = -100, sx = 0, sy = 0;

    function frame() {
        if (document.hidden) return;

        var H = window.innerHeight;
        var y = window.pageYOffset;
        var max = root.scrollHeight - H;
        var p = max > 0 ? Math.min(Math.max(y / max, 0), 1) : 0;

        // kecepatan scroll -> intensitas cahaya
        var v = Math.abs(y - lastY);
        lastY = y;
        vel += (Math.min(v / 38, 1) - vel) * 0.12;

        // orb cahaya = MATAHARI: dimulai tepat di matahari hero, lalu meluncur ke tepi kanan
        var W = window.innerWidth;
        var target = 48 + p * (H - 96);
        ey += (target - ey) * 0.14;
        var ox = W - 10.5, oy = ey, osc = 1 + vel * 0.7, oop = 0.65 + vel * 0.35, e = 1;
        if (sunEl && W >= 1100 && !RM) {
            var tt = Math.min(Math.max(y / 340, 0), 1);
            e = tt * tt * (3 - 2 * tt);
            var r = sunEl.getBoundingClientRect();
            var sx0 = r.left + r.width / 2, sy0 = r.top + r.height / 2, sc0 = r.width / 96;
            ox = sx0 + (ox - sx0) * e;
            oy = sy0 + (oy - sy0) * e;
            osc = sc0 + (osc - sc0) * e;
            oop = oop * e;
            sunEl.style.opacity = (1 - e).toFixed(3);
        }
        if (orb) {
            orb.style.transform = "translate3d(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px,0) scale(" + osc.toFixed(3) + ")";
            orb.style.opacity = oop.toFixed(3);
        }
        if (wash) {
            wash.style.transform = "translate3d(" + (ox - W).toFixed(1) + "px," + oy.toFixed(1) + "px,0) scale(" + (1 + vel * 0.35).toFixed(3) + ")";
            wash.style.opacity = ((0.55 + vel * 0.45) * e).toFixed(3);
        }

        // progress header + kepala bercahaya
        if (prog) prog.style.transform = "scaleX(" + p.toFixed(4) + ")";
        if (progHead) progHead.style.left = (p * 100).toFixed(2) + "%";

        if (RM) return;

        // bentuk melayang (paralaks)
        for (var i = 0; i < shapes.length; i++) {
            shapes[i].style.translate = "0 " + (-y * shapes[i].dataset.speed).toFixed(1) + "px";
        }
        if (stage && y < 900) stage.style.translate = "0 " + (y * 0.12).toFixed(1) + "px";

        // paralaks mouse
        px += (mx - px) * 0.06;
        py += (my - py) * 0.06;
        for (var l = 0; l < layers.length; l++) {
            var d = parseFloat(layers[l].dataset.depth) || 0;
            layers[l].style.translate = (px * d * 120).toFixed(1) + "px " + (py * d * 120).toFixed(1) + "px";
        }

        if (FINE) {
            rx += (cx - rx) * 0.18;
            ry += (cy - ry) * 0.18;
            sx += (cx - sx) * 0.07;
            sy += (cy - sy) * 0.07;
            if (ring) ring.style.translate = rx.toFixed(1) + "px " + ry.toFixed(1) + "px";
            if (spot && root.classList.contains("has-cursor")) {
                spot.style.transform = "translate3d(" + (sx - 280).toFixed(1) + "px," + (sy - 280).toFixed(1) + "px,0)";
            }
        }

        partikel(vel);
    }

    /* ================= kursor + tombol magnetik ================= */
    if (FINE) {
        var HOT = "a,button,.facility-card,.gallery-card,input,select,textarea,label,.faq-item summary,.faq-question,.price-card";
        window.addEventListener("pointermove", function (e) {
            cx = e.clientX; cy = e.clientY;
            if (!root.classList.contains("has-cursor")) {
                root.classList.add("has-cursor");
                rx = cx; ry = cy; sx = cx; sy = cy;
            }
            dot.style.translate = cx + "px " + cy + "px";
            mx = (cx / window.innerWidth - 0.5) * 2;
            my = (cy / window.innerHeight - 0.5) * 2;
        }, { passive: true });
        document.addEventListener("pointerover", function (e) {
            ring.classList.toggle("hot", !!(e.target.closest && e.target.closest(HOT)));
        });
        document.addEventListener("pointerdown", function () { ring.classList.add("down"); });
        document.addEventListener("pointerup", function () { ring.classList.remove("down"); });
        document.addEventListener("mouseleave", function () { root.classList.remove("has-cursor"); });

        var mag = null;
        document.addEventListener("pointermove", function (e) {
            var b = e.target.closest && e.target.closest(".btn:not(:disabled), .nav-button");
            if (mag && mag !== b) { mag.style.translate = "0 0"; mag = null; }
            if (!b) return;
            mag = b;
            var r = b.getBoundingClientRect();
            var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
            var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
            b.style.translate = (dx * 10).toFixed(1) + "px " + (dy * 8).toFixed(1) + "px";
        }, { passive: true });
        document.addEventListener("pointerout", function (e) {
            var b = e.target.closest && e.target.closest(".btn, .nav-button");
            if (b && !b.contains(e.relatedTarget)) { b.style.translate = "0 0"; if (mag === b) mag = null; }
        });
    }

    /* riak pada tombol */
    document.addEventListener("pointerdown", function (e) {
        var b = e.target.closest && e.target.closest(".btn, .nav-button");
        if (!b || b.disabled || RM) return;
        var r = b.getBoundingClientRect();
        var d = Math.max(r.width, r.height) * 2.2;
        var s = document.createElement("span");
        s.className = "rip";
        s.style.cssText = "left:" + (e.clientX - r.left) + "px;top:" + (e.clientY - r.top) + "px;width:" + d + "px;height:" + d + "px";
        b.appendChild(s);
        setTimeout(function () { s.remove(); }, 700);
    });

    /* ================= gelembung & percikan ================= */
    var cv = $("fx");
    var ctx = cv && cv.getContext && cv.getContext("2d");
    var parts = [], W = 0, Hh = 0, dpr = 1;

    function ukuran() {
        if (!ctx) return;
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        W = window.innerWidth;
        Hh = window.innerHeight;
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(Hh * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = SMALL ? 18 : Math.min(44, Math.round(W / 32));
        parts = [];
        for (var i = 0; i < n; i++) {
            parts.push({
                x: Math.random() * W,
                y: Math.random() * Hh,
                r: Math.random() * 4 + 1.5,
                vy: -(Math.random() * 0.35 + 0.1),
                ph: Math.random() * 6.28,
                spark: Math.random() < 0.35
            });
        }
    }

    function partikel(kecepatan) {
        if (!ctx) return;
        ctx.clearRect(0, 0, W, Hh);
        var boost = 1 + kecepatan * 7;
        var t = performance.now() / 1000;
        for (var i = 0; i < parts.length; i++) {
            var q = parts[i];
            q.y += q.vy * boost;
            q.x += Math.sin(t + q.ph) * 0.25;
            if (q.y < -10) { q.y = Hh + 10; q.x = Math.random() * W; }
            if (q.spark) {
                var a = 0.35 + 0.35 * Math.sin(t * 2 + q.ph) + kecepatan * 0.3;
                ctx.fillStyle = "rgba(255,189,54," + Math.max(0, Math.min(a, 1)).toFixed(2) + ")";
                ctx.beginPath();
                ctx.arc(q.x, q.y, q.r * 0.55, 0, 6.283);
                ctx.fill();
            } else {
                ctx.strokeStyle = "rgba(8,126,139," + (0.22 + kecepatan * 0.25).toFixed(2) + ")";
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(q.x, q.y, q.r * 1.7, 0, 6.283);
                ctx.stroke();
                ctx.fillStyle = "rgba(255,255,255,.35)";
                ctx.beginPath();
                ctx.arc(q.x - q.r * 0.5, q.y - q.r * 0.5, q.r * 0.35, 0, 6.283);
                ctx.fill();
            }
        }
    }

    var rt;
    window.addEventListener("resize", function () {
        clearTimeout(rt);
        rt = setTimeout(function () { SMALL = window.innerWidth < 760; ukuran(); }, 150);
    });
    ukuran();
    // Animasi normal: jalan terus tiap frame. Mode "kurangi gerakan": cukup sekali
    // (sebelumnya frame() menjadwalkan dirinya sendiri sehingga tetap looping).
    function loop() { requestAnimationFrame(loop); frame(); }
    if (!RM) requestAnimationFrame(loop);
    else frame();

    /* ================= sidebar drawer ================= */
    var drawer = $("drawer"), scrim = $("scrim"), burger = $("burger");
    var drawerLinks = drawer ? Array.prototype.slice.call(drawer.querySelectorAll("nav a")) : [];
    var spyLinks = drawerLinks.filter(function (a) { return (a.getAttribute("href") || "").charAt(0) === "#"; });

    function bukaDrawer() {
        drawer.classList.add("open");
        scrim.classList.add("open");
        burger.setAttribute("aria-expanded", "true");
        drawer.setAttribute("aria-hidden", "false");
        var x = $("drawer-x");
        if (x) setTimeout(function () { x.focus({ preventScroll: true }); }, 80);
    }

    function tutupDrawer(kembali) {
        if (!drawer) return;
        drawer.classList.remove("open");
        scrim.classList.remove("open");
        burger.setAttribute("aria-expanded", "false");
        drawer.setAttribute("aria-hidden", "true");
        if (kembali) burger.focus({ preventScroll: true });
    }

    if (drawer && burger) {
        burger.addEventListener("click", function () {
            if (drawer.classList.contains("open")) tutupDrawer(false);
            else bukaDrawer();
        });
        $("drawer-x").addEventListener("click", function () { tutupDrawer(true); });
        scrim.addEventListener("click", function () { tutupDrawer(false); });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && drawer.classList.contains("open")) tutupDrawer(true);
        });
        drawerLinks.forEach(function (a) {
            a.addEventListener("click", function () { tutupDrawer(false); });
        });

        var user = (typeof Auth !== "undefined" && Auth.currentUser) ? Auth.currentUser() : null;
        if (user && user.name) {
            $("side-avatar").textContent = user.name.trim().charAt(0).toUpperCase() || "?";
            $("side-user-name").textContent = user.name;
            if (user.email) $("side-user-email").textContent = user.email;
        }
        $("side-user").addEventListener("click", function () {
            tutupDrawer(false);
            var chip = $("user-chip");
            if (chip) chip.click();
        });
        $("side-logout").addEventListener("click", function () {
            tutupDrawer(false);
            var keluar = $("logout-button");   // memakai konfirmasi keluar bawaan
            if (keluar) keluar.click();
        });
    }

    /* menu aktif di drawer mengikuti bagian halaman */
    if ("IntersectionObserver" in window && spyLinks.length) {
        var spy = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (!e.isIntersecting) return;
                spyLinks.forEach(function (a) {
                    a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id);
                });
            });
        }, { rootMargin: "-40% 0px -55% 0px" });
        spyLinks.forEach(function (a) {
            var el = document.querySelector(a.getAttribute("href"));
            if (el) spy.observe(el);
        });
    }

    /* ================= judul menyala + hitung naik ================= */
    function hitung(el) {
        var akhir = +el.dataset.count;
        if (RM || !akhir) { el.textContent = akhir; return; }
        var mulai = performance.now(), durasi = 1300;
        (function f(n) {
            var k = Math.min((n - mulai) / durasi, 1);
            el.textContent = Math.round(akhir * (1 - Math.pow(1 - k, 3)));
            if (k < 1) requestAnimationFrame(f);
        })(mulai);
    }

    var stat = document.querySelectorAll(".stat b");
    Array.prototype.forEach.call(document.querySelectorAll(".stats"), function (grup) {
        Array.prototype.forEach.call(grup.children, function (c, i) { c.style.setProperty("--i", i); });
    });

    var target = document.querySelectorAll(".section-heading, .ticket h2, .final-cta h2, .quote h2, .stats, .stat b");
    if (!RM && "IntersectionObserver" in window) {
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (!e.isIntersecting) return;
                e.target.classList.add(e.target.classList.contains("stats") ? "in" : "lit");
                if (e.target.hasAttribute("data-count")) hitung(e.target);
                io.unobserve(e.target);
            });
        }, { threshold: 0.35 });
        Array.prototype.forEach.call(target, function (t) { io.observe(t); });
    } else {
        Array.prototype.forEach.call(document.querySelectorAll(".stats"), function (s) { s.classList.add("in"); });
        Array.prototype.forEach.call(stat, hitung);
    }

    /* ================= mode gelap / cerah ================= */
    var KUNCI_TEMA = "sendangTheme";
    var themeBtn = $("theme-toggle");
    var pilihTema = Array.prototype.slice.call(document.querySelectorAll("[data-theme-set]"));
    var animTema;

    function temaSekarang() { return root.getAttribute("data-theme") === "dark" ? "dark" : "light"; }

    function sinkronTema() {
        var gelap = temaSekarang() === "dark";
        if (themeBtn) themeBtn.setAttribute("aria-label", gelap ? "Ganti ke mode cerah" : "Ganti ke mode gelap");
        pilihTema.forEach(function (b) {
            b.setAttribute("aria-pressed", String(b.dataset.themeSet === temaSekarang()));
        });
    }

    function setTema(t) {
        if (!RM) {
            root.classList.add("theme-anim");
            clearTimeout(animTema);
            animTema = setTimeout(function () { root.classList.remove("theme-anim"); }, 700);
        }
        root.setAttribute("data-theme", t);
        try { localStorage.setItem(KUNCI_TEMA, t); } catch (e) { /* abaikan */ }
        sinkronTema();
    }

    if (themeBtn) themeBtn.addEventListener("click", function () { setTema(temaSekarang() === "dark" ? "light" : "dark"); });
    pilihTema.forEach(function (b) {
        b.addEventListener("click", function () { setTema(b.dataset.themeSet); });
    });
    sinkronTema();
})();
