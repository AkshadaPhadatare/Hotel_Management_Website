const express = require('express');
const router = express.Router();
const { promisePool: db } = require('../config/db');

// Get all rooms
// Get all rooms with their release date if occupied
router.get('/rooms', async (req, res) => {
    try {
        const query = `
            SELECT r.*, 
            (SELECT check_out_date FROM bookings b 
             WHERE b.room_id = r.id 
             AND b.status IN ('Confirmed', 'CheckedIn') 
             ORDER BY b.check_out_date DESC LIMIT 1) as release_date
            FROM rooms r
        `;
        const [rows] = await db.query(query);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create a new booking
router.post('/bookings', async (req, res) => {
    const { guest_id, room_id, check_in_date, check_out_date, total_amount } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO bookings (guest_id, room_id, check_in_date, check_out_date, total_amount, status) VALUES (?, ?, ?, ?, ?, "Confirmed")',
            [guest_id, room_id, check_in_date, check_out_date, total_amount]
        );

        // Update room status
        await db.query('UPDATE rooms SET status = "Occupied" WHERE id = ?', [room_id]);

        res.status(201).json({ id: result.insertId, message: 'Booking confirmed' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add a new room
router.post('/rooms', async (req, res) => {
    const { room_number, room_type, price_per_night, status } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO rooms (room_number, room_type, price_per_night, status) VALUES (?, ?, ?, ?)',
            [room_number, room_type, price_per_night, status || 'Available']
        );
        res.status(201).json({ id: result.insertId, message: 'Room created successfully' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Room number already exists' });
        }
        res.status(500).json({ error: err.message });
    }
});

// Search API
router.get('/search', async (req, res) => {
    const { q } = req.query;
    if (!q) return res.json([]);

    try {
        const [rows] = await db.query(
            `SELECT id, full_name, email FROM guests 
             WHERE full_name LIKE ? OR email LIKE ? LIMIT 5`,
            [`%${q}%`, `%${q}%`]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Search failed' });
    }
});

// Get all services
router.get('/services', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM services');
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Add service to booking
router.post('/booking-services', async (req, res) => {
    const { booking_id, service_id, quantity } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO booking_services (booking_id, service_id, quantity) VALUES (?, ?, ?)',
            [booking_id, service_id, quantity]
        );
        res.status(201).json({ id: result.insertId, message: 'Service added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Add new staff
router.post('/staff', async (req, res) => {
    const { name, role, email, phone, salary, shift, status } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO staff (name, role, email, phone, salary, shift, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [name, role, email, phone, salary, shift, status || 'Active']
        );
        res.status(201).json({ id: result.insertId, message: 'Staff member added' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'Email already exists' });
        }
        res.status(500).json({ error: err.message });
    }
});

// Delete staff
router.delete('/staff/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM staff WHERE id = ?', [req.params.id]);
        res.json({ message: 'Staff member removed' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
