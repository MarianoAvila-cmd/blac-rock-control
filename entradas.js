
// ==========================================
// BLACK ROCK - SISTEMA DE CONTROL DE ENTRADAS
// ==========================================


// ==========================================
// 1. ALMACENAMIENTO
// ==========================================

let eventos = [];

try {
    const datos = JSON.parse(
        localStorage.getItem('eventos_esencia') || '[]'
    );

    eventos = Array.isArray(datos) ? datos : [];
} catch (error) {
    eventos = [];
}

function guardar() {
    localStorage.setItem(
        'eventos_esencia',
        JSON.stringify(eventos)
    );
}


// ==========================================
// 2. NORMALIZAR DATOS
// ==========================================

eventos.forEach(ev => {
    if (!Array.isArray(ev.entradas)) ev.entradas = [];
    if (!Array.isArray(ev.ventas)) ev.ventas = [];

    ev.entradas.forEach(entrada => {
        if (!Array.isArray(entrada.ventas)) {
            entrada.ventas = [];
        }

        if (
            entrada.stockTotal !== null &&
            (
                entrada.stockTotal === undefined ||
                !Number.isFinite(Number(entrada.stockTotal))
            )
        ) {
            entrada.stockTotal = null;
        }

        if (typeof entrada.stockVendido !== 'number') {
            entrada.stockVendido = 0;
        }
    });
});

guardar();


// ==========================================
// 3. UTILIDADES
// ==========================================

function dinero(valor) {
    return '$' + Number(valor || 0).toLocaleString('es-AR');
}

function escaparHTML(valor) {
    return String(valor ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[caracter]);
}

function obtenerEvento(id) {
    return eventos.find(ev => String(ev.id) === String(id));
}

function obtenerEntrada(evento, id) {
    return evento.entradas.find(
        entrada => String(entrada.id) === String(id)
    );
}

function eventoVencido(evento) {
    const fecha = new Date(evento.fin);
    return !Number.isNaN(fecha.getTime()) && new Date() >= fecha;
}


// ==========================================
// 4. CREAR EVENTO
// ==========================================

function crearEvento() {
    const nombreInput = document.getElementById('nombreEvento');
    const fechaInput = document.getElementById('fechaEvento');
    const contenedor = document.getElementById('tiposEntradas');

    const nombre = nombreInput.value.trim();
    const fecha = fechaInput.value;

    if (!nombre || !fecha) {
        alert('Completá el nombre y la fecha del evento.');
        return;
    }

    if (new Date(fecha) <= new Date()) {
        alert('La fecha de cierre debe ser futura.');
        return;
    }

    const filas = contenedor.querySelectorAll('.entrada-form');
    const entradas = [];

    for (let i = 0; i < filas.length; i++) {
        const nombreEntrada = filas[i]
            .querySelector('.nombreEntrada').value.trim();

        const precioTexto = filas[i]
            .querySelector('.precioEntrada').value;

        const stockTexto = filas[i]
            .querySelector('.stockEntrada')?.value.trim() ?? '';

        const precio = Number(precioTexto);

        if (
            !nombreEntrada ||
            precioTexto === '' ||
            !Number.isFinite(precio) ||
            precio <= 0
        ) {
            alert('Completá correctamente el nombre y precio de cada entrada.');
            return;
        }

        let stockTotal = null;

        if (stockTexto !== '') {
            stockTotal = Number(stockTexto);

            if (!Number.isInteger(stockTotal) || stockTotal <= 0) {
                alert('El stock debe ser un número entero mayor que cero.');
                return;
            }
        }

        entradas.push({
            id: Date.now() + i,
            nombre: nombreEntrada,
            precio: precio,
            stockTotal: stockTotal,
            stockVendido: 0,
            ventas: []
        });
    }

    if (entradas.length === 0) {
        alert('Agregá al menos un tipo de entrada.');
        return;
    }

    eventos.push({
        id: Date.now(),
        nombre: nombre,
        fin: fecha,
        entradas: entradas,
        ventas: []
    });

    guardar();
    render();

    nombreInput.value = '';
    fechaInput.value = '';

    contenedor.innerHTML = `
        <div class="entrada-form">
            <input type="text"
                   class="nombreEntrada"
                   placeholder="Ej: Anticipada 1">

            <input type="number"
                   class="precioEntrada"
                   placeholder="Precio $"
                   min="1">

            <input type="number"
                   class="stockEntrada"
                   placeholder="Stock inicial (vacío = sin límite)"
                   min="1">

            <button type="button"
                    class="eliminar-entrada"
                    onclick="eliminarEntrada(this)">✕</button>
        </div>
    `;

    cambiarPantalla('lista');
    alert('¡Evento creado correctamente!');
}


