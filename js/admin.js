// ==========================================
// PLAYSPOT - ADMIN BOOKING MANAGEMENT
// ==========================================

import {
    collection,
    doc,
    getDoc,
    getDocs,
    runTransaction,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { auth, db } from "./firebase.js";


// ==========================================
// CHECK ADMIN ACCESS
// ==========================================

async function checkAdmin() {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const userRef = doc(db, "users", user.uid);

    const userSnap = await getDoc(userRef);

    if (!userSnap.exists() || userSnap.data().role !== "admin") {
        throw new Error("Access denied. Admin access required.");
    }

    return true;
}


// ==========================================
// 1. GET ALL BOOKINGS
// ==========================================

export async function getAllBookings() {

    await checkAdmin();

    const snapshot = await getDocs(
        collection(db, "bookings")
    );

    const bookings = snapshot.docs.map(document => ({

        id: document.id,

        ...document.data()

    }));

    // Sort newest bookings first

    bookings.sort((a, b) => {

        const timeA = a.createdAt?.toMillis?.() || 0;

        const timeB = b.createdAt?.toMillis?.() || 0;

        return timeB - timeA;

    });

    return bookings;
}


// ==========================================
// 2. GET A SPECIFIC BOOKING
// ==========================================

export async function getBookingDetails(bookingId) {

    await checkAdmin();

    const bookingRef = doc(db, "bookings", bookingId);

    const bookingSnap = await getDoc(bookingRef);

    if (!bookingSnap.exists()) {
        throw new Error("Booking not found.");
    }

    return {

        id: bookingSnap.id,

        ...bookingSnap.data()

    };
}


// ==========================================
// 3. CONFIRM A BOOKING
// ==========================================

export async function confirmBooking(bookingId) {

    await checkAdmin();

    const bookingRef = doc(db, "bookings", bookingId);

    await runTransaction(db, async (transaction) => {

        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists()) {
            throw new Error("Booking not found.");
        }

        const booking = bookingSnap.data();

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
// 4. CANCEL A BOOKING AS ADMIN
// ==========================================

export async function cancelBookingAsAdmin(bookingId) {

    await checkAdmin();

    const bookingRef = doc(db, "bookings", bookingId);

    await runTransaction(db, async (transaction) => {

        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists()) {
            throw new Error("Booking not found.");
        }

        const booking = bookingSnap.data();

        if (!["pending", "confirmed"].includes(booking.status)) {
            throw new Error("This booking cannot be cancelled.");
        }


        // Support both old and new booking formats

        const slotIds = Array.isArray(booking.slotIds)
            ? booking.slotIds
            : booking.slotId
                ? [booking.slotId]
                : [];

        if (slotIds.length === 0) {
            throw new Error("Booking slot information is missing.");
        }


        // Find all reserved time slots

        const slotRefs = slotIds.map(id =>
            doc(db, "slotReservations", id)
        );


        // Read all reservations before writing

        const slotSnaps = await Promise.all(
            slotRefs.map(ref => transaction.get(ref))
        );


        // Verify slot ownership

        slotSnaps.forEach(snap => {

            if (
                snap.exists() &&
                snap.data().bookingId !== bookingId
            ) {
                throw new Error("Booking slot information is inconsistent.");
            }

        });


        // Update booking status

        transaction.update(bookingRef, {

            status: "cancelled",

            updatedAt: serverTimestamp()

        });


        // Release all associated time slots

        slotRefs.forEach((ref, index) => {

            if (slotSnaps[index].exists()) {

                transaction.delete(ref);

            }

        });

    });

    return "Booking cancelled successfully!";
}


console.log("PlaySpot Admin Backend Loaded!");