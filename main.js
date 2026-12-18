/**
 * TimeTable Genie — Client-side navigation & responsive UI helpers
 */
document.addEventListener("DOMContentLoaded", () => {
    const sidebarEl = document.getElementById("appSidebar");
    if (sidebarEl && typeof bootstrap !== "undefined") {
        // Close mobile offcanvas sidebar automatically after clicking a navigation link
        const navLinks = sidebarEl.querySelectorAll(".tg-sidebar-link");
        navLinks.forEach((link) => {
            link.addEventListener("click", () => {
                if (window.innerWidth < 992) {
                    const offcanvasInstance = bootstrap.Offcanvas.getInstance(sidebarEl);
                    if (offcanvasInstance) {
                        offcanvasInstance.hide();
                    }
                }
            });
        });
    }

    // Password visibility toggle on common login page
    const toggleBtn = document.getElementById("togglePasswordBtn");
    const passwordInput = document.getElementById("password");
    if (toggleBtn && passwordInput) {
        toggleBtn.addEventListener("click", () => {
            const isHidden = passwordInput.type === "password";
            passwordInput.type = isHidden ? "text" : "password";
            toggleBtn.innerHTML = isHidden
                ? '<i class="bi bi-eye-slash"></i>'
                : '<i class="bi bi-eye"></i>';
        });
    }
});
