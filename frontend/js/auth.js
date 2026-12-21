const AUTH_API_BASE = window.PHISHGUARD_API_BASE;

const authModal = document.getElementById("authModal");
const authForm = document.getElementById("authForm");
const authMessage = document.getElementById("authMessage");
const authName = document.getElementById("authName");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authNameGroup = document.getElementById("authNameGroup");
const authModalTitle = document.getElementById("authModalTitle");
const authModalSubtitle = document.getElementById("authModalSubtitle");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const authSwitchText = document.getElementById("authSwitchText");
const switchAuthMode = document.getElementById("switchAuthMode");

const openLoginBtn = document.getElementById("openLoginBtn");
const openRegisterBtn = document.getElementById("openRegisterBtn");
const closeAuthBtn = document.getElementById("closeAuthBtn");
const authBackdrop = document.getElementById("authBackdrop");
const logoutBtn = document.getElementById("logoutBtn");

const authActions = document.getElementById("authActions");
const authUserArea = document.getElementById("authUserArea");
const authProfileButton = document.getElementById("authProfileButton");
const authProfileDropdown = document.getElementById("authProfileDropdown");
const authAvatar = document.getElementById("authAvatar");
const authDropdownAvatar = document.getElementById("authDropdownAvatar");
const authDropdownName = document.getElementById("authDropdownName");
const authDropdownEmail = document.getElementById("authDropdownEmail");

let authMode = "login";

function openAuthModal(mode = "login") {
    authMode = mode;
    updateAuthForm();

    authMessage.textContent = "";
    authForm.reset();

    authModal.hidden = false;
    document.body.style.overflow = "hidden";

    setTimeout(() => {
        (authMode === "register" ? authName : authEmail).focus();
    }, 50);
}

function closeAuthModal() {
    authModal.hidden = true;
    document.body.style.overflow = "";
    authMessage.textContent = "";
    authForm.reset();
}

function updateAuthForm() {
    const isRegister = authMode === "register";

    authModalTitle.textContent = isRegister
        ? "Create Your Account"
        : "Welcome to PhishGuard AI";

    authModalSubtitle.textContent = isRegister
        ? "Register to get started"
        : "Sign in to your account";

    authNameGroup.hidden = !isRegister;
    authName.required = isRegister;

    authPassword.autocomplete = isRegister
        ? "new-password"
        : "current-password";

    authSubmitBtn.textContent = isRegister
        ? "Create Account"
        : "Login";

    authSwitchText.firstChild.textContent = isRegister
        ? "Already have an account? "
        : "Don't have an account? ";

    switchAuthMode.textContent = isRegister
        ? "Login"
        : "Register";
}

function setAuthMessage(message, isSuccess = false) {
    authMessage.textContent = message;
    authMessage.style.color = isSuccess ? "#86efac" : "#fca5a5";
}

function updateAuthUI(user) {
    if (user) {
        const name = user.name || user.email || "User";
        const initial = name.trim().charAt(0).toUpperCase() || "U";

        authActions.hidden = true;
        authUserArea.hidden = false;

        authAvatar.textContent = initial;
        authDropdownAvatar.textContent = initial;
        authDropdownName.textContent = name;
        authDropdownEmail.textContent = user.email || "";

    } else {
        authActions.hidden = false;
        authUserArea.hidden = true;

        authAvatar.textContent = "U";
        authDropdownAvatar.textContent = "U";
        authDropdownName.textContent = "User";
        authDropdownEmail.textContent = "";

        closeProfileDropdown();
    }
}

function closeProfileDropdown() {
    authProfileDropdown.hidden = true;
    authProfileButton.setAttribute("aria-expanded", "false");
}

function toggleProfileDropdown() {
    const isOpen = authProfileDropdown.hidden;

    authProfileDropdown.hidden = !isOpen;
    authProfileButton.setAttribute("aria-expanded", String(isOpen));
}

async function verifyAuthSession() {
    const token = sessionStorage.getItem("phishguardAuthToken");

    if (!token) {
        updateAuthUI(null);
        return;
    }

    try {
        const response = await fetch(`${AUTH_API_BASE}/api/auth/me`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Session expired.");
        }

        updateAuthUI(data.user);
    } catch (error) {
        sessionStorage.removeItem("phishguardAuthToken");
        updateAuthUI(null);
        console.warn("Authentication session:", error.message);
    }
}

async function handleAuthSubmit(event) {
    event.preventDefault();

    const isRegister = authMode === "register";

    const payload = {
        email: authEmail.value.trim(),
        password: authPassword.value
    };

    if (isRegister) {
        payload.name = authName.value.trim();
    }

    if (isRegister && !payload.name) {
        setAuthMessage("Please enter your full name.");
        return;
    }

    if (payload.password.length < 8) {
        setAuthMessage("Password must contain at least 8 characters.");
        return;
    }

    if (new TextEncoder().encode(payload.password).length > 72) {
        setAuthMessage("Password is too long. Maximum is 72 UTF-8 bytes.");
        return;
    }

    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = "Please wait...";
    setAuthMessage("");

    try {
        const endpoint = isRegister ? "register" : "login";

        const response = await fetch(
            `${AUTH_API_BASE}/api/auth/${endpoint}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || data.message || "Authentication failed.");
        }

        if (!data.token || !data.user) {
            throw new Error("The server returned an incomplete response.");
        }

        sessionStorage.setItem("phishguardAuthToken", data.token);

        updateAuthUI(data.user);
        closeAuthModal();

        alert(isRegister
            ? "Account created successfully! Welcome to PhishGuard AI."
            : "Login successful! Welcome back.");

    } catch (error) {
        setAuthMessage(error.message || "Unable to connect to the server.");
    } finally {
        authSubmitBtn.disabled = false;
        updateAuthForm();
    }
}

openLoginBtn.addEventListener("click", () => openAuthModal("login"));
openRegisterBtn.addEventListener("click", () => openAuthModal("register"));

closeAuthBtn.addEventListener("click", closeAuthModal);
authBackdrop.addEventListener("click", closeAuthModal);

switchAuthMode.addEventListener("click", () => {
    openAuthModal(authMode === "login" ? "register" : "login");
});

authForm.addEventListener("submit", handleAuthSubmit);

authProfileButton.addEventListener("click", toggleProfileDropdown);

document.addEventListener("click", (event) => {
    if (!authUserArea.contains(event.target)) {
        closeProfileDropdown();
    }
});

authProfileDropdown.querySelectorAll(".auth-dropdown-link").forEach(link => {
    link.addEventListener("click", closeProfileDropdown);
});

logoutBtn.addEventListener("click", () => {
    sessionStorage.removeItem("phishguardAuthToken");
    updateAuthUI(null);
    alert("You have been logged out successfully.");
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !authModal.hidden) {
        closeAuthModal();
    }
});

verifyAuthSession();