// ==========================================
// 5. AGREGAR TIPO DE ENTRADA
// ==========================================

function agregarEntrada() {
    const contenedor = document.getElementById('tiposEntradas');

    const nueva = document.createElement('div');
    nueva.className = 'entrada-form';

    nueva.innerHTML = `
        <input type="text"
               class="nombreEntrada"
               placeholder="Nombre de la entrada">

        <input type="number"
               class="precioEntrada"
               placeholder="Precio $"
               min="1">

        <input type="number"
               class="stockEntrada"
               placeholder="Stock inicial (vacío = sin límite)"
               min="1">

        <button type="button"
                class="eliminar-entrada"
                onclick="eliminarEntrada(this)">✕</button>
    `;

    contenedor.appendChild(nueva);
}


// ==========================================
// 6. ELIMINAR TIPO DEL FORMULARIO
// ==========================================

function eliminarEntrada(boton) {
    const fila = boton.closest('.entrada-form');

    if (fila) fila.remove();
}


// ==========================================
// 7. VENDER ENTRADAS
// ==========================================

function vender(idEvento, idEntrada, metodo) {
    const evento = obtenerEvento(idEvento);

    if (!evento) return;

    if (eventoVencido(evento)) {
        alert('Este evento ya finalizó.');
        render();
        return;
    }

    const entrada = obtenerEntrada(evento, idEntrada);

    if (!entrada) return;

    if (
        entrada.stockTotal !== null &&
        entrada.stockVendido >= entrada.stockTotal
    ) {
        alert('No hay más stock disponible.');
        return;
    }

    const venta = {
        id: Date.now() + Math.floor(Math.random() * 10000),
        entradaId: entrada.id,
        entrada: entrada.nombre,
        precio: Number(entrada.precio),
        metodo: metodo,
        fecha: new Date().toLocaleString('es-AR')
    };

    entrada.stockVendido++;

    entrada.ventas.push(venta);
    evento.ventas.push(venta);

    guardar();
    render();
}


// ==========================================
// 8. REPONER STOCK
// ==========================================

function reponerStock(idEvento, idEntrada) {
    const evento = obtenerEvento(idEvento);

    if (!evento) return;

    if (eventoVencido(evento)) {
        alert('No se puede reponer stock de un evento finalizado.');
        return;
    }

    const entrada = obtenerEntrada(evento, idEntrada);

    if (!entrada) return;

    if (entrada.stockTotal === null) {
        alert('Esta entrada tiene stock ilimitado. No necesita reposición.');
        return;
    }

    const respuesta = prompt(
        '¿Cuántas entradas querés agregar al stock?'
    );

    if (respuesta === null || respuesta.trim() === '') return;

    const cantidad = Number(respuesta);

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
        alert('Ingresá una cantidad válida.');
        return;
    }

    entrada.stockTotal += cantidad;

    guardar();
    render();

    alert('Stock actualizado correctamente.');
}


// ==========================================
// 9. ELIMINAR EVENTO
// ==========================================

function eliminar(id) {
    const evento = obtenerEvento(id);

    if (!evento) return;

    const confirmar = confirm(
        '¿Estás seguro de eliminar este evento? Se perderán sus datos e historial.'
    );

    if (!confirmar) return;

    eventos = eventos.filter(
        ev => String(ev.id) !== String(id)
    );

    guardar();
    render();
}


// ==========================================
// 10. MOSTRAR EVENTOS
// ==========================================

