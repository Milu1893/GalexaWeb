function alternarMenu(btn) {
    const menu = document.getElementById('menu');
    if (!menu) return;
    const abierto = menu.classList.toggle('abierto');
    btn.setAttribute('aria-expanded', abierto);
}

const STORAGE_KEY = 'galexa_control_ventas_v1';

const datosIniciales = {
    productos: [
        { codigo: 'GLX-101', nombre: 'Refrigeradora No Frost 300 L', precio: 1499, stock: 5, emoji: '🧊' },
        { codigo: 'GLX-102', nombre: 'Smart TV 55" 4K UHD', precio: 1799, stock: 2, emoji: '📺' },
        { codigo: 'GLX-103', nombre: 'Lavadora Carga Frontal 11 kg', precio: 1699, stock: 4, emoji: '🧺' },
        { codigo: 'GLX-104', nombre: 'Microondas Digital 25 L', precio: 329, stock: 0, emoji: '🍳' }
    ],
    correlativo: 3,
    ventas: [
        {
            codigo: 'VTA-001',
            cliente: 'Carlos Mendoza',
            doc: '41298563',
            comprobante: 'Boleta',
            canal: 'Presencial',
            items: [{ codigo: 'GLX-101', nombre: 'Refrigeradora No Frost 300 L', cant: 1, precio: 1499 }],
            pago: 'Contado',
            total: 1499,
            estado: 'Registrada'
        },
        {
            codigo: 'VTA-002',
            cliente: 'Emilia Ramírez',
            doc: '45871236',
            comprobante: 'Boleta',
            canal: 'Digital',
            items: [{ codigo: 'GLX-102', nombre: 'Smart TV 55" 4K UHD', cant: 1, precio: 1799 }],
            pago: 'Cuotas (3x)',
            total: 1799,
            estado: 'Registrada'
        }
    ]
};

function cargarEstado() {
    try {
        const guardado = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (guardado && Array.isArray(guardado.productos) && Array.isArray(guardado.ventas)) {
            return guardado;
        }
    } catch (e) {
        // Si falla el acceso a localStorage, se usan los datos iniciales
    }
    return JSON.parse(JSON.stringify(datosIniciales));
}

function guardarEstado() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
        productos: productosDisponibles,
        correlativo,
        ventas: historialVentas
    }));
}

let estadoApp = cargarEstado();
let productosDisponibles = estadoApp.productos;
let correlativo = estadoApp.correlativo;
let historialVentas = estadoApp.ventas;
let canasta = [];
let filtroActualHistorial = 'todos';

function reiniciarDemoVentas() {
    if (!confirm('¿Restaurar los productos y el historial de ventas a sus valores iniciales?')) return;
    localStorage.removeItem(STORAGE_KEY);
    estadoApp = JSON.parse(JSON.stringify(datosIniciales));
    productosDisponibles = estadoApp.productos;
    correlativo = estadoApp.correlativo;
    historialVentas = estadoApp.ventas;
    canasta = [];
    document.getElementById('comprobanteBox').classList.remove('visible');
    mostrarAviso('ok', 'Datos de demostración restaurados.');
    pintarProductosVenta();
    pintarCanasta();
    pintarHistorial();
    actualizarResumen();
}

function mostrarAviso(tipo, texto) {
    const el = document.getElementById('avisoVenta');
    el.className = `aviso-validacion visible ${tipo === 'error' ? 'aviso-error' : 'aviso-ok'}`;
    el.textContent = texto;
}

function limpiarAviso() {
    const el = document.getElementById('avisoVenta');
    el.className = 'aviso-validacion';
    el.textContent = '';
}

