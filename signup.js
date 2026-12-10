document.getElementById("signupForm").addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;
    const signupMessage = document.getElementById("signupMessage");
    const strongPassword = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

    if (username.length < 2) {
        signupMessage.textContent = "Name must have at least 2 characters.";
        return;
    }

    if (!email.includes("@")) {
        signupMessage.textContent = "Please enter a valid email.";
        return;
    }

    if (!strongPassword.test(password)) {
        signupMessage.textContent = "Use 8+ characters with upper, lower, number and special character.";
        return;
    }

    signupMessage.textContent = "Creating administrator...";

    try {
        const response = await fetch(API + "/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Could not create administrator");
        }

        window.location.href = "home.html";

    } catch (error) {
        signupMessage.textContent = error instanceof TypeError
            ? "Could not connect to the server. Is the backend running?"
            : error.message;
    }
});