function render() {
    const contActivos = document.getElementById('lista-eventos');
    const contArchivo = document.getElementById('lista-archivo');

    if (!contActivos || !contArchivo) return;

    contActivos.innerHTML = '';
    contArchivo.innerHTML = '';

    eventos.forEach(ev => {
        const vencido = eventoVencido(ev);

        const ventas = Array.isArray(ev.ventas) ? ev.ventas : [];
        const entradas = Array.isArray(ev.entradas) ? ev.entradas : [];

        const totalRecaudado = ventas.reduce(
            (suma, venta) => suma + Number(venta.precio || 0), 0
        );

        const totalVentas = ventas.length;

        const efectivo = ventas
            .filter(v => v.metodo === 'Efectivo')
            .reduce((s, v) => s + Number(v.precio || 0), 0);

        const transferencia = ventas
            .filter(v => v.metodo === 'Transferencia')
            .reduce((s, v) => s + Number(v.precio || 0), 0);

        const credito = ventas
            .filter(v => v.metodo === 'Crédito')
            .reduce((s, v) => s + Number(v.precio || 0), 0);

        let detalleEntradas = '';

        entradas.forEach(entrada => {
            const vendidas = Number(entrada.stockVendido) || 0;

            const limitado =
                entrada.stockTotal !== null &&
                entrada.stockTotal !== undefined &&
                Number.isFinite(Number(entrada.stockTotal));

            const totalStock = limitado
                ? Number(entrada.stockTotal)
                : null;

            const disponibles = limitado
                ? Math.max(0, totalStock - vendidas)
                : null;

            const porcentaje = limitado && totalStock > 0
                ? Math.min(100, (vendidas / totalStock) * 100)
                : 0;

            detalleEntradas += `
                <div class="categoria-entrada">

                    <div class="categoria-header">
                        <h4>${escaparHTML(entrada.nombre)}</h4>
                        <span class="categoria-total">
                            ${dinero(entrada.precio)}
                        </span>
                    </div>

                    <div class="categoria-detalles">
                        <p>Vendidas: <strong>${vendidas}</strong></p>

                        ${
                            limitado
                            ? `
                                <div class="stock-info">
                                    <div class="stock-texto">
                                        <span>Disponibles: ${disponibles}</span>
                                        <span>${totalStock} totales</span>
                                    </div>

                                    <div class="stock-barra">
                                        <div class="stock-progreso"
                                             style="width: ${porcentaje}%">
                                        </div>
                                    </div>
                                </div>
                            `
                            : '<p>Stock ilimitado</p>'
                        }
                    </div>

                    ${
                        !vencido
                        ? `
                            <div class="botones-venta">
                                <button class="btn-efectivo"
                                    onclick="vender(${ev.id}, ${entrada.id}, 'Efectivo')">
                                    Efectivo
                                </button>

                                <button class="btn-transferencia"
                                    onclick="vender(${ev.id}, ${entrada.id}, 'Transferencia')">
                                    Transferencia
                                </button>

                                <button class="btn-credito"
                                    onclick="vender(${ev.id}, ${entrada.id}, 'Crédito')">
                                    Crédito
                                </button>
                            </div>

                            ${
                                limitado
                                ? `
                                    <button class="btn-reponer"
                                        onclick="reponerStock(${ev.id}, ${entrada.id})">
                                        + Reponer stock
                                    </button>
                                `
                                : ''
                            }
                        `
                        : ''
                    }

                </div>
            `;
        });

        const fechaFin = new Date(ev.fin).toLocaleString('es-AR');

        const tarjetaEvento = `
            <div class="card tarjeta-evento">

                <div class="evento-cabecera">
                    <h2>${escaparHTML(ev.nombre)}</h2>

                    <span class="evento-estado ${
                        vencido ? 'estado-finalizado' : 'estado-activo'
                    }">
                        ${vencido ? 'Finalizado' : 'Activo'}
                    </span>
                </div>

                <p class="evento-fecha">
                    Fecha de cierre: ${fechaFin}
                </p>

                ${
                    !vencido
                    ? `
                        <p class="contador">
                            Tiempo restante: ${calcularTiempo(ev.fin)}
                        </p>
                    `
                    : `
                        <p class="contador">
                            Evento finalizado y archivado automáticamente.
                        </p>
                    `
                }

                <div class="evento-indicadores">

                    <div class="indicador">
                        <span>ENTRADAS VENDIDAS</span>
                        <strong>${totalVentas}</strong>
                    </div>

                    <div class="indicador indicador-recaudacion">
                        <span>RECAUDACIÓN TOTAL</span>
                        <strong>${dinero(totalRecaudado)}</strong>
                    </div>

                </div>

                <hr>

                <h3>🎟️ Tipos de entradas</h3>

                <div class="categorias-lista">
                    ${detalleEntradas || '<p>No hay entradas registradas.</p>'}
                </div>

                <hr>

                <h3>Resumen de ventas</h3>

                <div class="resumen-final">

                    <div class="sec sec-efectivo">
                        <span>Efectivo</span>
                        <strong>${dinero(efectivo)}</strong>
                    </div>

                    <div class="sec sec-transferencia">
                        <span>Transferencia</span>
                        <strong>${dinero(transferencia)}</strong>
                    </div>

                    <div class="sec sec-credito">
                        <span>Crédito</span>
                        <strong>${dinero(credito)}</strong>
                    </div>

                </div>

                <div class="acciones-evento">

                    <button class="btn-historial"
                        onclick="mostrarHistorial(${ev.id})">
                        Ver historial
                    </button>

                    <button onclick="eliminar(${ev.id})">
                        Eliminar evento
                    </button>

                </div>

            </div>
        `;

        if (vencido) {
            contArchivo.innerHTML += tarjetaEvento;
        } else {
            contActivos.innerHTML += tarjetaEvento;
        }
    });

    if (!contActivos.innerHTML) {
        contActivos.innerHTML = '<p>No tenés eventos activos.</p>';
    }

    if (!contArchivo.innerHTML) {
        contArchivo.innerHTML = '<p>Todavía no hay eventos finalizados.</p>';
    }
}


