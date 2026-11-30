const API_BASE_URL = "https://localhost:7001"; // Cambia al puerto de tu API en C#

document.getElementById("formRegistro").addEventListener("submit", async (event) => {
    event.preventDefault();

    const nombre = document.getElementById("nombre").value.trim();
    const correo = document.getElementById("correo").value.trim();
    const password = document.getElementById("password").value;
    const mensaje = document.getElementById("mensajeRegistro");

    mensaje.textContent = "Creando cuenta...";

    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/registro`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre, correo, password })
        });

        const data = await response.json();

        if (!response.ok) {
            mensaje.textContent = data.mensaje || "No se pudo completar el registro.";
            return;
        }

        mensaje.textContent = "Cuenta creada con éxito. Redirigiendo a iniciar sesión...";
        setTimeout(() => {
            window.location.href = "inicioSesion.html";
        }, 1200);
    } catch (error) {
        mensaje.textContent = "Error de conexión con el servidor. Verifica que la API esté ejecutándose.";
    }
});