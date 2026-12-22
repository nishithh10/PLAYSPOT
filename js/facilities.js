// PlaySpot - Facility Management Backend

import {
    collection,
    addDoc,
    getDocs,
    getDoc,
    doc,
    updateDoc,
    query,
    where,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { auth, db } from "./firebase.js";


// CHECK WHETHER THE CURRENT USER IS AN ADMIN

async function checkAdmin() {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const userRef = doc(db, "users", user.uid);

    const userSnap = await getDoc(userRef);

    if (!userSnap.exists() || userSnap.data().role !== "admin") {
        throw new Error("Access denied. Admin privileges required.");
    }

    return true;
}


// 1. ADD A NEW SPORTS FACILITY

export async function addFacility(facilityData) {

    await checkAdmin();

    const {
        name,
        sport,
        location,
        pricePerHour,
        description,
        imageUrl = ""
    } = facilityData;

    if (!name || !sport || !location) {
        throw new Error("Name, sport and location are required.");
    }

    const price = Number(pricePerHour);

    if (!Number.isFinite(price) || price < 0) {
        throw new Error("Enter a valid facility price.");
    }

    const facility = {
        name: name.trim(),
        sport: sport.trim(),
        location: location.trim(),
        pricePerHour: price,
        description: description || "",
        imageUrl: imageUrl || "",
        active: true,
        createdAt: serverTimestamp()
    };

    const result = await addDoc(
        collection(db, "facilities"),
        facility
    );

    console.log("Facility added:", result.id);

    return result.id;
}


// 2. GET ALL ACTIVE FACILITIES
// This function is for the public website.

export async function getActiveFacilities() {

    const q = query(
        collection(db, "facilities"),
        where("active", "==", true)
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map(document => ({
        id: document.id,
        ...document.data()
    }));
}


// 3. GET ALL FACILITIES
// This function is for the admin dashboard.

export async function getAllFacilities() {

    await checkAdmin();

    const snapshot = await getDocs(
        collection(db, "facilities")
    );

    return snapshot.docs.map(document => ({
        id: document.id,
        ...document.data()
    }));
}


// 4. UPDATE A FACILITY

export async function updateFacility(id, updates) {

    await checkAdmin();

    const allowedFields = [
        "name",
        "sport",
        "location",
        "pricePerHour",
        "description",
        "imageUrl",
        "active"
    ];

    const safeUpdates = {};

    for (const [key, value] of Object.entries(updates)) {

        if (!allowedFields.includes(key)) {
            throw new Error("Invalid field: " + key);
        }

        safeUpdates[key] = value;
    }

    if ("pricePerHour" in safeUpdates) {

        const price = Number(safeUpdates.pricePerHour);

        if (!Number.isFinite(price) || price < 0) {
            throw new Error("Invalid price.");
        }

        safeUpdates.pricePerHour = price;
    }

    safeUpdates.updatedAt = serverTimestamp();

    await updateDoc(
        doc(db, "facilities", id),
        safeUpdates
    );

    console.log("Facility updated successfully.");
}


// 5. DEACTIVATE A FACILITY

export async function deactivateFacility(id) {

    await checkAdmin();

    await updateDoc(
        doc(db, "facilities", id),
        {
            active: false,
            updatedAt: serverTimestamp()
        }
    );

    console.log("Facility deactivated.");
}

console.log("PlaySpot Facility Backend Loaded!");