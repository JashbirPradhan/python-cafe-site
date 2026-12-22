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

document.querySelectorAll("[data-auth-form]").forEach(form => {
    form.addEventListener("submit", event => {
        event.preventDefault();

        const message = form.querySelector("[data-auth-message]");
        const mode = form.dataset.authForm;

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

        message.textContent = mode === "login"
            ? "Sign-in is not connected yet. No account details were sent or saved."
            : "Registration is not connected yet. No account details were sent or saved.";
    });
});