function actualizarReglasDocumento() {
    const tipo = document.getElementById('comprobanteVenta').value;
    const inputDoc = document.getElementById('docCliente');
    const lblDoc = document.getElementById('lblDocumento');
    const lblCliente = document.getElementById('lblCliente');
    const inputCliente = document.getElementById('nombreCliente');

    inputDoc.value = '';
    if (tipo === 'Factura') {
        lblDoc.textContent = 'RUC (11 dígitos) *';
        inputDoc.maxLength = 11;
        inputDoc.pattern = '(10|20)\\d{9}';
        inputDoc.placeholder = '20123456789';
        lblCliente.textContent = 'Razón social *';
        inputCliente.placeholder = 'Empresa S.A.C.';
    } else {
        lblDoc.textContent = 'DNI (8 dígitos) *';
        inputDoc.maxLength = 8;
        inputDoc.pattern = '\\d{8}';
        inputDoc.placeholder = '12345678';
        lblCliente.textContent = 'Cliente *';
        inputCliente.placeholder = 'Nombre y apellidos';
    }
}

function etiquetaStock(stock) {
    if (stock <= 0) return `<span class="estado-stock stock-cero">Sin stock (0)</span>`;
    if (stock <= 2) return `<span class="estado-stock stock-bajo">Stock bajo (${stock})</span>`;
    return `<span class="estado-stock stock-ok">Disponible (${stock})</span>`;
}

function pintarProductosVenta() {
    const q = document.getElementById('buscarVenta').value.trim().toLowerCase();
    const cont = document.getElementById('listaProductosVenta');

    const lista = productosDisponibles.filter(p =>
        !q || p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q)
    );

    if (lista.length === 0) {
        cont.innerHTML = `<p style="grid-column:1/-1; color:#666;">No se encontraron productos.</p>`;
        return;
    }

    cont.innerHTML = lista.map(p => {
        const agotado = p.stock <= 0;
        return `
            <div class="item-producto-venta ${agotado ? 'sin-stock' : ''}">
                <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px;">
                        <small style="color:#666; font-weight:700;">${p.codigo}</small>
                        ${etiquetaStock(p.stock)}
                    </div>
                    <strong style="display:block; color:var(--color-negroPuro); font-size:0.95rem;">${p.emoji} ${p.nombre}</strong>
                    <span style="display:block; margin-top:4px; font-weight:800; color:var(--color-magentaOscuro);">S/ ${p.precio.toFixed(2)}</span>
                </div>
                <button type="button" class="btn-galexa" style="width:100%; justify-content:center; padding:9px 14px; font-size:0.85rem; ${agotado ? 'opacity:0.55; cursor:not-allowed;' : ''}"
                    ${agotado ? 'disabled' : `onclick="agregarProductoVenta('${p.codigo}')"`}>
                    ${agotado ? 'Sin stock' : 'Agregar'}
                </button>
            </div>
        `;
    }).join('');
}

function limpiarBusquedaVenta() {
    document.getElementById('buscarVenta').value = '';
    pintarProductosVenta();
}

function agregarProductoVenta(codigo) {
    limpiarAviso();
    const prod = productosDisponibles.find(p => p.codigo === codigo);
    if (!prod || prod.stock <= 0) {
        mostrarAviso('error', 'No se puede vender un producto sin existencia disponible.');
        return;
    }
    const actual = canasta.find(i => i.codigo === codigo);
    const cantActual = actual ? actual.cant : 0;
    if (cantActual + 1 > prod.stock) {
        mostrarAviso('error', `Stock insuficiente para ${prod.nombre}. Máximo disponible: ${prod.stock}.`);
        return;
    }
    if (actual) actual.cant += 1;
    else canasta.push({ codigo: prod.codigo, nombre: prod.nombre, precio: prod.precio, cant: 1 });
    pintarCanasta();
}

function modificarCantCanasta(codigo, delta) {
    limpiarAviso();
    const prod = productosDisponibles.find(p => p.codigo === codigo);
    const idx = canasta.findIndex(i => i.codigo === codigo);
    if (idx === -1) return;

    const nueva = canasta[idx].cant + delta;
    if (nueva <= 0) {
        canasta.splice(idx, 1);
    } else if (prod && nueva > prod.stock) {
        mostrarAviso('error', `Solo quedan ${prod.stock} unidad(es) de ${prod.nombre}.`);
        return;
    } else {
        canasta[idx].cant = nueva;
    }
    pintarCanasta();
}

function cambiarModalidadPago() {
    const pago = document.getElementById('tipoPago').value;
    document.getElementById('selectorCuotas').style.display = pago === 'Cuotas' ? 'block' : 'none';
    actualizarTotalesVenta();
}

