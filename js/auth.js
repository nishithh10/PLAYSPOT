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

// Import our Firebase connection
import { auth, db } from "./firebase.js";


// HTML elements
const registerForm = document.getElementById("registerForm");
const loginForm = document.getElementById("loginForm");

const message = document.getElementById("message");
const signedInAs = document.getElementById("signedInAs");

const logoutBtn = document.getElementById("logoutBtn");
const signedInActions = document.getElementById("signedInActions");
const authForms = document.getElementById("authForms");


// Display messages
function showMessage(text, success = false) {

    message.innerText = text;

    message.style.color = success ? "green" : "red";

}


// USER REGISTRATION
registerForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const name = document.getElementById("registerName").value.trim();

    const email = document.getElementById("registerEmail").value.trim();

    const password = document.getElementById("registerPassword").value;

    const confirmPassword = document.getElementById("confirmPassword").value;


    if (password !== confirmPassword) {

        showMessage("Passwords do not match!");

        return;

    }

    try {

        // Create Firebase account
        const userCredential = await createUserWithEmailAndPassword(
            auth,
            email,
            password
        );

        const user = userCredential.user;

        // Save user details in Firestore
        await setDoc(doc(db, "users", user.uid), {

            uid: user.uid,

            fullName: name,

            email: email,

            role: "user",

            createdAt: serverTimestamp()

        });

        showMessage("Registration successful! Welcome to PlaySpot.", true);

        registerForm.reset();

    }

    catch (error) {

        console.error(error);

        showMessage(error.message);

    }

});


// USER LOGIN
loginForm.addEventListener("submit", async (e) => {

    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();

    const password = document.getElementById("loginPassword").value;


    try {

        await signInWithEmailAndPassword(auth, email, password);

        showMessage("Login successful! Welcome back.", true);

        loginForm.reset();

    }

    catch (error) {

        console.error(error);

        showMessage("Login failed: " + error.message);

    }

});


// USER LOGOUT
logoutBtn.addEventListener("click", async () => {

    try {

        await signOut(auth);

        showMessage("Logged out successfully.", true);

    }

    catch (error) {

        showMessage(error.message);

    }

});


// Check login status
onAuthStateChanged(auth, (user) => {
    if (user) {
        signedInAs.innerText = "You're signed in as " + user.email + ". Where would you like to go next?";
        logoutBtn.hidden = false;
        signedInActions.hidden = false;
        authForms.hidden = true;
    } else {
        signedInAs.innerText = "You are currently logged out.";
        logoutBtn.hidden = true;
        signedInActions.hidden = true;
        authForms.hidden = false;
    }
});