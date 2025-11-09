// ========================================
// CONFIGURACIÓN DE FIREBASE
// ========================================

import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/12.5.0/firebase-firestore.js';

// Configuración de Firebase
const firebaseConfig = {
    apiKey: "AIzaSyAziif28i11Qn0RyRjhXvnmdFYpeaTJvGU",
    authDomain: "formulariocasaclub.firebaseapp.com",
    projectId: "formulariocasaclub",
    storageBucket: "formulariocasaclub.firebasestorage.app",
    messagingSenderId: "590792586665",
    appId: "1:590792586665:web:6cfdd9b44cbd88112600b8"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Inicializar Firestore
export const db = getFirestore(app);

console.log('✅ Firebase inicializado correctamente');