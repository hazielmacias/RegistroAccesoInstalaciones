// ========================================
// SISTEMA DE CASA CLUB CON FIREBASE
// ========================================

import { db } from './firebase-config.js';
import { 
    collection, 
    addDoc, 
    getDocs, 
    updateDoc,
    query, 
    where,
    orderBy,
    Timestamp,
    doc
} from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';

// ========================================
// CONFIGURACIÓN
// ========================================

const COLLECTION_NAME = 'casaClubRegistros';

// Elementos del DOM
const form = document.getElementById('casaClubForm');
const btnEntrada = document.getElementById('btnEntrada');
const btnSalida = document.getElementById('btnSalida');
const loadingIndicator = document.getElementById('loadingIndicator');

// ========================================
// FUNCIONES DE FIRESTORE
// ========================================

/**
 * Guarda un nuevo registro de entrada en Firestore
 */
async function guardarRegistro(registro) {
    try {
        const docRef = await addDoc(collection(db, COLLECTION_NAME), {
            ...registro,
            timestamp: Timestamp.now()
        });
        console.log('✅ Entrada registrada con ID:', docRef.id);
        return docRef.id;
    } catch (error) {
        console.error('❌ Error al guardar registro:', error);
        throw error;
    }
}

/**
 * Busca registros activos (sin salida) por número de celular
 */
async function buscarEntradaActiva(celular) {
    try {
        const q = query(
            collection(db, COLLECTION_NAME),
            where('celular', '==', celular),
            where('horaSalida', '==', null)
        );
        
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
            const doc = querySnapshot.docs[0];
            return { id: doc.id, ...doc.data() };
        }
        
        return null;
    } catch (error) {
        console.error('❌ Error al buscar entrada activa:', error);
        throw error;
    }
}

/**
 * Actualiza un registro con la hora de salida
 */
async function actualizarSalida(registroId, horaSalida) {
    try {
        const docRef = doc(db, COLLECTION_NAME, registroId);
        await updateDoc(docRef, {
            horaSalida: horaSalida
        });
        console.log('✅ Salida registrada para ID:', registroId);
        return true;
    } catch (error) {
        console.error('❌ Error al actualizar salida:', error);
        throw error;
    }
}

/**
 * Limpia registros de más de 24 horas
 */
async function limpiarRegistrosAntiguos() {
    try {
        const ahora = new Date();
        const hace24Horas = new Date(ahora.getTime() - (24 * 60 * 60 * 1000));
        
        const q = query(
            collection(db, COLLECTION_NAME),
            where('timestamp', '<', Timestamp.fromDate(hace24Horas))
        );
        
        const querySnapshot = await getDocs(q);
        
        if (querySnapshot.empty) {
            console.log('✅ No hay registros antiguos para eliminar');
            return;
        }
        
        // Nota: En producción, considera usar Cloud Functions para eliminar
        console.log(`🗑️ ${querySnapshot.size} registros antiguos detectados`);
        // La eliminación masiva requeriría más código, se deja como referencia
        
    } catch (error) {
        console.error('❌ Error al limpiar registros:', error);
    }
}

// ========================================
// UTILIDADES
// ========================================

/**
 * Obtiene la hora actual formateada
 */
function obtenerHoraActual() {
    const ahora = new Date();
    return ahora.toLocaleTimeString('es-MX', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
    });
}

/**
 * Limpia el formulario
 */
function limpiarFormulario() {
    form.reset();
}

/**
 * Muestra/oculta el indicador de carga
 */
function toggleLoading(mostrar) {
    if (loadingIndicator) {
        loadingIndicator.style.display = mostrar ? 'block' : 'none';
    }
    
    if (btnEntrada && btnSalida) {
        btnEntrada.disabled = mostrar;
        btnSalida.disabled = mostrar;
        btnEntrada.style.opacity = mostrar ? '0.6' : '1';
        btnSalida.style.opacity = mostrar ? '0.6' : '1';
    }
    
    if (form) {
        form.style.opacity = mostrar ? '0.6' : '1';
    }
}

/**
 * Muestra/oculta la pantalla de carga con logo
 */
