let cart = [];
let currentOrderId = null;
let statusTimer = null;

const sessionForm = document.getElementById("sessionForm");
const sessionSection = document.getElementById("sessionSection");
const sessionMessage = document.getElementById("sessionMessage");
const menuSection = document.getElementById("menuSection");
const result = document.getElementById("result");
const cartSection = document.getElementById("cartSection");
const cartResult = document.getElementById("cartResult");
const submitOrder = document.getElementById("submitOrder");
const orderMessage = document.getElementById("orderMessage");

sessionForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const tableNumber = Number(document.getElementById("tableNumber").value);
    const password = document.getElementById("tablePassword").value;
    sessionMessage.textContent = "Checking your table...";

    try {
        const response = await fetch(API + "/restaurant/session/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ tableNumber, password })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Could not verify the table");
        }

        sessionSection.hidden = true;
        menuSection.hidden = false;
        cartSection.hidden = false;
        document.getElementById("tableLabel").textContent = "Table " + data.tableNumber;
        await loadMenu();

    } catch (error) {
        sessionMessage.textContent = error instanceof TypeError
            ? "Cannot connect to the server. Is the backend running?"
            : error.message;
    }
});

async function loadMenu() {
    result.innerHTML = '<p class="placeholder">Loading menu...</p>';

    try {
        const response = await fetch(API + "/restaurant/menu", {
            method: "GET",
            credentials: "include"
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Could not load the menu");
        }

        if (!data.data || data.data.length === 0) {
            result.innerHTML = '<p class="placeholder">There are no available menu items right now.</p>';
            return;
        }

        result.innerHTML = data.data.map((item) => {
            return '<article class="menu-card">' +
                '<p class="eyebrow">' + esc(item.CATEGORY) + '</p>' +
                '<h3>' + esc(item.NAME) + '</h3>' +
                '<p class="muted">' + esc(item.DESCRIPTION || "Prepared fresh in our kitchen.") + '</p>' +
                '<div class="menu-card-bottom">' +
                    '<strong>' + Number(item.PRICE).toFixed(2) + ' EGP</strong>' +
                    '<button type="button" class="add-button" data-menu-id="' + esc(item.ID) + '">Add</button>' +
                '</div>' +
            '</article>';
        }).join("");

    } catch (error) {
        const message = error instanceof TypeError
            ? "Cannot connect to the server. Is the backend running?"
            : error.message;
        result.innerHTML = '<p class="error">' + esc(message) + '</p>';
    }
}

result.addEventListener("click", (event) => {
    const button = event.target.closest("[data-menu-id]");

    if (!button) {
        return;
    }

    const id = Number(button.dataset.menuId);
    const existingItem = cart.find((item) => item.menuItemId === id);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        const card = button.closest(".menu-card");
        const name = card.querySelector("h3").textContent;
        cart.push({
            menuItemId: id,
            name,
            quantity: 1,
            specialRequest: ""
        });
    }

    renderCart();
});

cartResult.addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-id]");

    if (!button) {
        return;
    }

    const id = Number(button.dataset.removeId);
    cart = cart.filter((item) => item.menuItemId !== id);
    renderCart();
});

cartResult.addEventListener("input", (event) => {
    const input = event.target.closest("[data-request-id]");

    if (!input) {
        return;
    }

    const id = Number(input.dataset.requestId);
    const item = cart.find((entry) => entry.menuItemId === id);

    if (item) {
        item.specialRequest = input.value;
    }
});

function renderCart() {
    if (cart.length === 0) {
        cartResult.innerHTML = '<p class="placeholder">Your order is empty.</p>';
        submitOrder.disabled = true;
        return;
    }

    cartResult.innerHTML = cart.map((item) => {
        return '<article class="cart-item">' +
            '<div><strong>' + esc(item.name) + '</strong>' +
            '<p class="muted">Quantity: ' + item.quantity + '</p></div>' +
            '<label>Special request<input type="text" maxlength="500" data-request-id="' +
                esc(item.menuItemId) + '" value="' + esc(item.specialRequest) + '"></label>' +
            '<button type="button" class="secondary-button" data-remove-id="' +
                esc(item.menuItemId) + '">Remove</button>' +
        '</article>';
    }).join("");

    submitOrder.disabled = false;
}

submitOrder.addEventListener("click", async () => {
    if (cart.length === 0) {
        return;
    }

    submitOrder.disabled = true;
    orderMessage.textContent = "Sending your order...";

    try {
        const response = await fetch(API + "/restaurant/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({
                items: cart.map((item) => ({
                    menuItemId: item.menuItemId,
                    quantity: item.quantity,
                    specialRequest: item.specialRequest
                }))
            })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Could not place your order");
        }

        currentOrderId = data.data.id;
        if (statusTimer) window.clearInterval(statusTimer);
        cart = [];
        renderCart();
        orderMessage.textContent = "Order #" + currentOrderId + " sent to the kitchen.";
        document.getElementById("trackingSection").hidden = false;
        document.getElementById("trackingTitle").textContent = "Order #" + currentOrderId;
        await loadOrderStatus();
        statusTimer = window.setInterval(loadOrderStatus, 5000);

    } catch (error) {
        orderMessage.textContent = error instanceof TypeError
            ? "Cannot connect to the server. Is the backend running?"
            : error.message;
        submitOrder.disabled = false;
    }
});

async function loadOrderStatus() {
    if (!currentOrderId) {
        return;
    }

    try {
        const response = await fetch(API + "/restaurant/orders/" + currentOrderId, {
            method: "GET",
            credentials: "include"
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || "Could not load order status");
        }

        document.getElementById("trackingStatus").textContent = data.data.STATUS;
        if (["served", "cancelled"].includes(data.data.STATUS) && statusTimer) {
            window.clearInterval(statusTimer);
            statusTimer = null;
        }
        document.getElementById("trackingStatus").className = "status-pill status-" + data.data.STATUS;

        document.getElementById("trackingItems").innerHTML = data.data.items.map((item) => {
            return '<p>' + esc(item.NAME) + ' × ' + esc(item.QUANTITY) +
                (item.SPECIAL_REQUEST ? '<span class="muted"> — ' + esc(item.SPECIAL_REQUEST) + '</span>' : '') +
                '</p>';
        }).join("");

    } catch (error) {
        document.getElementById("trackingStatus").textContent = error.message;
    }
}

renderCart();
