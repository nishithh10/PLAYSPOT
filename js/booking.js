// ==========================================
// PLAYSPOT - BOOKING BACKEND
// Supports 1, 2 and 3 hour bookings
// ==========================================

import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    where,
    runTransaction,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

import { auth, db } from "./firebase.js";


// ==========================================
// 1. CREATE A BOOKING
// ==========================================

export async function createBooking({
    facilityId,
    date,
    startTime,
    endTime
}) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login before booking.");
    }

    if (!facilityId || !date || !startTime || !endTime) {
        throw new Error("Please provide all booking details.");
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new Error("Invalid booking date.");
    }

    const [year, month, day] = date.split("-").map(Number);

    const selectedDate = new Date(year, month - 1, day);

    if (
        selectedDate.getFullYear() !== year ||
        selectedDate.getMonth() !== month - 1 ||
        selectedDate.getDate() !== day
    ) {
        throw new Error("Invalid booking date.");
    }

    // Prevent past bookings
    const today = new Date();

    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
        throw new Error("You cannot book a past date.");
    }

    // Validate starting and ending times
    if (!/^(0[6-9]|1\d|2[0-2]):00$/.test(startTime)) {
        throw new Error("Invalid starting time.");
    }

    if (!/^(0[7-9]|1\d|2[0-3]):00$/.test(endTime)) {
        throw new Error("Invalid ending time.");
    }

    const startHour = Number(startTime.slice(0, 2));
    const endHour = Number(endTime.slice(0, 2));

    const duration = endHour - startHour;

    // Allow 1, 2 or 3 hour bookings
    if (duration < 1 || duration > 3) {
        throw new Error("Bookings must be between 1 and 3 hours.");
    }


    // Generate individual hourly slots
    const slotTimes = [];

    for (let hour = startHour; hour < endHour; hour++) {

        slotTimes.push(
            String(hour).padStart(2, "0") + ":00"
        );

    }


    // Generate Firestore references
    const bookingRef = doc(collection(db, "bookings"));

    const facilityRef = doc(db, "facilities", facilityId);

    const slotIds = slotTimes.map(time =>
        `${facilityId}_${date}_${time}`
    );

    const slotRefs = slotIds.map(id =>
        doc(db, "slotReservations", id)
    );


    // ======================================
    // FIRESTORE TRANSACTION
    // ======================================

    await runTransaction(db, async (transaction) => {

        // Read facility
        const facilitySnap = await transaction.get(facilityRef);

        if (!facilitySnap.exists()) {
            throw new Error("Facility not found.");
        }

        const facility = facilitySnap.data();

        if (facility.active !== true) {
            throw new Error("This facility is unavailable.");
        }


        // Check all selected time slots
        const slotSnaps = await Promise.all(
            slotRefs.map(ref => transaction.get(ref))
        );

        if (slotSnaps.some(snap => snap.exists())) {
            throw new Error(
                "One or more selected time slots are already booked."
            );
        }


        // Calculate price
        const price = Number(facility.pricePerHour);

        if (!Number.isFinite(price) || price < 0) {
            throw new Error("Invalid facility price.");
        }

        const totalPrice = price * duration;


        // ======================================
        // BOOKING DOCUMENT
        // ======================================

        const bookingData = {

            userId: user.uid,

           facilityId: facilityId,

ownerId: facility.ownerId || "",

facilityName: facility.name,

            facilityName: facility.name,

            date: date,

            startTime: startTime,

            endTime: endTime,

            durationHours: duration,

            pricePerHour: price,

            totalPrice: totalPrice,

            slotIds: slotIds,

            slotTimes: slotTimes,

            status: "pending",

            createdAt: serverTimestamp()

        };


        // ======================================
        // SLOT RESERVATION DOCUMENTS
        // ======================================

        transaction.set(bookingRef, bookingData);

        slotRefs.forEach((slotRef, index) => {

            const hour = Number(
                slotTimes[index].slice(0, 2)
            );

            const nextHour =
                String(hour + 1).padStart(2, "0") + ":00";

            transaction.set(slotRef, {

                bookingId: bookingRef.id,

                facilityId: facilityId,

                date: date,

                startTime: slotTimes[index],

                endTime: nextHour,

                createdAt: serverTimestamp()

            });

        });

    });


    console.log("Booking created:", bookingRef.id);

    return bookingRef.id;

}


// ==========================================
// 2. GET MY BOOKINGS
// ==========================================

export async function getMyBookings() {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const q = query(
        collection(db, "bookings"),
        where("userId", "==", user.uid)
    );

    const snapshot = await getDocs(q);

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
// 3. CANCEL A BOOKING
// ==========================================

export async function cancelBooking(bookingId) {

    const user = auth.currentUser;

    if (!user) {
        throw new Error("Please login first.");
    }

    const bookingRef = doc(db, "bookings", bookingId);


    await runTransaction(db, async (transaction) => {

        const bookingSnap = await transaction.get(bookingRef);

        if (!bookingSnap.exists()) {
            throw new Error("Booking not found.");
        }

        const booking = bookingSnap.data();

        if (booking.userId !== user.uid) {
            throw new Error("You cannot cancel another user's booking.");
        }

        if (!["pending", "confirmed"].includes(booking.status)) {
            throw new Error("This booking cannot be cancelled.");
        }


        // Support both new multi-hour bookings
        // and older single-hour bookings
        const slotIds = Array.isArray(booking.slotIds)
            ? booking.slotIds
            : booking.slotId
                ? [booking.slotId]
                : [];

        if (slotIds.length === 0) {
            throw new Error("Booking slot information is missing.");
        }


        const slotRefs = slotIds.map(id =>
            doc(db, "slotReservations", id)
        );


        // Read all slot documents
        const slotSnaps = await Promise.all(
            slotRefs.map(ref => transaction.get(ref))
        );


        // Verify reservations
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


        // Release all reserved slots
        slotRefs.forEach((ref, index) => {

            if (slotSnaps[index].exists()) {
                transaction.delete(ref);
            }

        });

    });


    return "Booking cancelled successfully.";

}


console.log("PlaySpot Booking Backend Loaded!");