// ==========================================
// 11. CUENTA REGRESIVA
// ==========================================

function calcularTiempo(fecha) {
    const diferencia = new Date(fecha) - new Date();

    if (diferencia <= 0) return 'Finalizado';

    const dias = Math.floor(
        diferencia / (1000 * 60 * 60 * 24)
    );

    const horas = Math.floor(
        (diferencia / (1000 * 60 * 60)) % 24
    );

    const minutos = Math.floor(
        (diferencia / (1000 * 60)) % 60
    );

    return `${dias} días, ${horas} horas y ${minutos} minutos`;
}


// ==========================================
// 12. HISTORIAL DE VENTAS
// ==========================================

function mostrarHistorial(idEvento) {
    const evento = obtenerEvento(idEvento);

    if (!evento) return;

    const historial = evento.ventas || [];

    const modal = document.getElementById('modalHistorial');
    const cuerpo = document.getElementById('contenidoHistorial');

    if (!modal || !cuerpo) {
        alert('Falta agregar la ventana de historial al HTML.');
        return;
    }

    let contenido = '';

    if (historial.length === 0) {
        contenido = '<p>Todavía no hay ventas registradas.</p>';
    } else {
        [...historial].reverse().forEach(venta => {
            let claseMetodo = 'movimiento-info';

            if (venta.metodo === 'Efectivo') {
                claseMetodo += ' pago-efectivo';
            } else if (venta.metodo === 'Transferencia') {
                claseMetodo += ' pago-transferencia';
            } else {
                claseMetodo += ' pago-credito';
            }

            contenido += `
                <div class="movimiento">

                    <div class="movimiento-info">
                        <strong>${escaparHTML(venta.entrada)}</strong>
                        <span>${escaparHTML(venta.metodo)}</span>
                        <small>${escaparHTML(venta.fecha)}</small>
                    </div>

                    <strong class="movimiento-precio">
                        ${dinero(venta.precio)}
                    </strong>

                    <button class="btn-deshacer"
                        onclick="deshacerVenta(${evento.id}, ${venta.id})">
                        Deshacer
                    </button>

                </div>
            `;
        });
    }

    cuerpo.innerHTML = contenido;

    const titulo = document.getElementById('tituloHistorial');

    if (titulo) {
        titulo.textContent = 'Historial: ' + evento.nombre;
    }

    modal.style.display = 'flex';
}


// ==========================================
// 13. CERRAR HISTORIAL
// ==========================================

function cerrarHistorial() {
    const modal = document.getElementById('modalHistorial');

    if (modal) {
        modal.style.display = 'none';
    }
}


// ==========================================
// 14. DESHACER VENTA
// ==========================================

function deshacerVenta(idEvento, idVenta) {
    const evento = obtenerEvento(idEvento);

    if (!evento) return;

    if (!confirm('¿Querés deshacer esta venta?')) return;

    const indice = evento.ventas.findIndex(
        v => String(v.id) === String(idVenta)
    );

    if (indice === -1) return;

    const venta = evento.ventas[indice];

    const entrada = obtenerEntrada(evento, venta.entradaId);

    if (entrada) {
        entrada.stockVendido = Math.max(
            0,
            (Number(entrada.stockVendido) || 0) - 1
        );

        entrada.ventas = entrada.ventas.filter(
            v => String(v.id) !== String(idVenta)
        );
    }

    evento.ventas.splice(indice, 1);

    guardar();
    render();
    mostrarHistorial(idEvento);
}


// ==========================================
// 15. CAMBIAR DE PANTALLA
// ==========================================

function cambiarPantalla(id) {
    document.querySelectorAll('.pantalla').forEach(pantalla => {
        pantalla.style.display = 'none';
    });

    const destino = document.getElementById(id);

    if (destino) {
        destino.style.display = 'block';
    }

    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('activo');

        if (item.getAttribute('href') === '#' + id) {
            item.classList.add('activo');
        }
    });

    if (id === 'lista' || id === 'archivo') {
        render();
    }
}


// ==========================================
// 16. INICIALIZACIÓN
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
    render();
    cambiarPantalla('inicio');

    // Actualiza la cuenta regresiva y el archivo.
    setInterval(render, 1000);
});
