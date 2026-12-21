document.addEventListener("DOMContentLoaded", () => {
    const toggle = document.getElementById("mobileNavToggle");
    const menu = document.getElementById("mobileNavMenu");
    const navbarTools = document.querySelector(".navbar-tools");
    const authActions = document.getElementById("authActions");
    const authUserArea = document.getElementById("authUserArea");

    if (!toggle || !menu || !navbarTools) return;

    const originalAuthParent = authActions?.parentNode;
    const originalAuthNext = authActions?.nextSibling;
    const originalProfileParent = authUserArea?.parentNode;
    const originalProfileNext = authUserArea?.nextSibling;

    const authContainer = document.createElement("div");
    authContainer.className = "mobile-menu-auth";
    authContainer.id = "mobileMenuAuth";

    menu.appendChild(authContainer);

    function closeMenu() {
        menu.classList.remove("is-open");
        toggle.classList.remove("is-active");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation menu");
    }

    function openMenu() {
        menu.classList.add("is-open");
        toggle.classList.add("is-active");
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Close navigation menu");
    }

    function moveAuthToMobile() {
        if (authActions) authContainer.appendChild(authActions);
        if (authUserArea) authContainer.appendChild(authUserArea);
    }

    function restoreAuthToDesktop() {
        if (authActions && originalAuthParent) {
            originalAuthParent.insertBefore(authActions, originalAuthNext);
        }

        if (authUserArea && originalProfileParent) {
            originalProfileParent.insertBefore(authUserArea, originalProfileNext);
        }
    }

    function updateLayout() {
        if (window.innerWidth <= 650) {
            moveAuthToMobile();
        } else {
            restoreAuthToDesktop();
            closeMenu();
        }
    }

    toggle.addEventListener("click", () => {
        menu.classList.contains("is-open") ? closeMenu() : openMenu();
    });

    menu.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("click", event => {
        if (!menu.contains(event.target) && !toggle.contains(event.target)) {
            closeMenu();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", updateLayout);

    updateLayout();
});
