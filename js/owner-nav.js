import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

// Find every Owner link on the current page
const ownerLinks = document.querySelectorAll('a[href="owner.html"]');

// Hide Owner links by default
ownerLinks.forEach(link => {
    link.hidden = true;
    link.style.display = "none";
});

// Check login and owner approval
onAuthStateChanged(auth, async (user) => {

    // Hide if nobody is logged in
    if (!user) return;

    try {
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) return;

        const data = userSnap.data();

        const isApprovedOwner =
            data.role === "owner" &&
            data.ownerStatus === "approved";

        ownerLinks.forEach(link => {
            link.hidden = !isApprovedOwner;
            link.style.display = isApprovedOwner ? "" : "none";
        });

    } catch (error) {
        console.error("Owner navigation check failed:", error);
    }
});