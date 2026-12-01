import { nodos, conexiones, nodoPorId } from './datos/proyectos'

const NS = 'http://www.w3.org/2000/svg'

// Si el usuario ha pedido reducir el movimiento en su sistema, las animaciones de JS se paran
const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Función fábrica: crea un elemento SVG con sus atributos
function svgEl(etiqueta, atributos = {}) {
    const el = document.createElementNS(NS, etiqueta)
    for (const [nombre, valor] of Object.entries(atributos)) el.setAttribute(nombre, valor)
    return el
}

export function dibujarMapa(svg) {
    // Degradado de las esferas, guardado en <defs> para reutilizarlo en todos los nodos
    const defs = svgEl('defs')
    const radialGradient = svgEl('radialGradient', {
        id: 'esfera',
        fx: '30%',
        fy: '30%'
    })
    const stopClaro = svgEl('stop', {
        offset: '0%',
        'stop-color': '#7dd3fc'
    })
    const stopOscuro = svgEl('stop', {
        offset: '100%',
        'stop-color': '#1e3a8a'
    })
    radialGradient.append(stopClaro, stopOscuro)
    defs.append(radialGradient)
    svg.append(defs)

    // Elementos del panel lateral
    const panelNombre = document.getElementById('panel-nombre')
    const panelDescripcion = document.getElementById('panel-descripcion')
    const panelStack = document.getElementById('panel-stack')
    const panelEnlaces = document.getElementById('panel-enlaces')
    const escenario = document.querySelector('.escenario')
    const boton = document.getElementById('panel-cerrar')

    // Nodo que abrió el panel, para devolverle el foco al cerrar con el teclado
    let nodoAbierto = null

    // Cierra el panel
    function vaciarPanel() {
        escenario.classList.remove('abierto')
    }

    // Rellena el panel con los datos de un proyecto y lo abre
    function abrirPanel(nodo) {
        panelNombre.textContent = nodo.nombre
        panelDescripcion.textContent = nodo.descripcion
        panelStack.replaceChildren()
        for (const tecnologia of nodo.stack) {
            const li = document.createElement('li')
            li.textContent = tecnologia
            panelStack.append(li)
        }
        panelEnlaces.replaceChildren()
        for (const enlace of nodo.enlaces) {
            const a = document.createElement('a')
            a.href = enlace.url
            a.textContent = enlace.texto
            a.target = '_blank'
            a.rel = 'noopener'
            panelEnlaces.append(a)
        }
        escenario.classList.add('abierto')
    }

    boton.addEventListener('click', () => {
        vaciarPanel()
        if (nodoAbierto) nodoAbierto.focus()
    })

    // Clic fuera del panel y de los nodos: cerrar
    document.addEventListener('click', (evento) => {
        if (!evento.target.closest('#panel') && !evento.target.closest('.nodo')) {
            vaciarPanel()
        }
    })

    // Tecla Escape: cerrar y devolver el foco al nodo que lo abrió
    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape' && escenario.classList.contains('abierto')) {
            vaciarPanel()
            if (nodoAbierto) nodoAbierto.focus()
        }
    })

    // Capas: el orden en el que se añaden es el orden de pintado (las últimas, encima)
    const capaConexiones = svgEl('g', { class: 'capa-conexiones' })
    const capaPuntos = svgEl('g', { class: 'capa-puntos' })
    const capaNodos = svgEl('g', { class: 'capa-nodos' })
    svg.append(capaConexiones, capaPuntos, capaNodos)

    const meridianos = []
    for (const nodo of nodos) {
        // El grupo lleva la posición: todo lo de dentro se dibuja respecto al centro del nodo
        const [x, y] = nodo.pos
        const coordenadas = `translate(${x}, ${y})`
        const grupo = svgEl('g', {
            class: 'nodo',
            transform: coordenadas,
            'data-id': nodo.id
        })

        // Los proyectos son más grandes que los servicios
        const radio = nodo.tipo === 'proyecto' ? 24 : 15
        const circulo = svgEl('circle', {
            class: 'nodo-cuerpo',
            r: radio
        })

        const textoNombre = svgEl('text', {
            y: radio + 24,
            'text-anchor': 'middle',
            class: 'texto-svg'
        })
        textoNombre.textContent = nodo.nombre

        const textoSub = svgEl('text', {
            y: radio + 44,
            'text-anchor': 'middle',
            class: 'texto-svg'
        })
        textoSub.textContent = nodo.sub

        grupo.append(circulo)

        // Meridianos: su ancho lo calcula animar() para que la esfera gire
        const angulos = [0, 1.05, 2.1]
        for (const angulo of angulos) {
            const elipse = svgEl('ellipse', {
                class: 'alambre',
                ry: radio,
                rx: radio * Math.abs(Math.cos(angulo))
            })
            meridianos.push({ elipse, radio, angulo, grupo })
            grupo.append(elipse)
        }

        // Paralelos: más estrechos cuanto más lejos del ecuador (Pitágoras)
        const alturas = [-0.5, 0, 0.5]
        for (const altura of alturas) {
            const elipse = svgEl('ellipse', {
                class: 'alambre',
                cy: radio * altura,
                rx: radio * Math.sqrt(1 - altura * altura),
                ry: radio * 0.15
            })
            grupo.append(elipse)
        }

        grupo.append(textoNombre, textoSub)
        capaNodos.append(grupo)

        // Resaltado: al pasar el ratón (o llegar con el teclado) se iluminan las conexiones del nodo
        const selector = `[data-origen="${nodo.id}"],[data-destino="${nodo.id}"]`

        function resaltar() {
            const lineas = svg.querySelectorAll(selector)
            svg.classList.add('enfocado')
            grupo.classList.add('girando')
            for (const linea of lineas) {
                linea.classList.add('activa')
            }
        }

        function quitarResaltado() {
            const lineas = svg.querySelectorAll(selector)
            svg.classList.remove('enfocado')
            grupo.classList.remove('girando')
            for (const linea of lineas) {
                linea.classList.remove('activa')
            }
        }

        grupo.addEventListener('mouseenter', resaltar)
        grupo.addEventListener('mouseleave', quitarResaltado)

        // Solo los proyectos abren el panel: con clic, o con Enter / espacio desde el teclado
        if (nodo.tipo === 'proyecto') {
            grupo.setAttribute('tabindex', '0')
            grupo.setAttribute('role', 'button')
            grupo.setAttribute('aria-label', `Ver detalles de ${nodo.nombre}`)

            grupo.addEventListener('focus', resaltar)
            grupo.addEventListener('blur', quitarResaltado)

            grupo.addEventListener('click', () => {
                nodoAbierto = grupo
                abrirPanel(nodo)
            })

            grupo.addEventListener('keydown', (evento) => {
                if (evento.key === 'Enter' || evento.key === ' ') {
                    evento.preventDefault()
                    nodoAbierto = grupo
                    abrirPanel(nodo)
                    boton.focus()
                }
            })
        }
    }

    // Conexiones: curvas entre nodos, cada una con un punto que viaja por ella
    const viajeros = []
    for (const [i, conexion] of conexiones.entries()) {
        const [x1, y1] = nodoPorId[conexion.origen].pos
        const [x2, y2] = nodoPorId[conexion.destino].pos

        // Punto de control desplazado en perpendicular a la línea
        const curva = conexion.curva ?? 40
        const dx = x2 - x1
        const dy = y2 - y1
        const largo = Math.hypot(dx, dy)
        const cx = (x1 + x2) / 2 + dy / largo * curva
        const cy = (y1 + y2) / 2 - dx / largo * curva

        const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`
        const camino = svgEl('path', {
            class: 'conexion',
            d,
            'data-origen': conexion.origen,
            'data-destino': conexion.destino
        })
        capaConexiones.append(camino)

        // Datos para la animación de dibujado del CSS: largo de la línea y retraso en cascada
        const largoCamino = camino.getTotalLength()
        const tiempo = `${i * 0.15}s`
        camino.style.setProperty('--largo', largoCamino)
        camino.style.setProperty('--retraso', tiempo)

        // Con movimiento reducido no hay puntos viajeros
        if (reducirMovimiento) continue

        const punto = svgEl('circle', {
            class: 'punto',
            r: 3
        })
        capaPuntos.append(punto)

        // Todos los puntos van a la misma velocidad (120 px/s), cada uno desde un sitio distinto
        const duracion = largoCamino / 120 * 1000
        const desfase = Math.random() * duracion
        viajeros.push({ camino, punto, largoCamino, duracion, desfase })
    }

    // Con movimiento reducido, las esferas se quedan quietas y no hay bucle de animación
    if (reducirMovimiento) return

    let tiempoAnterior = 0
    function animar(tiempo) {
        const delta = tiempo - tiempoAnterior
        tiempoAnterior = tiempo

        for (const viajero of viajeros) {
            const fraccion = ((tiempo + viajero.desfase) % viajero.duracion) / viajero.duracion
            const distancia = fraccion * viajero.largoCamino
            const p = viajero.camino.getPointAtLength(distancia)
            viajero.punto.setAttribute('cx', p.x)
            viajero.punto.setAttribute('cy', p.y)
        }

        // Giro de las esferas: el ángulo se acumula para que el cambio de velocidad no dé saltos
        for (const meridiano of meridianos) {
            const velocidad = meridiano.grupo.classList.contains('girando') ? 0.004 : 0.0005
            meridiano.angulo += delta * velocidad
            meridiano.elipse.setAttribute('rx', meridiano.radio * Math.abs(Math.cos(meridiano.angulo)))
        }

        requestAnimationFrame(animar)
    }
    requestAnimationFrame(animar)
}

// Añade una clase de estado (ok, parcial, caido) al nodo con ese id
function marcar(svg, id, clase) {
    const selector = `[data-id="${id}"]`
    const grupo = svg.querySelector(selector)
    grupo.classList.add(clase)
}

// Pinta en el mapa el estado que devuelve API Status
export function aplicarEstado(svg, datos) {
    // Nodos con su propia comprobación en el monitor
    for (const nodo of nodos) {
        if (nodo.monitor === undefined) {
            continue
        }
        const comprobacion = datos.apis.find((api) => api.nombre === nodo.monitor)
        if (comprobacion === undefined) {
            continue
        }
        marcar(svg, nodo.id, comprobacion.ok ? 'ok' : 'caido')
    }

    // Si los datos han llegado, estos tres funcionan seguro
    marcar(svg, 'portfolio', 'ok')
    marcar(svg, 'api-status', 'ok')
    marcar(svg, 'neon', 'ok')

    // APIs del catálogo: las que no tienen nodo propio
    const catalogo = datos.apis.filter(api => !nodos.some(nodo => nodo.monitor === api.nombre))
    const caidas = catalogo.filter(api => !api.ok).length
    marcar(svg, 'apis', caidas === 0 ? 'ok' : 'parcial')
}
