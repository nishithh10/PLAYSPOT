// ======================================
// PLAYSPOT - USER PROFILE MANAGEMENT
// ======================================

import {
    doc,
    getDoc,
    updateDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { auth, db } from "./firebase.js";


// ======================================
// 1. GET USER PROFILE
// ======================================

export async function getUserProfile() {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const userRef = doc(db, "users", user.uid);

    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        throw new Error("User profile not found.");
    }

    return {
        uid: user.uid,
        ...userSnap.data(),
        email: user.email
    };

}


// ======================================
// 2. UPDATE USER PROFILE
// ======================================

export async function updateUserProfile({
    fullName,
    phoneNumber
}) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const name = (fullName || "").trim();

    if (name.length < 2 || name.length > 80) {
        throw new Error("Name must contain 2-80 characters.");
    }

    const phone = (phoneNumber || "").trim();

    if (
        phone !== "" &&
        !/^\+?[0-9]{10,15}$/.test(phone)
    ) {
        throw new Error("Enter a valid phone number.");
    }

    const userRef = doc(db, "users", user.uid);

    await updateDoc(userRef, {

        fullName: name,

        phoneNumber: phone,

        updatedAt: serverTimestamp()

    });

    return await getUserProfile();

}


// ======================================
// 3. GET CURRENT USER ROLE
// ======================================

export async function getUserRole() {

    const profile = await getUserProfile();

    return profile.role;

}


console.log("PlaySpot User Profile Backend Loaded!");