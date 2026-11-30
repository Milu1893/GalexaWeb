(function () {
    const token = localStorage.getItem("galexa_token");
    const rol = localStorage.getItem("galexa_rol");
    const nombre = localStorage.getItem("galexa_nombre");

    if (!token) return;

    const enlace = document.querySelector(".boton-iniciar-sesion");
    if (!enlace) return;

    if (rol === "admin") {
        enlace.textContent = "Panel administrativo";
        enlace.href = "../../admin/html/dashboard.html";
    } else if (rol === "trabajador") {
        enlace.textContent = "Control de ventas";
        enlace.href = "../../admin/html/control_ventas.html";
    } else {
        enlace.textContent = nombre ? `Hola, ${nombre}` : "Mi perfil";
        enlace.href = "perfil.html";
    }

    const cerrarSesion = document.createElement("a");
    cerrarSesion.href = "#";
    cerrarSesion.textContent = "Cerrar sesión";
    cerrarSesion.className = "boton-iniciar-sesion";
    cerrarSesion.onclick = (event) => {
        event.preventDefault();
        window.galexaCerrarSesion();
    };
    enlace.insertAdjacentElement("afterend", cerrarSesion);

    const perfilScript = document.createElement("script");
    perfilScript.textContent = `
        window.galexaCerrarSesion = async function () {
            localStorage.removeItem("galexa_token");
            localStorage.removeItem("galexa_rol");
            localStorage.removeItem("galexa_nombre");
            try {
                await fetch("https://localhost:7001/api/auth/logout", {
                    method: "POST",
                    credentials: "include"
                });
            } catch (error) {}
            window.location.href = "perfil.html";
        };
    `;
    document.head.appendChild(perfilScript);
})();
