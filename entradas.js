
// ==========================================
// BLACK ROCK - SISTEMA DE CONTROL DE ENTRADAS
// ==========================================


// ==========================================
// 1. ALMACENAMIENTO
// ==========================================

let eventos = [];

try {

    eventos = JSON.parse(
        localStorage.getItem('eventos_esencia') || '[]'
    );

    if (!Array.isArray(eventos)) {
        eventos = [];
    }

} catch (error) {

    console.error('Error al recuperar eventos:', error);
    eventos = [];

}


function guardar() {

    localStorage.setItem(
        'eventos_esencia',
        JSON.stringify(eventos)
    );

}


// ==========================================
// 2. COMPATIBILIDAD CON EVENTOS ANTERIORES
// ==========================================

let datosActualizados = false;

eventos.forEach(ev => {

    if (!Array.isArray(ev.entradas)) {

        ev.entradas = [{
            nombre: 'Entrada general',
            precio: Number(ev.precio) || 0,
            ventas: Array.isArray(ev.ventas) ? ev.ventas : []
        }];

        delete ev.precio;
        delete ev.ventas;

        datosActualizados = true;

    }

    ev.entradas.forEach(entrada => {

        if (!Array.isArray(entrada.ventas)) {

            entrada.ventas = [];
            datosActualizados = true;

        }

        if (typeof entrada.precio !== 'number') {

            entrada.precio = Number(entrada.precio) || 0;
            datosActualizados = true;

        }

    });

});

if (datosActualizados) {
    guardar();
}


// ==========================================
// 3. CREAR EVENTO
// ==========================================

 
function crearEvento() {

    let nombre = document.getElementById('nombreEvento').value.trim();

    let fecha = document.getElementById('fechaEvento').value;

    let nombres = document.querySelectorAll('.nombreEntrada');
    let precios = document.querySelectorAll('.precioEntrada');
    let stocks = document.querySelectorAll('.stockEntrada');

    let entradas = [];

    if (!nombre || !fecha) {
        return alert('Completa el nombre y la fecha del evento');
    }

    if (new Date(fecha) <= new Date()) {
        return alert('La fecha de cierre debe ser futura');
    }

    for (let i = 0; i < nombres.length; i++) {

        let nombreEntrada = nombres[i].value.trim();
        let precio = Number(precios[i].value);
        let valorStock = stocks[i].value.trim();

        let stockTotal = null;

        if (!nombreEntrada || precios[i].value === '' || !Number.isFinite(precio) || precio <= 0) {
            return alert('Completa correctamente el nombre y precio de cada entrada');
        }

        // Stock vacío significa sin límite
        if (valorStock !== '') {

            stockTotal = Number(valorStock);

            if (!Number.isInteger(stockTotal) || stockTotal <= 0) {
                return alert('El stock debe ser un número entero mayor que cero');
            }

        }

        entradas.push({
            nombre: nombreEntrada,
            precio: precio,
            stockTotal: stockTotal,
            ventas: []
        });

    }

    if (entradas.length === 0) {
        return alert('Agregá al menos un tipo de entrada');
    }

    let idEvento = Date.now();

    while (eventos.some(ev => ev.id === idEvento)) {
        idEvento++;
    }

    eventos.push({
        id: idEvento,
        nombre: nombre,
        fin: fecha,
        entradas: entradas
    });

    guardar();
    render();

    // Limpiar formulario

    document.getElementById('nombreEvento').value = '';
    document.getElementById('fechaEvento').value = '';

    document.getElementById('tiposEntradas').innerHTML = `
        <div class="entrada-form">

            <input
                type="text"
                class="nombreEntrada"
                placeholder="Ej: Anticipada 1"
            >

            <input
                type="number"
                class="precioEntrada"
                placeholder="Precio $"
                min="1"
            >

            <input
                type="number"
                class="stockEntrada"
                placeholder="Stock (vacío = sin límite)"
                min="1"
                step="1"
            >

            <button
                type="button"
                class="eliminar-entrada"
                onclick="eliminarEntrada(this)"
            >✕</button>

        </div>
    `;

}



