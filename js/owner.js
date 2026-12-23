// ==========================================
// PLAYSPOT - TURF OWNER BACKEND
// ==========================================

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    query,
    where,
    runTransaction,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { auth, db } from "./firebase.js";


// ==========================================
// CHECK OWNER ACCESS
// ==========================================

export async function checkOwner() {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const userRef = doc(db, "users", user.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        throw new Error("User profile not found.");
    }

    const profile = userSnap.data();

    if (
        profile.role !== "owner" ||
        profile.ownerStatus !== "approved"
    ) {
        throw new Error("Owner access denied.");
    }

    return user;
}


// ==========================================
// 1. GET MY FACILITIES
// ==========================================

export async function getMyFacilities() {

    const user = await checkOwner();

    const q = query(
        collection(db, "facilities"),
        where("ownerId", "==", user.uid)
    );

    const snapshot = await getDocs(q);

    return snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
    }));
}


// ==========================================
// 2. ADD NEW FACILITY
// ==========================================

export async function addOwnedFacility(data) {

    const user = await checkOwner();

    const name = (data.name || "").trim();
    const sport = (data.sport || "").trim();
    const location = (data.location || "").trim();
    const price = Number(data.pricePerHour);

    if (!name || !sport || !location) {
        throw new Error("Fill all required fields.");
    }

    if (!Number.isFinite(price) || price <= 0) {
        throw new Error("Enter a valid hourly price.");
    }

    const facilityData = {
        name: name,
        sport: sport,
        location: location,
        pricePerHour: price,
        description: data.description || "",
        imageUrl: data.imageUrl || "",
        ownerId: user.uid,
        active: true,
        createdAt: serverTimestamp()
    };

    const result = await addDoc(
        collection(db, "facilities"),
        facilityData
    );

    return result.id;
}


// ==========================================
// 3. UPDATE OWNED FACILITY
// ==========================================

export async function updateOwnedFacility(id, updates) {

    const user = await checkOwner();

    const facilityRef = doc(db, "facilities", id);
    const facilitySnap = await getDoc(facilityRef);

    if (!facilitySnap.exists()) {
        throw new Error("Facility not found.");
    }

    if (facilitySnap.data().ownerId !== user.uid) {
        throw new Error("You cannot edit another owner's facility.");
    }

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

        if (!Number.isFinite(price) || price <= 0) {
            throw new Error("Invalid price.");
        }

        safeUpdates.pricePerHour = price;
    }

    if ("active" in safeUpdates &&
        typeof safeUpdates.active !== "boolean") {

        throw new Error("Invalid facility status.");

    }

    safeUpdates.updatedAt = serverTimestamp();

    await updateDoc(facilityRef, safeUpdates);

    return "Facility updated successfully!";
}


// ==========================================
// 4. DEACTIVATE FACILITY
// ==========================================

export async function deactivateOwnedFacility(id) {

    return updateOwnedFacility(id, {
        active: false
    });
}


// ==========================================
// 5. GET OWNER BOOKINGS
// ==========================================

export async function getOwnerBookings() {

    const user = await checkOwner();

    const q = query(
        collection(db, "bookings"),
        where("ownerId", "==", user.uid)
    );

    const snapshot = await getDocs(q);

    const bookings = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
    }));

    bookings.sort((a, b) => {

        const comparison = a.date.localeCompare(b.date);

        if (comparison !== 0) {
            return comparison;
        }

        return a.startTime.localeCompare(b.startTime);
    });

    return bookings;
}


// ==========================================
// 6. CONFIRM OWNER BOOKING
// ==========================================

export async function confirmOwnerBooking(bookingId) {

    const user = await checkOwner();

    const bookingRef = doc(db, "bookings", bookingId);

    await runTransaction(db, async transaction => {

        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists()) {
            throw new Error("Booking not found.");
        }

        const booking = bookingSnap.data();

        const facilityRef = doc(
            db,
            "facilities",
            booking.facilityId
        );

        const facilitySnap = await transaction.get(facilityRef);

        if (!facilitySnap.exists()) {
            throw new Error("Facility not found.");
        }

        if (facilitySnap.data().ownerId !== user.uid) {
            throw new Error("You cannot manage this booking.");
        }

        if (booking.status !== "pending") {
            throw new Error("Only pending bookings can be confirmed.");
        }

        transaction.update(bookingRef, {
            status: "confirmed",
            updatedAt: serverTimestamp()
        });

    });

    return "Booking confirmed successfully!";
}


// ==========================================
// 7. CANCEL OWNER BOOKING
// ==========================================

export async function cancelOwnerBooking(bookingId) {

    const user = await checkOwner();

    const bookingRef = doc(db, "bookings", bookingId);

    await runTransaction(db, async transaction => {

        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists()) {
            throw new Error("Booking not found.");
        }

        const booking = bookingSnap.data();

        const facilityRef = doc(
            db,
            "facilities",
            booking.facilityId
        );

        const facilitySnap = await transaction.get(facilityRef);

        if (!facilitySnap.exists()) {
            throw new Error("Facility not found.");
        }

        if (facilitySnap.data().ownerId !== user.uid) {
            throw new Error("You cannot cancel this booking.");
        }

        if (!["pending", "confirmed"].includes(booking.status)) {
            throw new Error("This booking cannot be cancelled.");
        }

        const slotIds = Array.isArray(booking.slotIds)
            ? booking.slotIds
            : booking.slotId
                ? [booking.slotId]
                : [];

        if (slotIds.length === 0) {
            throw new Error("Booking slots not found.");
        }

        const slotRefs = slotIds.map(id =>
            doc(db, "slotReservations", id)
        );

        const slotSnaps = await Promise.all(
            slotRefs.map(ref => transaction.get(ref))
        );

        slotSnaps.forEach(snap => {

            if (
                snap.exists() &&
                snap.data().bookingId !== bookingId
            ) {
                throw new Error("Slot information is inconsistent.");
            }

        });

        transaction.update(bookingRef, {
            status: "cancelled",
            updatedAt: serverTimestamp()
        });

        slotRefs.forEach((ref, index) => {

            if (slotSnaps[index].exists()) {
                transaction.delete(ref);
            }

        });

    });

    return "Booking cancelled successfully!";
}


console.log("PlaySpot Owner Backend Loaded!");