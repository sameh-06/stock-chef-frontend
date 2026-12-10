const host = window.location.hostname || "127.0.0.1";
const API = "http://" + host + ":5000";

function esc(value) {
    const element = document.createElement("div");
    element.textContent = value == null ? "" : String(value);
    return element.innerHTML;
}
