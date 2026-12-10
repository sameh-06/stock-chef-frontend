document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const loginMessage = document.getElementById("loginMessage");

    if (!email.includes("@") || !password) {
        loginMessage.textContent = "Please provide a valid email and password.";
        return;
    }

    loginMessage.textContent = "Signing in...";

    try {
        const response = await fetch(API + "/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ email, password })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        window.location.href = "home.html";

    } catch (error) {
        loginMessage.textContent = error instanceof TypeError
            ? "Could not connect to the server. Is the backend running?"
            : error.message;
    }
});
