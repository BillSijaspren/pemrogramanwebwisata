/*
 * auth.js — sistem akun dengan database lokal (localStorage browser).
 *
 * Catatan: ini database di sisi browser, jadi data akun tersimpan di perangkat
 * yang dipakai mendaftar. Cocok untuk tugas/demo, bukan pengganti server
 * sungguhan. Password tidak disimpan polos, melainkan di-hash (PBKDF2).
 */
const Auth = (function () {
    // Urutan halaman: index (masuk) -> index1 (daftar) -> index2 (website).
    // Ganti nama file di SINI saja, semua halaman lain ikut menyesuaikan.
    const PAGES = {
        login: "index.html",
        register: "index1.html",
        website: "index2.html"
    };

    const USERS_KEY = "sendangSikucingUsers";
    const SESSION_KEY = "sendangSikucingSession";
    const ATTEMPT_KEY = "sendangSikucingAttempts";

    const MAX_ATTEMPTS = 5;
    const LOCK_SECONDS = 30;

    /* ---------- Database lokal ---------- */

    function readUsers() {
        try {
            const data = JSON.parse(localStorage.getItem(USERS_KEY));
            return Array.isArray(data) ? data : [];
        } catch (e) {
            return [];
        }
    }

    function writeUsers(users) {
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }

    function storageAvailable() {
        try {
            const k = "__test__";
            localStorage.setItem(k, "1");
            localStorage.removeItem(k);
            return true;
        } catch (e) {
            return false;
        }
    }

    /* ---------- Hash password ---------- */

    function toHex(buffer) {
        return Array.from(new Uint8Array(buffer))
            .map(function (b) { return b.toString(16).padStart(2, "0"); })
            .join("");
    }

    function randomSalt() {
        const bytes = new Uint8Array(16);
        if (window.crypto && crypto.getRandomValues) {
            crypto.getRandomValues(bytes);
        } else {
            for (let i = 0; i < bytes.length; i++) {
                bytes[i] = Math.floor(Math.random() * 256);
            }
        }
        return toHex(bytes);
    }

    async function hashPassword(password, salt) {
        if (window.crypto && crypto.subtle) {
            const enc = new TextEncoder();
            const key = await crypto.subtle.importKey(
                "raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]
            );
            const bits = await crypto.subtle.deriveBits(
                { name: "PBKDF2", salt: enc.encode(salt), iterations: 100000, hash: "SHA-256" },
                key,
                256
            );
            return toHex(bits);
        }

        // Cadangan untuk browser lama / konteks tidak aman (hash sederhana)
        let h = 5381;
        const text = salt + password;
        for (let i = 0; i < text.length; i++) {
            h = ((h << 5) + h + text.charCodeAt(i)) | 0;
        }
        return "fallback-" + (h >>> 0).toString(16);
    }

    /* ---------- Validasi ---------- */

    function normalize(value) {
        return String(value || "").trim().toLowerCase();
    }

    function validateRegistration(data) {
        const name = String(data.name || "").trim();
        const username = String(data.username || "").trim();
        const email = String(data.email || "").trim();
        const password = String(data.password || "");

        if (name.length < 3) {
            return { field: "name", message: "Nama lengkap minimal 3 karakter." };
        }
        if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
            return {
                field: "username",
                message: "Username 3–20 karakter, hanya huruf, angka, dan underscore (_)."
            };
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
            return { field: "email", message: "Format email belum benar." };
        }
        if (password.length < 6) {
            return { field: "password", message: "Password minimal 6 karakter." };
        }
        if (data.confirm !== undefined && data.confirm !== password) {
            return { field: "confirm", message: "Konfirmasi password tidak sama." };
        }
        return null;
    }

    function passwordStrength(password) {
        let score = 0;
        if (password.length >= 6) score++;
        if (password.length >= 10) score++;
        if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
        if (/\d/.test(password)) score++;
        if (/[^a-zA-Z0-9]/.test(password)) score++;

        if (!password) return { level: 0, label: "" };
        if (score <= 2) return { level: 1, label: "Lemah" };
        if (score <= 3) return { level: 2, label: "Cukup" };
        return { level: 3, label: "Kuat" };
    }

    /* ---------- Pembatasan percobaan login ---------- */

    function readAttempts() {
        try {
            return JSON.parse(sessionStorage.getItem(ATTEMPT_KEY)) || { count: 0, lockUntil: 0 };
        } catch (e) {
            return { count: 0, lockUntil: 0 };
        }
    }

    function writeAttempts(state) {
        sessionStorage.setItem(ATTEMPT_KEY, JSON.stringify(state));
    }

    function lockRemaining() {
        const state = readAttempts();
        const left = Math.ceil((state.lockUntil - Date.now()) / 1000);
        return left > 0 ? left : 0;
    }

    /* ---------- Register ---------- */

    async function register(data) {
        if (!storageAvailable()) {
            return { ok: false, message: "Penyimpanan browser tidak tersedia. Nonaktifkan mode privat lalu coba lagi." };
        }

        const problem = validateRegistration(data);
        if (problem) {
            return { ok: false, field: problem.field, message: problem.message };
        }

        const users = readUsers();
        const usernameKey = normalize(data.username);
        const emailKey = normalize(data.email);

        if (users.some(function (u) { return u.usernameKey === usernameKey; })) {
            return { ok: false, field: "username", message: "Username sudah dipakai, pilih yang lain." };
        }
        if (users.some(function (u) { return u.emailKey === emailKey; })) {
            return { ok: false, field: "email", message: "Email sudah terdaftar. Silakan masuk." };
        }

        const salt = randomSalt();
        const passHash = await hashPassword(data.password, salt);

        users.push({
            id: "u" + Date.now().toString(36) + salt.slice(0, 4),
            name: data.name.trim(),
            username: data.username.trim(),
            usernameKey: usernameKey,
            email: data.email.trim(),
            emailKey: emailKey,
            salt: salt,
            passHash: passHash,
            createdAt: new Date().toISOString()
        });

        writeUsers(users);
        return { ok: true };
    }

    /* ---------- Login ---------- */

    async function login(identifier, password, remember) {
        if (!storageAvailable()) {
            return { ok: false, message: "Penyimpanan browser tidak tersedia. Nonaktifkan mode privat lalu coba lagi." };
        }

        const left = lockRemaining();
        if (left > 0) {
            return { ok: false, message: "Terlalu banyak percobaan. Coba lagi dalam " + left + " detik." };
        }

        const key = normalize(identifier);
        const users = readUsers();

        if (users.length === 0) {
            return { ok: false, needRegister: true, message: "Belum ada akun terdaftar. Silakan daftar terlebih dahulu." };
        }

        const user = users.find(function (u) {
            return u.usernameKey === key || u.emailKey === key;
        });

        if (!user) {
            return { ok: false, needRegister: true, message: "Akun tidak ditemukan. Silakan daftar terlebih dahulu." };
        }

        const hash = await hashPassword(password, user.salt);

        if (hash !== user.passHash) {
            const state = readAttempts();
            state.count += 1;

            if (state.count >= MAX_ATTEMPTS) {
                state.count = 0;
                state.lockUntil = Date.now() + LOCK_SECONDS * 1000;
                writeAttempts(state);
                return { ok: false, message: "Password salah 5 kali. Coba lagi dalam " + LOCK_SECONDS + " detik." };
            }

            writeAttempts(state);
            return {
                ok: false,
                message: "Password salah. Sisa percobaan: " + (MAX_ATTEMPTS - state.count) + "."
            };
        }

        writeAttempts({ count: 0, lockUntil: 0 });

        const session = { id: user.id, at: Date.now() };
        clearSession();
        (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));

        return { ok: true, user: publicUser(user) };
    }

    /* ---------- Sesi ---------- */

    function publicUser(user) {
        return {
            id: user.id,
            name: user.name,
            username: user.username,
            email: user.email,
            createdAt: user.createdAt
        };
    }

    function readSession() {
        const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
        if (!raw) return null;
        try {
            return JSON.parse(raw);
        } catch (e) {
            return null;
        }
    }

    function clearSession() {
        try {
            sessionStorage.removeItem(SESSION_KEY);
            localStorage.removeItem(SESSION_KEY);
        } catch (e) { /* abaikan */ }
    }

    function currentUser() {
        try {
            const session = readSession();
            if (!session) return null;
            const user = readUsers().find(function (u) { return u.id === session.id; });
            if (!user) {
                clearSession();
                return null;
            }
            return publicUser(user);
        } catch (e) {
            return null;
        }
    }

    // Dipanggil di halaman yang wajib login
    function guard() {
        if (!currentUser()) {
            window.location.replace(PAGES.login);
        }
    }

    // Dipanggil di halaman login/daftar: kalau sudah masuk, langsung ke website
    function redirectIfLoggedIn() {
        if (currentUser()) {
            window.location.replace(PAGES.website);
        }
    }

    function logout() {
        clearSession();
        window.location.replace(PAGES.login);
    }

    function deleteAccount() {
        const user = currentUser();
        if (!user) return;
        writeUsers(readUsers().filter(function (u) { return u.id !== user.id; }));
        clearSession();
        window.location.replace(PAGES.register);
    }

    return {
        PAGES: PAGES,
        register: register,
        login: login,
        logout: logout,
        guard: guard,
        redirectIfLoggedIn: redirectIfLoggedIn,
        currentUser: currentUser,
        deleteAccount: deleteAccount,
        passwordStrength: passwordStrength
    };
})();
