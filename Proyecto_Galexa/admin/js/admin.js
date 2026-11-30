(function () {
    const token = localStorage.getItem("galexa_token");
    const rol = localStorage.getItem("galexa_rol");
    const interno = rol === "admin" || rol === "trabajador";
    const paginaSoloAdministrador =
        window.location.pathname.endsWith("/dashboard.html") ||
        window.location.pathname.endsWith("/gestion_productos.html");

    if (!token || !interno || (paginaSoloAdministrador && rol !== "admin")) {
        window.location.href = token
            ? rol === "trabajador"
                ? "control_ventas.html"
                : "../../public/html/galexa.html"
            : "../../auth/html/inicioSesion.html";
        return;
    }

    if (rol === "trabajador") {
        document.querySelectorAll('[data-admin-only]').forEach(elemento => elemento.remove());
    }

    window.galexaCerrarSesion = async function () {
        localStorage.removeItem("galexa_token");
        localStorage.removeItem("galexa_rol");
        localStorage.removeItem("galexa_nombre");
        try {
            await fetch("https://localhost:7001/api/auth/logout", {
                method: "POST",
                credentials: "include"
            });
        } catch (error) {
            // La sesión local se elimina aunque el servidor no esté disponible.
        }
        window.location.href = "../../public/html/galexa.html";
    };
})();