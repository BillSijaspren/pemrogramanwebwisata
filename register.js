Auth.redirectIfLoggedIn();

const form = document.getElementById("register-form");
const button = document.getElementById("register-button");
const generalError = document.getElementById("error-message");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("toggle-password");
const strength = document.getElementById("strength");
const strengthLabel = document.getElementById("strength-label");

const fields = ["name", "username", "email", "password", "confirm"];

function setFieldError(field, message) {
    const group = document.getElementById(field).closest(".form-group");
    const small = document.getElementById("error-" + field);

    if (message) {
        group.classList.add("invalid");
        small.textContent = message;
    } else {
        group.classList.remove("invalid");
        small.textContent = "";
    }
}

function clearErrors() {
    fields.forEach(function (f) { setFieldError(f, ""); });
    generalError.style.display = "none";
}

// Tampilkan / sembunyikan password
togglePassword.addEventListener("click", function () {
    const isPassword = passwordInput.type === "password";
    passwordInput.type = isPassword ? "text" : "password";
    togglePassword.textContent = isPassword ? "🙈" : "👁";
    togglePassword.setAttribute(
        "aria-label",
        isPassword ? "Sembunyikan password" : "Tampilkan password"
    );
});

// Indikator kekuatan password
passwordInput.addEventListener("input", function () {
    const result = Auth.passwordStrength(passwordInput.value);
    strength.dataset.level = result.level;
    strengthLabel.textContent = result.label;
});

// Hapus error field saat mengetik
fields.forEach(function (f) {
    document.getElementById(f).addEventListener("input", function () {
        setFieldError(f, "");
        generalError.style.display = "none";
    });
});

form.addEventListener("submit", async function (event) {
    event.preventDefault();
    clearErrors();

    const data = {};
    fields.forEach(function (f) { data[f] = document.getElementById(f).value; });

    const label = button.innerHTML;
    button.disabled = true;
    button.innerHTML = "<span>MEMPROSES...</span>";

    const result = await Auth.register(data);

    if (!result.ok) {
        button.disabled = false;
        button.innerHTML = label;

        if (result.field) {
            setFieldError(result.field, result.message);
            document.getElementById(result.field).focus();
        } else {
            generalError.textContent = result.message;
            generalError.style.display = "block";
        }
        return;
    }

    button.innerHTML = "AKUN BERHASIL DIBUAT ✓";

    setTimeout(function () {
        window.location.href = Auth.PAGES.login + "?registered=1";
    }, 700);
});
