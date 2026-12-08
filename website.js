/* Wajib login: pengaman kedua (guard utama ada di <head>) */
const currentUser = Auth.currentUser();

if (!currentUser) {
    window.location.replace(Auth.PAGES.login);
}

document.addEventListener("DOMContentLoaded", function () {

    if (!currentUser) return;

    document.documentElement.classList.add("js-ready");

    /* TOAST */
    const toast = document.getElementById("toast");
    let toastTimer;

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toast.classList.remove("show");
        }, 3500);
    }

    /* DATA AKUN */
    const firstName = currentUser.name.split(" ")[0];
    const initial = currentUser.name.trim().charAt(0) || "?";

    document.getElementById("user-name").textContent = firstName;
    document.getElementById("user-avatar").textContent = initial;
    document.getElementById("hero-greeting").textContent =
        "Halo, " + currentUser.name + "! 👋";

    // Pesan selamat datang sekali per sesi
    if (!sessionStorage.getItem("sendangSikucingWelcomed")) {
        sessionStorage.setItem("sendangSikucingWelcomed", "1");
        showToast("Selamat datang, " + firstName + "!");
    }

    /* NAVBAR */
    const header = document.getElementById("header");
    const menuToggle = document.getElementById("menu-toggle");
    const navLinks = document.getElementById("nav-links");

    function onScroll() {
        header.classList.toggle("scrolled", window.scrollY > 50);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    menuToggle.addEventListener("click", function () {
        const open = navLinks.classList.toggle("open");
        menuToggle.setAttribute("aria-expanded", String(open));
        menuToggle.textContent = open ? "✕" : "☰";
    });

    document.querySelectorAll(".nav-links a").forEach(function (link) {
        link.addEventListener("click", function () {
            navLinks.classList.remove("open");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.textContent = "☰";
        });
    });

    /* MENU AKTIF SAAT SCROLL */
    const sectionLinks = {};
    document.querySelectorAll(".nav-links a").forEach(function (a) {
        sectionLinks[a.getAttribute("href").slice(1)] = a;
    });

    if ("IntersectionObserver" in window) {
        const spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting && sectionLinks[entry.target.id]) {
                    Object.values(sectionLinks).forEach(function (a) {
                        a.classList.remove("active");
                    });
                    sectionLinks[entry.target.id].classList.add("active");
                }
            });
        }, { rootMargin: "-40% 0px -55% 0px" });

        Object.keys(sectionLinks).forEach(function (id) {
            const el = document.getElementById(id);
            if (el) spy.observe(el);
        });

        /* ANIMASI MUNCUL SAAT SCROLL */
        const revealObserver = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    const el = entry.target;
                    el.classList.add("visible");
                    obs.unobserve(el);

                    // Lepas kelas animasi agar efek hover kartu normal kembali
                    setTimeout(function () {
                        el.classList.remove("reveal", "visible");
                        el.style.transitionDelay = "";
                    }, 1200);
                }
            });
        }, { threshold: 0.12 });

        document.querySelectorAll(".reveal").forEach(function (el, i) {
            el.style.transitionDelay = (i % 4) * 80 + "ms";
            revealObserver.observe(el);
        });
    } else {
        document.querySelectorAll(".reveal").forEach(function (el) {
            el.classList.add("visible");
        });
    }

    /* TAHUN FOOTER */
    document.getElementById("current-year").textContent =
        new Date().getFullYear();

    /* FORM WHATSAPP */
    const bookingForm = document.getElementById("booking-form");
    const WHATSAPP_NUMBER = "6281330375171";

    const nameInput = document.getElementById("visitor-name");
    const phoneInput = document.getElementById("visitor-phone");
    const dateInput = document.getElementById("visit-date");
    const TIKET = [
        { id: "qty-dewasa", nama: "Dewasa", harga: 15000 },
        { id: "qty-pelajar", nama: "Pelajar", harga: 10000 },
        { id: "qty-anak", nama: "Anak-anak", harga: 5000 }
    ];
    const ticketTotal = document.getElementById("ticket-total");
    const ticketPicker = document.getElementById("ticket-picker");
    const rupiah = function (n) { return "Rp" + n.toLocaleString("id-ID"); };

    function jumlah(t) {
        const el = document.getElementById(t.id);
        const n = parseInt(el.value, 10);
        return Number.isFinite(n) ? Math.min(Math.max(n, 0), 50) : 0;
    }

    function hitungTotal() {
        const total = TIKET.reduce(function (sum, t) { return sum + jumlah(t) * t.harga; }, 0);
        ticketTotal.textContent = rupiah(total);
        return total;
    }

    document.querySelectorAll(".qty-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
            const input = document.getElementById(btn.dataset.target);
            const next = (parseInt(input.value, 10) || 0) + Number(btn.dataset.step);
            input.value = Math.min(Math.max(next, 0), 50);
            ticketPicker.classList.remove("invalid");
            hitungTotal();
        });
    });

    TIKET.forEach(function (t) {
        document.getElementById(t.id).addEventListener("input", function () {
            ticketPicker.classList.remove("invalid");
            hitungTotal();
        });
    });
    const messageInput = document.getElementById("visitor-message");
    const phoneError = document.getElementById("phone-error");

    // Isi nama otomatis dari akun
    nameInput.value = currentUser.name;

    // Tanggal minimum = hari ini
    const today = new Date();
    dateInput.min =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

    function setInvalid(input, message) {
        const group = input.closest(".form-group");
        group.classList.toggle("invalid", Boolean(message));
        if (input === phoneInput) phoneError.textContent = message || "";
    }

    [nameInput, phoneInput, dateInput].forEach(function (input) {
        input.addEventListener("input", function () { setInvalid(input, ""); });
    });

    bookingForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const name = nameInput.value.trim();
        const phone = phoneInput.value.replace(/[\s-]/g, "");
        const date = dateInput.value;
        const message = messageInput.value.trim();

        let valid = true;

        if (!name) { setInvalid(nameInput, "x"); valid = false; }

        if (!/^(\+62|62|0)8\d{7,12}$/.test(phone)) {
            setInvalid(phoneInput, "Masukkan nomor WhatsApp yang benar, contoh 081234567890.");
            valid = false;
        }

        if (!date || date < dateInput.min) { setInvalid(dateInput, "x"); valid = false; }
        if (hitungTotal() === 0) { ticketPicker.classList.add("invalid"); valid = false; }

        if (!valid) {
            showToast("Lengkapi data dengan benar terlebih dahulu.");
            return;
        }

        const kondisi = Keramaian.statusFor(date);
        const totalOrang = TIKET.reduce(function (sum, t) { return sum + jumlah(t); }, 0);

        if (kondisi.penuh) {
            Keramaian.openModal(date);
            showToast("Pantai penuh pada tanggal tersebut. Pilih tanggal lain.");
            return;
        }

        if (totalOrang > kondisi.sisa) {
            showToast("Sisa kuota hanya " + kondisi.sisa + " orang. Kurangi jumlah tiket atau pilih tanggal lain.");
            return;
        }

        const formattedDate = new Date(date + "T00:00:00")
            .toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        const rincian = TIKET
            .filter(function (t) { return jumlah(t) > 0; })
            .map(function (t) {
                return "- " + t.nama + " x" + jumlah(t) + " (" + rupiah(t.harga) + ") = " + rupiah(jumlah(t) * t.harga);
            })
            .join("\n");

        const text =
            "Halo, saya ingin memesan tiket masuk Pantai Sendang Sikucing.\n\n" +
            "Nama: " + name + "\n" +
            "Nomor WhatsApp: " + phoneInput.value.trim() + "\n" +
            "Tanggal kunjungan: " + formattedDate + "\n" +
            "Tiket:\n" + rincian + "\n" +
            "Total: " + rupiah(hitungTotal()) + "\n\n" +
            "Pesan: " + (message || "-");

        window.open(
            "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text),
            "_blank",
            "noopener,noreferrer"
        );

        showToast("Membuka WhatsApp...");
    });

    /* GALERI LIGHTBOX */
    const galleryCards = document.querySelectorAll(".gallery-card");
    const galleryImages = document.querySelectorAll(".gallery-card img");
    const lightbox = document.getElementById("lightbox");
    const lightboxImage = document.getElementById("lightbox-image");

    let currentIndex = 0;

    function showImage(index) {
        currentIndex = (index + galleryImages.length) % galleryImages.length;
        lightboxImage.src = galleryImages[currentIndex].src;
        lightboxImage.alt = galleryImages[currentIndex].alt;
    }

    function openLightbox(index) {
        showImage(index);
        lightbox.classList.add("active");
        document.body.style.overflow = "hidden";
    }

    function closeLightbox() {
        lightbox.classList.remove("active");
        document.body.style.overflow = "";
    }

    galleryCards.forEach(function (card, index) {
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");
        card.addEventListener("click", function () { openLightbox(index); });
        card.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openLightbox(index);
            }
        });
    });

    document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev").addEventListener("click", function () { showImage(currentIndex - 1); });
    document.getElementById("lightbox-next").addEventListener("click", function () { showImage(currentIndex + 1); });

    lightbox.addEventListener("click", function (event) {
        if (event.target === lightbox) closeLightbox();
    });

    /* MODAL PROFIL */
    const profileModal = document.getElementById("profile-modal");

    document.getElementById("profile-avatar").textContent = initial;
    document.getElementById("profile-name").textContent = currentUser.name;
    document.getElementById("profile-username").textContent = "@" + currentUser.username;
    document.getElementById("profile-email").textContent = currentUser.email;
    document.getElementById("profile-since").textContent =
        new Date(currentUser.createdAt).toLocaleDateString("id-ID", {
            day: "numeric", month: "long", year: "numeric"
        });

    function openProfile() { profileModal.classList.add("active"); }
    function closeProfile() { profileModal.classList.remove("active"); }

    document.getElementById("user-chip").addEventListener("click", openProfile);
    document.getElementById("profile-close").addEventListener("click", closeProfile);
    profileModal.addEventListener("click", function (e) {
        if (e.target === profileModal) closeProfile();
    });

    /* LOGOUT & HAPUS AKUN */
    function doLogout() {
        if (confirm("Apakah kamu yakin ingin keluar?")) {
            sessionStorage.removeItem("sendangSikucingWelcomed");
            Auth.logout();
        }
    }

    document.getElementById("logout-button").addEventListener("click", doLogout);
    document.getElementById("profile-logout").addEventListener("click", doLogout);

    document.getElementById("profile-delete").addEventListener("click", function () {
        if (confirm("Akun akan dihapus permanen dari perangkat ini. Lanjutkan?")) {
            sessionStorage.removeItem("sendangSikucingWelcomed");
            Auth.deleteAccount();
        }
    });

    /* KEYBOARD */
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeProfile();
            closeLightbox();
            return;
        }

        if (!lightbox.classList.contains("active")) return;

        if (event.key === "ArrowRight") showImage(currentIndex + 1);
        if (event.key === "ArrowLeft") showImage(currentIndex - 1);
    });

    /* BACK TO TOP */
    const backToTop = document.getElementById("back-to-top");

    window.addEventListener("scroll", function () {
        backToTop.classList.toggle("show", window.scrollY > 400);
    }, { passive: true });

    backToTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });

});