function obtenerTotalVenta() {
    const total = canasta.reduce((acc, i) => acc + i.precio * i.cant, 0);
    const pago = document.getElementById('tipoPago').value;
    const cuotas = parseInt(document.getElementById('cantidadCuotas').value, 10);
    return { total, cuotas, pago };
}

function actualizarTotalesVenta() {
    const { total, cuotas, pago } = obtenerTotalVenta();
    document.getElementById('totalVenta').textContent = `S/ ${total.toFixed(2)}`;
    if (pago === 'Cuotas') {
        document.getElementById('infoCuota').textContent = total > 0
            ? `${cuotas} cuotas sin interés de S/ ${(total / cuotas).toFixed(2)} c/u`
            : 'Agrega productos para calcular el valor de cada cuota.';
    }
}

function pintarCanasta() {
    const cont = document.getElementById('detalleCanasta');
    if (canasta.length === 0) {
        cont.innerHTML = `<p style="margin:10px 0 0; font-size:0.88rem; color:#666;">Sin productos seleccionados.</p>`;
        actualizarTotalesVenta();
        return;
    }
    cont.innerHTML = canasta.map(i => `
        <div class="fila-canasta">
            <div>
                <strong style="color:var(--color-negroPuro);">${i.nombre}</strong>
                <small style="display:block; color:#666;">S/ ${(i.precio * i.cant).toFixed(2)}</small>
            </div>
            <div style="display:flex; align-items:center; gap:6px;">
                <button type="button" class="btn-cant" aria-label="Disminuir cantidad" onclick="modificarCantCanasta('${i.codigo}', -1)">−</button>
                <strong style="min-width:18px; text-align:center;">${i.cant}</strong>
                <button type="button" class="btn-cant" aria-label="Aumentar cantidad" onclick="modificarCantCanasta('${i.codigo}', 1)">+</button>
            </div>
        </div>
    `).join('');
    actualizarTotalesVenta();
}

function registrarVenta(e) {
    e.preventDefault();
    limpiarAviso();

    if (canasta.length === 0) {
        mostrarAviso('error', 'Selecciona al menos un producto para registrar la venta.');
        return;
    }

    const cliente = document.getElementById('nombreCliente').value.trim();
    const doc = document.getElementById('docCliente').value.trim();
    const comprobante = document.getElementById('comprobanteVenta').value;

    if (comprobante === 'Boleta' && !/^\d{8}$/.test(doc)) {
        mostrarAviso('error', 'Para emitir Boleta debes ingresar un DNI válido de 8 dígitos.');
        return;
    }
    if (comprobante === 'Factura' && !/^(10|20)\d{9}$/.test(doc)) {
        mostrarAviso('error', 'Para emitir Factura debes ingresar un RUC válido de 11 dígitos (iniciado en 10 o 20).');
        return;
    }

    for (const item of canasta) {
        const prod = productosDisponibles.find(p => p.codigo === item.codigo);
        if (!prod || item.cant > prod.stock) {
            mostrarAviso('error', `No hay stock suficiente para ${item.nombre}.`);
            return;
        }
    }

    canasta.forEach(item => {
        const prod = productosDisponibles.find(p => p.codigo === item.codigo);
        if (prod) prod.stock -= item.cant;
    });

    const canal = document.getElementById('canalOperacion').value;
    const { total, cuotas, pago } = obtenerTotalVenta();
    const textoPago = pago === 'Cuotas' ? `Cuotas (${cuotas}x)` : 'Contado';
    const codigoVenta = `VTA-${String(correlativo++).padStart(3, '0')}`;

    const venta = {
        codigo: codigoVenta,
        cliente,
        doc,
        comprobante,
        canal,
        items: canasta.map(i => ({ ...i })),
        pago: textoPago,
        total,
        estado: 'Registrada'
    };

    historialVentas.unshift(venta);
    guardarEstado();

    document.getElementById('compTitulo').textContent = `${comprobante} · ${codigoVenta}`;
    document.getElementById('compDatos').textContent = `Cliente: ${cliente} (${doc}) · Canal: ${canal} · Pago: ${textoPago}`;
    document.getElementById('compLista').textContent = `Detalle: ${canasta.map(i => `${i.nombre} x${i.cant}`).join(', ')}`;
    document.getElementById('compMonto').textContent = `Total: S/ ${total.toFixed(2)}`;
    document.getElementById('comprobanteBox').classList.add('visible');

    mostrarAviso('ok', `Venta ${codigoVenta} registrada y comprobante emitido.`);

    canasta = [];
    document.getElementById('formControlVentas').reset();
    actualizarReglasDocumento();
    document.getElementById('selectorCuotas').style.display = 'none';
    pintarProductosVenta();
    pintarCanasta();
    pintarHistorial();
    actualizarResumen();
}

