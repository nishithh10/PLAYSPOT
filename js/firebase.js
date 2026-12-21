// Import Firebase modules
import { initializeApp } from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";

import { getAuth } from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import { getFirestore } from
"https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";


// Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDGNlK5nBZYkrLFuawblnEaxY-0xPEBR3M",
    authDomain: "playspot-b5000.firebaseapp.com",
    projectId: "playspot-b5000",
    storageBucket: "playspot-b5000.firebasestorage.app",
    messagingSenderId: "94311080679",
    appId: "1:94311080679:web:4df348d7b8b779f7e3f842"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);


// Initialize Authentication
export const auth = getAuth(app);


// Initialize Firestore
export const db = getFirestore(app);


// Export app for testing
export { app };

console.log("PlaySpot Firebase initialized successfully!");