// ==========================================
// 4. AGREGAR CATEGORÍAS
// ==========================================

function agregarEntrada() {

    let contenedor = document.getElementById('tiposEntradas');

    let nueva = document.createElement('div');

    nueva.className = 'entrada-form';

    nueva.innerHTML = `
        <input
            type="text"
            class="nombreEntrada"
            placeholder="Nombre de la entrada"
        >

        <input
            type="number"
            class="precioEntrada"
            placeholder="Precio $"
            min="1"
        >

        <input
            type="number"
            class="stockEntrada"
            placeholder="Stock (vacío = sin límite)"
            min="1"
            step="1"
        >

        <button
            type="button"
            class="eliminar-entrada"
            onclick="eliminarEntrada(this)"
        >✕</button>
    `;

    contenedor.appendChild(nueva);

}


// ==========================================
// 5. ELIMINAR CATEGORÍAS DEL FORMULARIO
// ==========================================

function eliminarEntrada(boton) {

    let contenedor = document.getElementById('tiposEntradas');

    if (contenedor.children.length <= 1) {

        return alert('Debe existir al menos un tipo de entrada');

    }

    boton.parentElement.remove();

}


// ==========================================
// 6. REGISTRAR VENTAS
// ==========================================


function vender(idEvento, indiceEntrada, metodo) {

    let ev = eventos.find(e => e.id === idEvento);

    if (!ev) {
        return alert('Evento no encontrado');
    }

    if (new Date() >= new Date(ev.fin)) {
        return alert('Evento vencido, caja cerrada');
    }

    let entrada = ev.entradas[indiceEntrada];

    if (!entrada) {
        return alert('Categoría de entrada no encontrada');
    }

    // Comprobar stock disponible
    if (entrada.stockTotal !== null && Number.isFinite(Number(entrada.stockTotal))) {

        let vendidas = entrada.ventas.length;
        let disponibles = entrada.stockTotal - vendidas;

        if (disponibles <= 0) {
            return alert('¡Stock agotado! No quedan entradas disponibles de esta categoría.');
        }

    }

    // Registrar venta
    entrada.ventas.push({

        metodo: metodo,
        monto: entrada.precio,
        fecha: new Date().toLocaleString()

    });

    guardar();

    render();

}


function reponerStock(idEvento, indiceEntrada) {

    let evento = eventos.find(ev => ev.id === idEvento);

    if (!evento) return;

    if (new Date() >= new Date(evento.fecha)) {
        alert('Este evento ya está cerrado.');
        return;
    }

    let entrada = evento.entradas[indiceEntrada];

    if (entrada.stockTotal === null || entrada.stockTotal === undefined) {
        alert('Esta entrada tiene stock ilimitado.');
        return;
    }

    let cantidad = Number(
        prompt('¿Cuántas entradas querés agregar al stock?')
    );

    if (!Number.isInteger(cantidad) || cantidad <= 0) {
        alert('Ingresá una cantidad válida.');
        return;
    }

    entrada.stockTotal += cantidad;

    guardar();
    render();

    alert('¡Stock actualizado correctamente!');
}

// ==========================================
// 7. ELIMINAR EVENTOS
// ==========================================

function eliminar(id) {

    if (confirm('¿Estás seguro de que querés borrar este evento?')) {

        eventos = eventos.filter(e => e.id !== id);

        guardar();

        render();

    }

}


// ==========================================
// 8. FORMATEAR DINERO
// ==========================================

function dinero(valor) {

    return '$' + Number(valor || 0).toLocaleString('es-AR');

}


// ==========================================
// 9. RENDERIZAR EVENTOS
// ==========================================


