// Kalau sudah login, langsung ke website
Auth.redirectIfLoggedIn();

const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const rememberInput = document.getElementById("remember");
const togglePassword = document.getElementById("toggle-password");
const errorMessage = document.getElementById("error-message");
const loginButton = document.getElementById("login-button");

// Tampilkan atau sembunyikan password
togglePassword.addEventListener("click", function () {
    const isPassword = passwordInput.type === "password";

    passwordInput.type = isPassword ? "text" : "password";
    togglePassword.textContent = isPassword ? "🙈" : "👁";
    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Sembunyikan password" : "Tampilkan password"
    );
});

function showError(message, needRegister) {
    errorMessage.textContent = message;

    if (needRegister) {
        const link = document.createElement("a");
        link.href = Auth.PAGES.register;
        link.textContent = " Daftar di sini";
        errorMessage.appendChild(link);
    }

    errorMessage.style.display = "block";
}

function hideError() {
    errorMessage.style.display = "none";
}

// Proses login
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const identifier = usernameInput.value.trim();
    const password = passwordInput.value;

    if (identifier === "" || password === "") {
        showError("Username/email dan password harus diisi.");
        return;
    }

    const originalLabel = loginButton.innerHTML;
    loginButton.disabled = true;
    loginButton.innerHTML = "<span>MEMERIKSA...</span>";

    const result = await Auth.login(identifier, password, rememberInput.checked);

    if (!result.ok) {
        loginButton.disabled = false;
        loginButton.innerHTML = originalLabel;
        showError(result.message, result.needRegister);
        return;
    }

    hideError();
    loginButton.innerHTML = "BERHASIL MASUK ✓";

    setTimeout(function () {
        window.location.href = Auth.PAGES.website;
    }, 500);
});

usernameInput.addEventListener("input", hideError);
passwordInput.addEventListener("input", hideError);

// Pesan setelah berhasil daftar (?registered=1)
if (new URLSearchParams(window.location.search).get("registered") === "1") {
    const info = document.createElement("p");
    info.className = "success-message";
    info.style.display = "block";
    info.textContent = "Akun berhasil dibuat. Silakan masuk.";
    loginForm.insertBefore(info, loginForm.firstChild);
}