function toggleLoadingScreen(mostrar) {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
        if (mostrar) {
            loadingScreen.style.display = 'flex';
            // Forzar reflow para que la animación funcione
            loadingScreen.offsetHeight;
            loadingScreen.classList.add('active');
        } else {
            loadingScreen.classList.remove('active');
            // Ocultar completamente después de la animación
            setTimeout(() => {
                loadingScreen.style.display = 'none';
            }, 300);
        }
    }
}

/**
 * Muestra una notificación temporal
 */
function mostrarNotificacion(mensaje, tipo = 'success') {
    const notif = document.createElement('div');
    notif.className = `notification ${tipo}`;
    notif.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${tipo === 'success' ? '#10B981' : '#EF4444'};
        color: white;
        padding: 16px 24px;
        border-radius: 12px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 12px;
        z-index: 10000;
        font-weight: 500;
        animation: slideIn 0.3s ease;
        max-width: 400px;
    `;
    
    notif.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            ${tipo === 'success' 
                ? '<polyline points="20 6 9 17 4 12"></polyline>' 
                : '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>'
            }
        </svg>
        <span>${mensaje}</span>
    `;
    
    // Agregar estilos de animación si no existen
    if (!document.getElementById('notificationStyles')) {
        const style = document.createElement('style');
        style.id = 'notificationStyles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(400px); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(400px); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notif);
    
    setTimeout(() => {
        notif.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notif.remove(), 300);
    }, 3500);
}

/**
 * Valida número de celular (10 dígitos)
 */
function validarCelular(celular) {
    return /^[0-9]{10}$/.test(celular);
}

/**
 * Valida los datos del formulario
 */
function validarFormulario(nombre, celular, categoria, motivo) {
    if (!nombre || nombre.length < 3) {
        mostrarNotificacion('El nombre debe tener al menos 3 caracteres', 'error');
        return false;
    }
    
    if (!validarCelular(celular)) {
        mostrarNotificacion('El celular debe tener exactamente 10 dígitos', 'error');
        return false;
    }
    
    if (!categoria) {
        mostrarNotificacion('Debes seleccionar una categoría', 'error');
        return false;
    }
    
    if (!motivo || motivo.length < 5) {
        mostrarNotificacion('El motivo debe tener al menos 5 caracteres', 'error');
        return false;
    }
    
    return true;
}

// ========================================
// REGISTRO DE ENTRADA
// ========================================

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const nombre = document.getElementById('nombre').value.trim();
    const celular = document.getElementById('celular').value.trim();
    const categoria = document.getElementById('categoria').value;
    const motivo = document.getElementById('motivo').value.trim();
    
    // Validar formulario
    if (!validarFormulario(nombre, celular, categoria, motivo)) {
        return;
    }
    
    // Mostrar pantalla de carga
    toggleLoadingScreen(true);
    const tiempoInicio = Date.now();
    
    try {
        // Verificar si ya tiene una entrada activa
        const entradaActiva = await buscarEntradaActiva(celular);
        
        if (entradaActiva) {
            // Calcular tiempo transcurrido y esperar si es necesario
            const tiempoTranscurrido = Date.now() - tiempoInicio;
            const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
            
            await new Promise(resolve => setTimeout(resolve, tiempoRestante));
            toggleLoadingScreen(false);
            mostrarNotificacion(
                'Ya tienes una entrada activa. Registra tu salida primero.', 
                'error'
            );
            return;
        }
        
        // Crear registro
        const registro = {
            nombre,
            celular,
            categoria,
            motivo,
            horaEntrada: obtenerHoraActual(),
            horaSalida: null,
            fecha: new Date().toISOString()
        };
        
        // Guardar en Firestore
        await guardarRegistro(registro);
        
        // Calcular tiempo transcurrido y esperar mínimo 2 segundos
        const tiempoTranscurrido = Date.now() - tiempoInicio;
        const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
        
        await new Promise(resolve => setTimeout(resolve, tiempoRestante));
        
        // Ocultar pantalla de carga
        toggleLoadingScreen(false);
        
        // Pequeño delay para suavizar la transición
        setTimeout(() => {
            // Mostrar éxito
            mostrarNotificacion('Salida registrada correctamente');
            
            // Limpiar formulario
            limpiarFormulario();
        }, 200);
        
    } catch (error) {
        console.error('❌ Error:', error);
        // Calcular tiempo transcurrido y esperar si es necesario
        const tiempoTranscurrido = Date.now() - tiempoInicio;
        const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
        
        await new Promise(resolve => setTimeout(resolve, tiempoRestante));
        toggleLoadingScreen(false);
        mostrarNotificacion('Error al registrar entrada. Intenta de nuevo.', 'error');
    }
});

