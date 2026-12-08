/*
 * keramaian.js - Status keramaian Pantai Sendang Sikucing
 *
 * Aturan:
 *   Sepi          (< 50% kapasitas)  -> pengunjung dipersilakan datang
 *   Ramai         (50% - 84%)        -> masih boleh datang
 *   Hampir penuh  (85% - 99%)        -> kuota terbatas
 *   Penuh         (100%)             -> TIDAK bisa datang / memesan tiket
 *
 * Data di sini adalah SIMULASI (website tugas, belum terhubung ke sensor
 * atau database pengelola). Untuk presentasi, gunakan "Mode demo" pada kartu
 * Kondisi Pantai untuk memaksa status Sepi / Ramai / Penuh.
 *
 * Mau ganti kapasitas? Ubah KAPASITAS di bawah.
 */
const Keramaian = (function () {
    "use strict";

    const KAPASITAS = 500;
    const KUNCI_DEMO = "sendangKeramaianDemo";
    const KUNCI_POPUP = "sendangKeramaianPopup";
    const DEMO_PERSEN = { sepi: 0.25, ramai: 0.65, penuh: 1 };
    // Urutan getDay(): Minggu, Senin, ..., Sabtu. Minggu paling ramai (sering penuh)
    const POLA_HARI = [1.08, 0.30, 0.28, 0.32, 0.38, 0.62, 0.90];

    function bacaDemo() {
        try { return localStorage.getItem(KUNCI_DEMO) || "auto"; }
        catch (e) { return "auto"; }
    }

    function simpanDemo(nilai) {
        try { localStorage.setItem(KUNCI_DEMO, nilai); } catch (e) { /* abaikan */ }
    }

    function hash(teks) {
        let h = 0;
        for (let i = 0; i < teks.length; i++) {
            h = (h * 31 + teks.charCodeAt(i)) >>> 0;
        }
        return h;
    }

    function tanggalHariIni() {
        const d = new Date();
        return d.getFullYear() + "-" +
            String(d.getMonth() + 1).padStart(2, "0") + "-" +
            String(d.getDate()).padStart(2, "0");
    }

    // Kurva keramaian sepanjang hari (untuk "kondisi saat ini")
    function kurvaJam(jam) {
        if (jam < 6) return 0.05;
        if (jam < 9) return 0.45;
        if (jam < 16) return 1;
        if (jam < 18) return 0.75;
        return 0.35;
    }

    function persenUntuk(tanggal) {
        const demo = bacaDemo();
        if (DEMO_PERSEN[demo] !== undefined) return DEMO_PERSEN[demo];

        const hari = new Date(tanggal + "T00:00:00").getDay();
        const noise = ((hash(tanggal) % 21) - 10) / 100;    // -0.10 .. +0.10
        let persen = POLA_HARI[hari] + noise;

        if (tanggal === tanggalHariIni()) {
            persen *= kurvaJam(new Date().getHours());
        }
        return Math.min(Math.max(persen, 0.03), 1);
    }

    function statusFor(tanggal) {
        const tgl = tanggal || tanggalHariIni();
        const persen = persenUntuk(tgl);
        const pengunjung = Math.min(Math.round(persen * KAPASITAS), KAPASITAS);
        const sisa = KAPASITAS - pengunjung;
        const pct = Math.round((pengunjung / KAPASITAS) * 100);

        let level = "sepi";
        let label = "Pantai Sepi";
        let pesan = "Suasana lengang dan nyaman. Silakan datang!";

        if (pct >= 100) {
            level = "penuh";
            label = "Pantai Penuh";
            pesan = "Pantai sedang penuh pengunjung dan tidak bisa menerima kunjungan baru. Silakan pilih waktu atau tanggal lain.";
        } else if (pct >= 85) {
            level = "hampir";
            label = "Hampir Penuh";
            pesan = "Kuota hampir habis. Sebaiknya segera pesan tiket sebelum penuh.";
        } else if (pct >= 50) {
            level = "ramai";
            label = "Pantai Ramai";
            pesan = "Cukup ramai, tetapi pantai masih bisa dikunjungi.";
        }

        return {
            tanggal: tgl, pct: pct, pengunjung: pengunjung, sisa: sisa,
            kapasitas: KAPASITAS, level: level, label: label, pesan: pesan,
            penuh: level === "penuh",
            hariIni: tgl === tanggalHariIni()
        };
    }

    function format(tanggal) {
        return new Date(tanggal + "T00:00:00").toLocaleDateString("id-ID", {
            weekday: "long", day: "numeric", month: "long", year: "numeric"
        });
    }

    const ikon = { sepi: "🟢", ramai: "🟡", hampir: "🟠", penuh: "🔴" };

    /* ---------- tampilan ---------- */
    function $(id) { return document.getElementById(id); }

    function renderKartu() {
        const s = statusFor();
        const kartu = $("crowd-card");
        if (!kartu) return s;

        kartu.dataset.level = s.level;
        $("crowd-badge").textContent = ikon[s.level] + " " + s.label;
        $("crowd-count").textContent = s.pengunjung + " / " + s.kapasitas + " pengunjung";
        $("crowd-message").textContent = s.pesan;
        $("crowd-fill").style.width = s.pct + "%";
        $("crowd-bar").setAttribute("aria-valuenow", String(s.pct));
        $("crowd-percent").textContent = s.pct + "%";
        $("crowd-quota").textContent = s.penuh
            ? "Kuota hari ini habis"
            : "Sisa kuota: " + s.sisa + " orang";

        const pang = $("stage-status");
        if (pang) {
            pang.dataset.level = s.level;
            $("stage-status-text").textContent = s.label;
        }

        const sisi = $("side-status");
        if (sisi) {
            sisi.dataset.level = s.level;
            $("side-status-text").textContent = s.label;
        }

        const chip = $("crowd-chip");
        if (chip) {
            chip.dataset.level = s.level;
            $("crowd-chip-text").textContent = s.label + (s.penuh ? " · Belum bisa dikunjungi" : " · Silakan datang");
        }
        return s;
    }

    function renderTanggal() {
        const input = $("visit-date");
        const info = $("date-crowd");
        const tombol = document.querySelector(".submit-btn");
        if (!input || !info) return;

        if (!input.value) {
            info.hidden = true;
            if (tombol) tombol.classList.remove("blocked");
            return;
        }

        const s = statusFor(input.value);
        info.hidden = false;
        info.dataset.level = s.level;
        info.textContent = ikon[s.level] + " " + s.label + " — " +
            (s.penuh ? "tidak bisa memesan di tanggal ini" : "sisa kuota " + s.sisa + " orang");
        if (tombol) tombol.classList.toggle("blocked", s.penuh);
    }

    function bukaModal(tanggal) {
        const s = statusFor(tanggal);
        const modal = $("crowd-modal");
        if (!modal) return;

        modal.dataset.level = s.level;
        $("crowd-modal-icon").textContent = s.penuh ? "🚫" : "🏖️";
        $("crowd-modal-title").textContent = s.penuh ? "Mohon Maaf, Pantai Penuh" : s.label;
        $("crowd-modal-text").textContent = s.pesan;
        $("crowd-modal-date").textContent = (s.hariIni ? "Kondisi saat ini · " : "Perkiraan · ") + format(s.tanggal);
        $("crowd-modal-count").textContent = s.pengunjung + " dari " + s.kapasitas + " pengunjung (" + s.pct + "%)";
        modal.classList.add("active");
    }

    function tutupModal() {
        const modal = $("crowd-modal");
        if (modal) modal.classList.remove("active");
    }

    function perbaruiSemua() {
        const s = renderKartu();
        renderTanggal();
        return s;
    }

    function init() {
        const s = perbaruiSemua();

        const pilih = $("crowd-demo");
        if (pilih) {
            pilih.value = bacaDemo();
            pilih.addEventListener("change", function () {
                simpanDemo(pilih.value);
                const baru = perbaruiSemua();
                if (baru.penuh) bukaModal(); // tampilkan "prompt" saat penuh
            });
        }

        const tanggal = $("visit-date");
        if (tanggal) {
            tanggal.addEventListener("change", function () {
                renderTanggal();
                if (tanggal.value && statusFor(tanggal.value).penuh) bukaModal(tanggal.value);
            });
        }

        ["crowd-modal-close", "crowd-modal-ok"].forEach(function (id) {
            const el = $(id);
            if (el) el.addEventListener("click", tutupModal);
        });

        const modal = $("crowd-modal");
        if (modal) {
            modal.addEventListener("click", function (e) {
                if (e.target === modal) tutupModal();
            });
        }

        const ganti = $("crowd-modal-change");
        if (ganti) {
            ganti.addEventListener("click", function () {
                tutupModal();
                if (tanggal) {
                    tanggal.value = "";
                    renderTanggal();
                    tanggal.scrollIntoView({ behavior: "smooth", block: "center" });
                    tanggal.focus({ preventScroll: true });
                }
            });
        }

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") tutupModal();
        });

        // Prompt otomatis sekali per sesi jika pantai sedang penuh
        let sudah = false;
        try { sudah = sessionStorage.getItem(KUNCI_POPUP) === "1"; } catch (e) { /* abaikan */ }
        if (s.penuh && !sudah) {
            try { sessionStorage.setItem(KUNCI_POPUP, "1"); } catch (e) { /* abaikan */ }
            setTimeout(function () { bukaModal(); }, 1200);
        }

        // Perbarui otomatis tiap menit
        setInterval(perbaruiSemua, 60000);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

    return { statusFor: statusFor, openModal: bukaModal, closeModal: tutupModal, KAPASITAS: KAPASITAS };
})();
