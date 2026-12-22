document.querySelectorAll("[data-password-toggle]").forEach(button => {
    button.addEventListener("click", () => {
        const passwordInput = document.getElementById(button.dataset.passwordToggle);
        const shouldShow = passwordInput.type === "password";

        passwordInput.type = shouldShow ? "text" : "password";
        button.textContent = shouldShow ? "Hide" : "Show";
        button.setAttribute("aria-label", shouldShow ? "Hide password" : "Show password");
        button.setAttribute("aria-pressed", String(shouldShow));
    });
});

const query = new URLSearchParams(window.location.search);
const authMessage = document.querySelector("[data-auth-message]");

if (authMessage && query.has("error")) {
    const messages = {
        invalid: "Email or password is incorrect.",
        email_taken: "An account with that email already exists.",
        invalid_registration: "Check your name, email, and password and try again."
    };
    authMessage.textContent = messages[query.get("error")] || "Something went wrong. Please try again.";
}

document.querySelectorAll("[data-auth-form]").forEach(form => {
    form.addEventListener("submit", async event => {
        event.preventDefault();

        const message = form.querySelector("[data-auth-message]");
        const mode = form.dataset.authForm;
        const submitButton = form.querySelector("[type=submit]");

        if (mode === "register") {
            const password = form.querySelector("#register-password").value;
            const confirmation = form.querySelector("#confirm-password").value;

            if (password !== confirmation) {
                form.querySelector("#confirm-password").setCustomValidity("Passwords do not match.");
                form.reportValidity();
                form.querySelector("#confirm-password").setCustomValidity("");
                return;
            }
        }

        const payload = mode === "register"
            ? {
                name: form.querySelector("#register-name").value.trim(),
                email: form.querySelector("#register-email").value.trim(),
                password: form.querySelector("#register-password").value,
                confirm_password: form.querySelector("#confirm-password").value
            }
            : {
                email: form.querySelector("#login-email").value.trim(),
                password: form.querySelector("#login-password").value,
                remember: form.querySelector("#remember-me").checked
            };

        submitButton.disabled = true;
        message.textContent = "";

        try {
            const response = await fetch(`/api/${mode}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: JSON.stringify(payload)
            });
            const result = await response.json();

            if (!response.ok) {
                message.textContent = result.error || "Please check your details and try again.";
                return;
            }

            window.location.assign("/menu.html");
        } catch {
            message.textContent = "Could not reach the cafe server. Start the Flask app and try again.";
        } finally {
            submitButton.disabled = false;
        }
    });
});

async function updateAuthNavigation() {
    try {
        const response = await fetch("/api/session", { credentials: "same-origin" });

        if (!response.ok) {
            return;
        }

        const account = await response.json();
        const authLink = document.querySelector("[data-auth-link]");
        const logoutButton = document.querySelector("[data-logout]");

        if (account.authenticated && authLink && logoutButton) {
            authLink.href = "/menu.html#cart";
            authLink.textContent = `Hi, ${account.name.split(" ")[0]}`;
            logoutButton.hidden = false;
        }
    } catch {
        // The pages can still be previewed as static files without Flask.
    }
}

document.querySelectorAll("[data-logout]").forEach(button => {
    button.addEventListener("click", async () => {
        try {
            await fetch("/api/logout", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "same-origin",
                body: "{}"
            });
        } finally {
            window.location.assign("/index.html");
        }
    });
});

updateAuthNavigation();