function anularVenta(codigo) {
    const v = historialVentas.find(item => item.codigo === codigo);
    if (!v || v.estado === 'Anulada') return;
    if (!confirm(`¿Seguro que deseas anular la venta ${codigo}? Se repondrá el stock de los productos.`)) return;

    v.estado = 'Anulada';
    v.items.forEach(i => {
        const prod = productosDisponibles.find(p => p.codigo === i.codigo);
        if (prod) prod.stock += i.cant;
    });

    guardarEstado();
    mostrarAviso('ok', `La venta ${codigo} figura como Anulada y su stock fue repuesto sin borrarse del historial.`);
    pintarProductosVenta();
    pintarHistorial();
    actualizarResumen();
}

function filtrarHistorial(estado, btn) {
    filtroActualHistorial = estado;
    document.querySelectorAll('.seccion-rosa .filtro').forEach(b => b.classList.remove('activo'));
    btn.classList.add('activo');
    pintarHistorial();
}

function pintarHistorial() {
    const tbody = document.getElementById('tablaHistorialVentas');
    const lista = historialVentas.filter(v => filtroActualHistorial === 'todos' || v.estado === filtroActualHistorial);

    if (lista.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:24px; color:#666;">No hay registros en este estado.</td></tr>`;
        return;
    }

    tbody.innerHTML = lista.map(v => {
        const anulada = v.estado === 'Anulada';
        return `
            <tr>
                <td><strong style="color:var(--color-vinoOscuro);">${v.codigo}</strong></td>
                <td>${v.cliente}<br><small style="color:#666;">${v.comprobante} (${v.doc}) · ${v.canal}</small></td>
                <td>${v.items.map(i => `${i.nombre} (x${i.cant})`).join(', ')}</td>
                <td><span class="chip">${v.pago}</span></td>
                <td><strong>S/ ${v.total.toFixed(2)}</strong></td>
                <td><span class="estado-stock ${anulada ? 'stock-cero' : 'stock-ok'}">${v.estado}</span></td>
                <td>
                    ${anulada
                        ? `<small style="color:#666;">En historial</small>`
                        : `<button type="button" class="btn btn-sm btn-outline-danger" onclick="anularVenta('${v.codigo}')">Anular</button>`}
                </td>
            </tr>
        `;
    }).join('');
}

function actualizarResumen() {
    const activas = historialVentas.filter(v => v.estado !== 'Anulada');
    const total = activas.reduce((acc, v) => acc + v.total, 0);
    const contado = activas.filter(v => v.pago.startsWith('Contado')).length;
    const cuotas = activas.filter(v => v.pago.startsWith('Cuotas')).length;

    document.getElementById('resMonto').textContent = `S/ ${total.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    document.getElementById('resCantidad').textContent = `${activas.length} ${activas.length === 1 ? 'venta registrada' : 'ventas registradas'}`;
    document.getElementById('resModalidad').textContent = `${contado} Contado · ${cuotas} Cuotas`;
    document.getElementById('resComprobantes').textContent = `${activas.length}`;
}

pintarProductosVenta();
pintarCanasta();
pintarHistorial();
actualizarResumen();

const observador = new IntersectionObserver((entradas) => {
    entradas.forEach(e => {
        if (e.isIntersecting) {
            e.target.classList.add('visible');
            observador.unobserve(e.target);
        }
    });
}, { threshold: 0.12 });
document.querySelectorAll('.revelar').forEach(el => observador.observe(el));