const express = require('express');
const router = express.Router();
const { promisePool: db } = require('../config/db');

// Middleware to check if guest is logged in
const isAuthenticated = (req, res, next) => {
    if (req.session.user) {
        return next();
    }
    res.redirect('/auth/login');
};

// Guest Profile
router.get('/profile', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM guests WHERE id = ?', [req.session.user.id]);
        const guest = rows[0];

        // Calculate Loyalty Tier Logic
        let tier = 'Silver';
        let nextTier = 'Gold';
        let pointsNeeded = 200 - (guest.loyalty_points || 0);
        let progress = ((guest.loyalty_points || 0) / 200) * 100;

        if ((guest.loyalty_points || 0) >= 200 && (guest.loyalty_points || 0) < 500) {
            tier = 'Gold';
            nextTier = 'Platinum';
            pointsNeeded = 500 - guest.loyalty_points;
            progress = ((guest.loyalty_points - 200) / 300) * 100;
        } else if ((guest.loyalty_points || 0) >= 500) {
            tier = 'Platinum';
            nextTier = 'Max';
            pointsNeeded = 0;
            progress = 100;
        }

        res.render('profile', { guest, tier, nextTier, pointsNeeded, progress });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching profile');
    }
});

// View Booking
router.get('/bookings', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT b.*, r.room_number, r.room_type 
             FROM bookings b 
             JOIN rooms r ON b.room_id = r.id 
             WHERE b.guest_id = ?`,
            [req.session.user.id]
        );
        res.render('view-bookings', { bookings: rows });
    } catch (err) {
        res.status(500).send('Error fetching bookings');
    }
});

// Book Room Page
router.get('/book-room', isAuthenticated, async (req, res) => {
    try {
        const [rooms] = await db.query('SELECT * FROM rooms WHERE status = "Available"');
        res.render('book-room', { rooms });
    } catch (err) {
        res.status(500).send('Error fetching rooms');
    }
});

// Book Room Logic
router.post('/book-room', isAuthenticated, async (req, res) => {
    const { room_id, check_in_date, check_out_date } = req.body;
    try {
        const [room] = await db.query('SELECT price_per_night FROM rooms WHERE id = ?', [room_id]);
        const price = room[0].price_per_night;

        // Simple days calculation (for demo purposes)
        const diff = new Date(check_out_date) - new Date(check_in_date);
        const nights = Math.ceil(diff / (1000 * 60 * 60 * 24));
        const total_amount = price * (nights > 0 ? nights : 1);

        const [result] = await db.query(
            'INSERT INTO bookings (guest_id, room_id, check_in_date, check_out_date, total_amount, status) VALUES (?, ?, ?, ?, ?, "Pending")',
            [req.session.user.id, room_id, check_in_date, check_out_date, total_amount]
        );

        res.redirect(`/guest/payment/${result.insertId}`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Booking failed');
    }
});

// Payment Page
router.get('/payment/:booking_id', isAuthenticated, async (req, res) => {
    const { booking_id } = req.params;
    try {
        const [rows] = await db.query('SELECT * FROM bookings WHERE id = ? AND guest_id = ?', [booking_id, req.session.user.id]);
        if (rows.length === 0) return res.status(404).send('Booking not found');
        res.render('payment', { booking: rows[0] });
    } catch (err) {
        res.status(500).send('Error loading payment page');
    }
});

// Payment Logic
router.post('/payment/:booking_id', isAuthenticated, async (req, res) => {
    const { booking_id } = req.params;
    const { payment_method } = req.body;
    try {
        const [booking] = await db.query('SELECT total_amount, room_id FROM bookings WHERE id = ?', [booking_id]);

        await db.query(
            'INSERT INTO payments (booking_id, amount, payment_method, payment_status, transaction_id) VALUES (?, ?, ?, "Completed", ?)',
            [booking_id, booking[0].total_amount, payment_method, 'TXN' + Date.now()]
        );

        await db.query('UPDATE bookings SET status = "Confirmed" WHERE id = ?', [booking_id]);
        await db.query('UPDATE rooms SET status = "Occupied" WHERE id = ?', [booking[0].room_id]);

        res.redirect('/guest/bookings');
    } catch (err) {
        console.error(err);
        res.status(500).send('Payment failed');
    }
});

// Feedback Page
router.get('/feedback', isAuthenticated, (req, res) => {
    res.render('feedback');
});

// Feedback Logic
router.post('/feedback', isAuthenticated, async (req, res) => {
    const { rating, comment } = req.body;
    try {
        await db.query(
            'INSERT INTO feedback (guest_id, rating, comment) VALUES (?, ?, ?)',
            [req.session.user.id, rating, comment]
        );
        res.redirect('/guest/profile');
    } catch (err) {
        res.status(500).send('Feedback submission failed');
    }
});

// Add Service to Booking
router.post('/add-service', isAuthenticated, async (req, res) => {
    const { service_id } = req.body;
    try {
        // Find the latest active/pending booking for this guest
        const [bookings] = await db.query(
            'SELECT id FROM bookings WHERE guest_id = ? AND status IN ("Pending", "Confirmed", "CheckedIn") ORDER BY created_at DESC LIMIT 1',
            [req.session.user.id]
        );

        if (bookings.length === 0) {
            return res.status(400).json({ error: 'No active booking found to add services to.' });
        }

        const booking_id = bookings[0].id;

        // Add service to booking_services
        await db.query(
            'INSERT INTO booking_services (booking_id, service_id) VALUES (?, ?)',
            [booking_id, service_id]
        );

        res.json({ message: 'Service added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add service' });
    }
});

// Guest Requests (Concierge)
router.get('/request', isAuthenticated, async (req, res) => {
    try {
        const [requests] = await db.query(
            'SELECT * FROM guest_requests WHERE guest_id = ? ORDER BY created_at DESC',
            [req.session.user.id]
        );
        res.render('guest-request', { requests });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error loading requests');
    }
});

router.post('/request', isAuthenticated, async (req, res) => {
    const { request_type, details } = req.body;
    try {
        await db.query(
            'INSERT INTO guest_requests (guest_id, request_type, details) VALUES (?, ?, ?)',
            [req.session.user.id, request_type, details]
        );
        res.redirect('/guest/request');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error submitting request');
    }
});


// Cancel Booking Logic
router.post('/cancel-booking/:id', isAuthenticated, async (req, res) => {
    const bookingId = req.params.id;
    try {
        // Fetch booking to verify ownership and current status
        const [rows] = await db.query('SELECT * FROM bookings WHERE id = ? AND guest_id = ?', [bookingId, req.session.user.id]);

        if (rows.length === 0) {
            return res.status(404).send('Booking not found or unauthorized');
        }

        const booking = rows[0];

        if (['CheckedIn', 'CheckedOut', 'Cancelled'].includes(booking.status)) {
            return res.status(400).send('Cannot cancel this booking');
        }

        // Proceed to cancel
        await db.query('UPDATE bookings SET status = "Cancelled" WHERE id = ?', [bookingId]);

        // If it was confirmed, release the room
        if (booking.status === 'Confirmed') {
            await db.query('UPDATE rooms SET status = "Available" WHERE id = ?', [booking.room_id]);
        }

        res.redirect('/guest/bookings');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error cancelling booking');
    }
});

module.exports = router;