// ========================================
// REGISTRO DE SALIDA
// ========================================

btnSalida.addEventListener('click', async () => {
    const celular = document.getElementById('celular').value.trim();
    
    // Validar que se haya ingresado el celular
    if (!celular) {
        mostrarNotificacion('Por favor ingresa tu número de celular', 'error');
        return;
    }
    
    if (!validarCelular(celular)) {
        mostrarNotificacion('El celular debe tener 10 dígitos', 'error');
        return;
    }
    
    // Mostrar pantalla de carga
    toggleLoadingScreen(true);
    const tiempoInicio = Date.now();
    
    try {
        // Buscar entrada activa
        const entradaActiva = await buscarEntradaActiva(celular);
        
        if (!entradaActiva) {
            // Calcular tiempo transcurrido y esperar si es necesario
            const tiempoTranscurrido = Date.now() - tiempoInicio;
            const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
            
            await new Promise(resolve => setTimeout(resolve, tiempoRestante));
            toggleLoadingScreen(false);
            mostrarNotificacion(
                'No se encontró una entrada activa con ese número de celular', 
                'error'
            );
            return;
        }
        
        // Registrar salida
        await actualizarSalida(entradaActiva.id, obtenerHoraActual());
        
        // Calcular tiempo transcurrido y esperar mínimo 2 segundos
        const tiempoTranscurrido = Date.now() - tiempoInicio;
        const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
        
        await new Promise(resolve => setTimeout(resolve, tiempoRestante));
        
        // Ocultar pantalla de carga
        toggleLoadingScreen(false);
        
        // Pequeño delay para suavizar la transición
        setTimeout(() => {
            // Mostrar éxito
            mostrarNotificacion('Entrada registrada correctamente');
            
            // Limpiar formulario
            limpiarFormulario();
        }, 200);
        
    } catch (error) {
        console.error('❌ Error:', error);
        // Calcular tiempo transcurrido y esperar si es necesario
        const tiempoTranscurrido = Date.now() - tiempoInicio;
        const tiempoRestante = Math.max(0, 2000 - tiempoTranscurrido);
        
        await new Promise(resolve => setTimeout(resolve, tiempoRestante));
        toggleLoadingScreen(false);
        mostrarNotificacion('Error al registrar salida. Intenta de nuevo.', 'error');
    }
});

// ========================================
// VALIDACIÓN DE CONEXIÓN
// ========================================

async function verificarConexion() {
    try {
        // Intenta hacer una consulta simple para verificar conexión
        const q = query(collection(db, COLLECTION_NAME));
        await getDocs(q);
        console.log('✅ Conexión a Firebase establecida');
        return true;
    } catch (error) {
        console.error('❌ Error de conexión a Firebase:', error);
        mostrarNotificacion('Error de conexión. Verifica tu internet.', 'error');
        return false;
    }
}

// ========================================
// LIMPIEZA AUTOMÁTICA
// ========================================

function programarLimpiezaAutomatica() {
    // Limpiar al iniciar
    limpiarRegistrosAntiguos();
    
    // Limpiar cada hora
    setInterval(() => {
        console.log('🔄 Ejecutando limpieza automática...');
        limpiarRegistrosAntiguos();
    }, 60 * 60 * 1000); // Cada hora
    
    console.log('⏰ Limpieza automática programada (cada hora)');
}

// ========================================
// INICIALIZACIÓN
// ========================================

document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Iniciando sistema Casa Club...');
    
    try {
        // Verificar conexión
        const conectado = await verificarConexion();
        
        if (conectado) {
            // Programar limpieza automática
            programarLimpiezaAutomatica();
            console.log('✅ Sistema Casa Club inicializado correctamente');
        }
    } catch (error) {
        console.error('❌ Error en inicialización:', error);
        mostrarNotificacion('Error al inicializar el sistema', 'error');
    }
});