function render() {

    let cont = document.getElementById('lista-eventos');

    if (!cont) return;

    cont.innerHTML = '';

    eventos.forEach(ev => {

        let ahora = new Date();
        let fin = new Date(ev.fin);
        let vencido = ahora >= fin;

        if (!Array.isArray(ev.entradas)) {
            ev.entradas = [];
        }

        ev.entradas.forEach(entrada => {
            if (!Array.isArray(entrada.ventas)) {
                entrada.ventas = [];
            }
        });

        // VENTAS GENERALES

        let todasLasVentas = ev.entradas.flatMap(
            entrada => entrada.ventas
        );

        let ef = todasLasVentas.filter(
            v => v.metodo === 'Efectivo'
        );

        let tr = todasLasVentas.filter(
            v => v.metodo === 'Transferencia'
        );

        let cr = todasLasVentas.filter(
            v => v.metodo === 'Crédito'
        );

        let sum = array => array.reduce(
            (total, venta) => total + Number(venta.monto || 0),
            0
        );

        let total = sum(todasLasVentas);

        // CONTADOR REGRESIVO

        let diff = fin - ahora;

        let txtContador = vencido
            ? '🔒 CAJA CERRADA'
            : 'Cierra en: ' +
                Math.floor(diff / 3600000) + 'h ' +
                Math.floor(diff % 3600000 / 60000) + 'm ' +
                Math.floor(diff % 60000 / 1000) + 's';

        // CATEGORÍAS DE ENTRADAS

        let categorias = ev.entradas.map((entrada, indice) => {

            let ventas = entrada.ventas;

            let efectivo = ventas.filter(
                v => v.metodo === 'Efectivo'
            );

            let transferencia = ventas.filter(
                v => v.metodo === 'Transferencia'
            );

            let credito = ventas.filter(
                v => v.metodo === 'Crédito'
            );

            let recaudacion = sum(ventas);

            // CONTROL DE STOCK

            let stockLimitado = entrada.stockTotal !== null &&
                                entrada.stockTotal !== undefined;

            let disponibles = stockLimitado
                ? Math.max(0, Number(entrada.stockTotal) - ventas.length)
                : null;

            let porcentajeStock = stockLimitado && Number(entrada.stockTotal) > 0
                ? (disponibles / Number(entrada.stockTotal)) * 100
                : 100;

            let colorStock = disponibles === 0
                ? '#e50914'
                : disponibles <= Number(entrada.stockTotal) * 0.2
                    ? '#f59e0b'
                    : '#16a34a';

            return `

                <div class="categoria-entrada">

                    <div class="categoria-header">

                        <div>
                            <h4>🎟️ ${entrada.nombre}</h4>
                            <small>Precio: ${dinero(entrada.precio)}</small>
                        </div>

                        <div class="categoria-total">
                            <span>${ventas.length} vendidas</span>
                            <b>${dinero(recaudacion)}</b>
                        </div>

                    </div>

                    ${stockLimitado ? `

                        <div class="stock-info">

                            <div class="stock-texto">
                                <span>📦 STOCK DISPONIBLE</span>
                                <b>${disponibles} / ${entrada.stockTotal}</b>
                            </div>

                            <div class="stock-barra">
                                <div
                                    class="stock-progreso"
                                    style="width:${porcentajeStock}%; background:${colorStock}">
                                </div>
                            </div>

                            <small>
                                ${disponibles === 0
                                    ? 'STOCK AGOTADO'
                                    : disponibles + ' entradas disponibles'}
                            </small>

                        </div>

                        <button
                            class="btn-reponer"
                            onclick="reponerStock(${ev.id}, ${indice})">
                            📦 REPONER STOCK
                        </button>

                    ` : `

                        <div class="stock-info">
                            <span>📦 STOCK ILIMITADO</span>
                        </div>

                    `}

                    <div class="categoria-detalles">

                        <span>💵 ${efectivo.length} efectivo</span>
                        <span>🏦 ${transferencia.length} transf.</span>
                        <span>💳 ${credito.length} crédito</span>

                    </div>

                    ${!vencido ? `

                        <div class="botones-venta">

                            <button
                                onclick="vender(${ev.id},${indice},'Efectivo')">
                                + Efectivo
                            </button>

                            <button
                                onclick="vender(${ev.id},${indice},'Transferencia')"
                                style="background:#1565C0">
                                + Transferencia
                            </button>

                            <button
                                onclick="vender(${ev.id},${indice},'Crédito')"
                                style="background:#EF6C00">
                                + Crédito
                            </button>

                        </div>

                    ` : ''}

                    <button
                        class="btn-historial"
                        onclick="mostrarHistorial(${ev.id},${indice})">
                        📋 VER HISTORIAL (${ventas.length})
                    </button>

                </div>

            `;

        }).join('');

        // TARJETA DEL EVENTO

        cont.innerHTML += `

            <div class="card tarjeta-evento ${vencido ? 'vencido' : ''}">

                <div class="evento-cabecera">

                    <div>
                        <span class="etiqueta">EVENTO</span>
                        <h2>${ev.nombre}</h2>
                        <p class="evento-fecha">
                            📅 Cierre: ${fin.toLocaleString()}
                        </p>
                    </div>

                    <span class="evento-estado ${vencido ? 'estado-finalizado' : 'estado-activo'}">
                        ${vencido ? 'FINALIZADO' : 'ACTIVO'}
                    </span>

                </div>

                <div class="contador">
                    ${txtContador}
                </div>

                <div class="evento-indicadores">

                    <div class="indicador">
                        <span>🎟️ ENTRADAS VENDIDAS</span>
                        <strong>${todasLasVentas.length}</strong>
                    </div>

                    <div class="indicador indicador-recaudacion">
                        <span>💰 RECAUDACIÓN TOTAL</span>
                        <strong>${dinero(total)}</strong>
                    </div>

                </div>

                <div class="separador"></div>

                <h3>🎟️ TIPOS DE ENTRADAS</h3>

                <div class="categorias-lista">
                    ${categorias}
                </div>

                <div class="separador"></div>

                <h3>📊 RESUMEN DE PAGOS</h3>

                <div class="grid">

                    <div>
                        💵 Efectivo
                        <b>${ef.length}</b>
                        ${dinero(sum(ef))}
                    </div>

                    <div>
                        🏦 Transferencia
                        <b>${tr.length}</b>
                        ${dinero(sum(tr))}
                    </div>

                    <div>
                        💳 Crédito
                        <b>${cr.length}</b>
                        ${dinero(sum(cr))}
                    </div>

                </div>

                <div class="total">
                    TOTAL: ${todasLasVentas.length} ENTRADAS
                    <br>
                    RECAUDACIÓN: ${dinero(total)}
                </div>

                ${vencido ? `

                    <div class="resumen-final">

                        <h3>🔒 RESUMEN FINAL DE FACTURACIÓN</h3>

                        <p>Efectivo: ${dinero(sum(ef))}</p>
                        <p>Transferencia: ${dinero(sum(tr))}</p>
                        <p>Crédito: ${dinero(sum(cr))}</p>

                        <hr>

                        <b>TOTAL REUNIDO: ${dinero(total)}</b>

                    </div>

                ` : ''}

                <button
                    class="sec"
                    onclick="eliminar(${ev.id})">
                    🗑️ ELIMINAR EVENTO
                </button>

            </div>

        `;

    if (vencido) {
    contArchivo.innerHTML += tarjetaEvento;
} else {
    contActivos.innerHTML += tarjetaEvento;
}

    });

}



