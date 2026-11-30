(function () {
    const root = document.documentElement;
    const main = document.querySelector("main");
    const storageKey = "galexa_accessibility";
    const colorSchemePreference = window.matchMedia("(prefers-color-scheme: dark)");
    const defaults = {
        textScale: 1,
        contrast: false,
        grayscale: false,
        emphasizeControls: false,
        spacing: false,
        pauseMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        theme: "system"
    };
    let settings = { ...defaults };
    let storageAvailable = true;

    try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
        if (saved && typeof saved === "object") {
            settings = {
                ...defaults,
                ...saved,
                textScale: Math.min(2, Math.max(1, Number(saved.textScale) || 1)),
                theme: ["system", "light", "dark"].includes(saved.theme) ? saved.theme : "system"
            };
        }
    } catch (error) {
        storageAvailable = false;
    }

    const widget = document.createElement("div");
    widget.className = "accessibility-widget";
    widget.innerHTML = `
        <button class="accessibility-trigger" type="button" aria-expanded="false" aria-controls="accessibility-panel">
            <span aria-hidden="true">◉</span> Accesibilidad
        </button>
        <section class="accessibility-panel" id="accessibility-panel" aria-labelledby="accessibility-title" hidden>
            <div class="accessibility-panel-header">
                <h2 id="accessibility-title">Opciones de accesibilidad</h2>
                <button class="accessibility-close" type="button" aria-label="Cerrar opciones de accesibilidad">×</button>
            </div>
            <div class="accessibility-group" role="group" aria-label="Tamaño del texto">
                <span class="accessibility-label">Tamaño del texto</span>
                <div class="accessibility-text-controls">
                    <button type="button" data-action="text-down" aria-label="Reducir tamaño del texto">A−</button>
                    <button type="button" data-action="text-reset" aria-label="Tamaño normal del texto">A</button>
                    <button type="button" data-action="text-up" aria-label="Aumentar tamaño del texto">A+</button>
                </div>
                <span class="accessibility-scale" aria-live="polite"></span>
            </div>
            <label class="accessibility-setting">
                <span>Apariencia</span>
                <select data-setting="theme">
                    <option value="system">Automática (según el sistema)</option>
                    <option value="light">Modo claro</option>
                    <option value="dark">Modo oscuro</option>
                </select>
            </label>
            <button class="accessibility-toggle" type="button" data-setting="contrast" aria-pressed="false">Alto contraste</button>
            <button class="accessibility-toggle" type="button" data-setting="grayscale" aria-pressed="false">Escala de grises</button>
            <button class="accessibility-toggle" type="button" data-setting="emphasizeControls" aria-pressed="false">Resaltar enlaces y botones</button>
            <button class="accessibility-toggle" type="button" data-setting="spacing" aria-pressed="false">Aumentar espaciado de lectura</button>
            <button class="accessibility-toggle" type="button" data-setting="pauseMotion" aria-pressed="false">Pausar animaciones</button>
            <button class="accessibility-action" type="button" data-action="read">Leer contenido en voz alta</button>
            <button class="accessibility-action" type="button" data-action="stop-reading" hidden>Detener lectura</button>
            <button class="accessibility-reset" type="button" data-action="reset">Restablecer configuración</button>
            <p class="accessibility-status" role="status" aria-live="polite"></p>
        </section>`;

    document.body.appendChild(widget);

    const trigger = widget.querySelector(".accessibility-trigger");
    const panel = widget.querySelector(".accessibility-panel");
    const status = widget.querySelector(".accessibility-status");
    const scaleLabel = widget.querySelector(".accessibility-scale");
    const readButton = widget.querySelector('[data-action="read"]');
    const stopButton = widget.querySelector('[data-action="stop-reading"]');

    function saveSettings() {
        if (!storageAvailable) {
            status.textContent = "Los cambios se aplicarán durante esta visita, pero no se pueden guardar en este navegador.";
            return;
        }

        try {
            localStorage.setItem(storageKey, JSON.stringify(settings));
        } catch (error) {
            storageAvailable = false;
            status.textContent = "Los cambios se aplicarán durante esta visita, pero no se pueden guardar en este navegador.";
        }
    }

    function applySettings() {
        root.style.fontSize = `${settings.textScale * 100}%`;
        root.classList.toggle("a11y-high-contrast", settings.contrast);
        document.body.classList.toggle("a11y-grayscale", settings.grayscale);
        root.classList.toggle("a11y-emphasize-controls", settings.emphasizeControls);
        root.classList.toggle("a11y-readable-spacing", settings.spacing);
        root.classList.toggle("a11y-pause-motion", settings.pauseMotion);
        const resolvedTheme = settings.theme === "system"
            ? (colorSchemePreference.matches ? "dark" : "light")
            : settings.theme;
        root.style.colorScheme = resolvedTheme;
        root.classList.remove("a11y-theme-system", "a11y-theme-light", "a11y-theme-dark");
        root.classList.add(`a11y-theme-${resolvedTheme}`);

        widget.querySelectorAll("[data-setting]").forEach((control) => {
            const setting = control.dataset.setting;
            if (control instanceof HTMLSelectElement) {
                control.value = settings[setting];
            } else {
                control.setAttribute("aria-pressed", String(settings[setting]));
                control.classList.toggle("is-active", settings[setting]);
            }
        });

        scaleLabel.textContent = `${Math.round(settings.textScale * 100)}%`;
        saveSettings();
    }

    function closePanel(returnFocus) {
        panel.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        if (returnFocus) trigger.focus();
    }

    trigger.addEventListener("click", () => {
        const willOpen = panel.hidden;
        panel.hidden = !willOpen;
        trigger.setAttribute("aria-expanded", String(willOpen));
        if (willOpen) widget.querySelector(".accessibility-close").focus();
    });

    widget.querySelector(".accessibility-close").addEventListener("click", () => closePanel(true));

    widget.addEventListener("click", (event) => {
        const control = event.target.closest("[data-action]");
        if (!control) return;

        switch (control.dataset.action) {
            case "text-down":
                settings.textScale = Math.max(1, Math.round((settings.textScale - 0.25) * 100) / 100);
                applySettings();
                break;
            case "text-up":
                settings.textScale = Math.min(2, Math.round((settings.textScale + 0.25) * 100) / 100);
                applySettings();
                break;
            case "text-reset":
                settings.textScale = 1;
                applySettings();
                break;
            case "reset":
                if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                settings = { ...defaults };
                readButton.hidden = false;
                stopButton.hidden = true;
                status.textContent = "Se restablecieron las opciones de accesibilidad.";
                applySettings();
                break;
            case "read":
                if (!main || !("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
                    status.textContent = "La lectura en voz alta no está disponible en este navegador.";
                    break;
                }
                window.speechSynthesis.cancel();
                {
                    const utterance = new SpeechSynthesisUtterance(main.innerText.trim());
                    utterance.lang = document.documentElement.lang || "es";
                    utterance.onend = () => {
                        readButton.hidden = false;
                        stopButton.hidden = true;
                    };
                    utterance.onerror = () => {
                        readButton.hidden = false;
                        stopButton.hidden = true;
                        status.textContent = "No se pudo completar la lectura en voz alta.";
                    };
                    window.speechSynthesis.speak(utterance);
                    readButton.hidden = true;
                    stopButton.hidden = false;
                    status.textContent = "Lectura en voz alta iniciada.";
                }
                break;
            case "stop-reading":
                if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                readButton.hidden = false;
                stopButton.hidden = true;
                status.textContent = "Lectura detenida.";
                break;
        }
    });

    widget.querySelectorAll('[data-setting="contrast"], [data-setting="grayscale"], [data-setting="emphasizeControls"], [data-setting="spacing"], [data-setting="pauseMotion"]').forEach((control) => {
        control.addEventListener("click", () => {
            const setting = control.dataset.setting;
            settings[setting] = !settings[setting];
            applySettings();
            status.textContent = `${control.textContent.trim()}: ${settings[setting] ? "activado" : "desactivado"}.`;
        });
    });

    widget.querySelector('[data-setting="theme"]').addEventListener("change", (event) => {
        settings.theme = event.target.value;
        applySettings();
        status.textContent = `Apariencia: ${event.target.selectedOptions[0].textContent}.`;
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && !panel.hidden) closePanel(true);
    });

    const updateSystemTheme = () => {
        if (settings.theme === "system") applySettings();
    };
    if (colorSchemePreference.addEventListener) {
        colorSchemePreference.addEventListener("change", updateSystemTheme);
    } else {
        colorSchemePreference.addListener(updateSystemTheme);
    }

    applySettings();
    if (!storageAvailable) {
        status.textContent = "No se pudieron cargar o guardar preferencias en este navegador.";
    }
})();
