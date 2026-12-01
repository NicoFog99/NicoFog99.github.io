import './style.css'
import '@fontsource-variable/inter'
import { dibujarMapa, aplicarEstado } from './mapa.js'
import { cargarEstado } from './estado.js'

const svg = document.getElementById('mapa')
const estadoCarga = document.getElementById('estado-carga')
const contactoMonitor = document.getElementById('contacto-monitor')
const email = document.getElementById('contacto-email')
const emailTexto = document.getElementById('email-texto')
const revelar = document.querySelectorAll('.revelar')
const cabecera = document.querySelector('header')

// Animación al entrar en pantalla: cada elemento se revela la primera vez que se ve
const vigilante = new IntersectionObserver((entradas) => {
    for (const entrada of entradas) {
        if (entrada.isIntersecting) {
            entrada.target.classList.add('visible')
            vigilante.unobserve(entrada.target)
        }
    }
})

for (const elementoRevelar of revelar) {
    vigilante.observe(elementoRevelar)
}

// Cabecera: se esconde al bajar y reaparece al subir (arriba del todo, siempre visible)
let posicion = 0
window.addEventListener('scroll', () => {
    if (window.scrollY > posicion && window.scrollY > 100) {
        cabecera.classList.add('oculta')
    } else {
        cabecera.classList.remove('oculta')
    }
    posicion = window.scrollY
})

// Email: se monta al hacer clic, para que la dirección no esté escrita en el HTML
email.addEventListener('click', (evento) => {
    evento.preventDefault()
    const usuario = 'nicofog99'
    const dominio = 'gmail.com'
    const direccion = `${usuario}@${dominio}`
    navigator.clipboard.writeText(direccion)
    emailTexto.textContent = `${direccion} · copiado ✓`
    setTimeout(() => { emailTexto.textContent = '' }, 5000)
})

// El mapa se dibuja primero; el estado en directo llega después (Render puede tardar en despertar)
dibujarMapa(svg)
try {
    const datos = await cargarEstado()
    aplicarEstado(svg, datos)
    const fechaCarga = new Date(datos.ultima_comprobacion)
    const hora = fechaCarga.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    estadoCarga.textContent = `Última comprobación: ${hora}`
    contactoMonitor.textContent = `Este portfolio se monitoriza a sí mismo · última comprobación: ${hora}`
} catch (error) {
    console.warn('No se pudo cargar el estado', error)
    estadoCarga.textContent = 'No se ha podido comprobar el estado ahora mismo.'
}