// ==========================================
// 10. HISTORIAL DE VENTAS
// ==========================================


function mostrarHistorial(idEvento, indiceEntrada) {

    let ev = eventos.find(e => e.id == idEvento);

    if (!ev) {
        return alert('No se encontró el evento.');
    }

    let entrada = ev.entradas[indiceEntrada];

    if (!entrada) {
        return alert('No se encontró la categoría de entrada.');
    }

    let ventas = entrada.ventas || [];

    let total = ventas.reduce(
        (suma, venta) => suma + Number(venta.monto || 0),
        0
    );

    // CREAR VENTANA

    let modal = document.getElementById('modalHistorial');

    if (!modal) {

        modal = document.createElement('div');

        modal.id = 'modalHistorial';
        modal.className = 'modal-historial';

        document.body.appendChild(modal);
    }

    // CONTENIDO DE LAS VENTAS

    let contenido = '';

    if (ventas.length === 0) {

        contenido = `
            <div class="historial-vacio">
                <span>🎟️</span>
                <p>Todavía no hay ventas registradas.</p>
            </div>
        `;

    } else {

        contenido = [...ventas].reverse().map((venta, indice) => {

            let icono = '';

            if (venta.metodo === 'Efectivo') {
                icono = '💵';
            }

            if (venta.metodo === 'Transferencia') {
                icono = '🏦';
            }

            if (venta.metodo === 'Crédito') {
                icono = '💳';
            }

            let indiceReal = ventas.length - 1 - indice;

            return `
                <div class="movimiento">

                    <div class="movimiento-numero">
                        #${ventas.length - indice}
                    </div>

                    <div class="movimiento-info">

                        <b>${icono} ${venta.metodo}</b>

                        <small>
                            ${venta.fecha || 'Fecha no disponible'}
                        </small>

                    </div>

                    <div class="movimiento-precio">
                        ${dinero(venta.monto)}
                    </div>

                    <button
                        class="btn-deshacer"
                        onclick="deshacerVenta(${ev.id}, ${indiceEntrada}, ${indiceReal})">
                        ↩ DESHACER
                    </button>

                </div>
            `;

        }).join('');
    }

    // DIBUJAR HISTORIAL

    modal.innerHTML = `

        <div class="historial-contenido">

            <button
                class="cerrar-historial"
                onclick="cerrarHistorial()">
                ✕
            </button>

            <div class="historial-titulo">

                <span>📋</span>

                <h2>HISTORIAL DE VENTAS</h2>

                <p>${ev.nombre}</p>

                <small>${entrada.nombre}</small>

            </div>

            <div class="historial-estadisticas">

                <div>
                    <small>ENTRADAS VENDIDAS</small>
                    <b>${ventas.length}</b>
                </div>

                <div>
                    <small>RECAUDACIÓN</small>
                    <b>${dinero(total)}</b>
                </div>

            </div>

            <div class="lista-movimientos">
                ${contenido}
            </div>

            <button
                class="boton-cerrar-final"
                onclick="cerrarHistorial()">
                CERRAR HISTORIAL
            </button>

        </div>

    `;

    // MOSTRAR VENTANA

    modal.style.display = 'flex';

}



