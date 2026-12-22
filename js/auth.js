// ==========================================
// PLAYSPOT - AUTHENTICATION
// ==========================================

// Import Firebase authentication
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

// Import Firestore functions
import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Firebase connection
import { auth, db } from "./firebase.js";


// ==========================================
// HTML ELEMENTS
// ==========================================

const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");

const message = document.getElementById("message");
const signedInAs = document.getElementById("signedInAs");

const logoutBtn = document.getElementById("logoutBtn");

const signedInActions =
    document.getElementById("signedInActions");

const authForms =
    document.getElementById("authForms");


// ==========================================
// DISPLAY MESSAGES
// ==========================================

function showMessage(text, success = false) {

    if (!message) return;

    message.innerText = text;

    message.style.color = success ? "green" : "red";

}


// ==========================================
// USER REGISTRATION
// ==========================================

if (registerForm) {

    registerForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const name =
            document.getElementById("registerName").value.trim();

        const email =
            document.getElementById("registerEmail").value.trim();

        const password =
            document.getElementById("registerPassword").value;

        const confirmPassword =
            document.getElementById("confirmPassword").value;


        if (password !== confirmPassword) {

            showMessage("Passwords do not match!");

            return;

        }

        try {

            const userCredential =
                await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

            const user = userCredential.user;

            // Create user profile in Firestore
            await setDoc(doc(db, "users", user.uid), {

                uid: user.uid,

                fullName: name,

                email: email,

                role: "user",

                createdAt: serverTimestamp()

            });

            showMessage(
                "Registration successful! Welcome to PlaySpot.",
                true
            );

            registerForm.reset();

        }

        catch (error) {

            console.error(error);

            showMessage(error.message);

        }

    });

}


// ==========================================
// USER LOGIN
// ==========================================

if (loginForm) {

    loginForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        const email =
            document.getElementById("loginEmail").value.trim();

        const password =
            document.getElementById("loginPassword").value;

        try {

            await signInWithEmailAndPassword(
                auth,
                email,
                password
            );

            showMessage(
                "Login successful! Welcome back.",
                true
            );

            loginForm.reset();

        }

        catch (error) {

            console.error(error);

            showMessage(
                "Login failed: " + error.message
            );

        }

    });

}


// ==========================================
// USER LOGOUT
// ==========================================

if (logoutBtn) {

    logoutBtn.addEventListener("click", async () => {

        try {

            await signOut(auth);

            showMessage(
                "Logged out successfully.",
                true
            );

        }

        catch (error) {

            console.error(error);

            showMessage(error.message);

        }

    });

}


// ==========================================
// CHECK LOGIN STATUS
// ==========================================

onAuthStateChanged(auth, (user) => {

    if (user) {

        if (signedInAs) {

            signedInAs.innerText =
                "You're signed in as " + user.email +
                ". Where would you like to go next?";

        }

        if (logoutBtn) {
            logoutBtn.hidden = false;
        }

        if (signedInActions) {
            signedInActions.hidden = false;
        }

        if (authForms) {
            authForms.hidden = true;
        }

    }

    else {

        if (signedInAs) {

            signedInAs.innerText =
                "You are currently logged out.";

        }

        if (logoutBtn) {
            logoutBtn.hidden = true;
        }

        if (signedInActions) {
            signedInActions.hidden = true;
        }

        if (authForms) {
            authForms.hidden = false;
        }

    }

});

console.log("PlaySpot Authentication Loaded!");