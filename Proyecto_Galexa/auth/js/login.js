const API_BASE_URL = "https://localhost:7001"; // Cambia al puerto de tu API en C#

document.getElementById("formLogin").addEventListener("submit", async (event) => {
    event.preventDefault();

    const correo = document.getElementById("correo").value.trim();
    const password = document.getElementById("password").value;
    const tipoAcceso = document.getElementById("tipoAcceso").value;
    const mensaje = document.getElementById("mensajeLogin");

    mensaje.textContent = "Verificando credenciales...";

    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ correo, password, tipoAcceso })
        });

        const data = await response.json();

        if (!response.ok) {
            mensaje.textContent = data.mensaje || "Correo o contraseña incorrectos.";
            return;
        }

        // Guardamos datos de sesión en el navegador
        localStorage.setItem("galexa_token", data.token);
        localStorage.setItem("galexa_rol", data.rol);
        localStorage.setItem("galexa_nombre", data.nombre);

        // Separación de rutas según el rol devuelto por el backend
        const redirectUrl = data.redirectUrl || (
            data.rol === "admin"
                ? "../../admin/html/dashboard.html"
                : data.rol === "trabajador"
                    ? "../../admin/html/control_ventas.html"
                    : "../../public/html/galexa.html"
        );
        window.location.href = redirectUrl;
    } catch (error) {
        mensaje.textContent = "Error de conexión con el servidor. Verifica que la API esté ejecutándose.";
    }
});