// ==========================================
// 11. CERRAR HISTORIAL
// ==========================================

function cerrarHistorial() {

    let modal = document.getElementById('modalHistorial');

    if (modal) {
        modal.style.display = 'none';
    }

}


// ==========================================
// 12. DESHACER VENTA
// ==========================================

function deshacerVenta(idEvento, indiceEntrada, indiceVenta) {

    let ev = eventos.find(e => e.id == idEvento);

    if (!ev) return;

    let entrada = ev.entradas[indiceEntrada];

    if (!entrada) return;

    if (!confirm('¿Estás seguro de que querés deshacer esta venta?')) {
        return;
    }

    if (
        indiceVenta < 0 ||
        indiceVenta >= entrada.ventas.length
    ) {
        return alert('No se encontró la venta seleccionada');
    }

    entrada.ventas.splice(indiceVenta, 1);

    guardar();

    render();

    mostrarHistorial(idEvento, indiceEntrada);

}



// ==========================================
// 13. INICIAR SISTEMA
// ==========================================

function cambiarPantalla(pantalla) {

    // Ocultar todas las pantallas
    document.querySelectorAll('.pantalla').forEach(seccion => {
        seccion.style.display = 'none';
    });

    // Mostrar la pantalla seleccionada
    let destino = document.getElementById(pantalla);

    if (destino) {
        destino.style.display = 'block';
    }

    // Actualizar menú lateral
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('activo');
    });

    let enlace = document.querySelector(
        `.menu-item[href="#${pantalla}"]`
    );

    if (enlace) {
        enlace.classList.add('activo');
    }
}

// Dibujar los eventos
render();

// Abrir la pantalla correspondiente al cargar
let pantallaInicial = location.hash.replace('#', '');

if (!document.getElementById(pantallaInicial)?.classList.contains('pantalla')) {
    pantallaInicial = 'inicio';
}

cambiarPantalla(pantallaInicial);

// Actualizar el contador
setInterval(render, 1000);
