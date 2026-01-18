const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { promisePool: db } = require('../config/db');

// Register Page
router.get('/register', (req, res) => {
    res.render('register');
});

// Register Logic
router.post('/register', async (req, res) => {
    const { full_name, email, password, phone, id_proof } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query(
            'INSERT INTO guests (full_name, email, password, phone, id_proof) VALUES (?, ?, ?, ?, ?)',
            [full_name, email, hashedPassword, phone, id_proof]
        );
        res.redirect('/auth/login');
    } catch (err) {
        console.error(err);
        res.status(500).send('Registration failed. Email might already be in use.');
    }
});

// Login Page
router.get('/login', (req, res) => {
    res.render('login');
});

// Login Logic
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [rows] = await db.query('SELECT * FROM guests WHERE email = ?', [email]);
        if (rows.length === 0) {
            return res.status(401).send('Invalid email or password');
        }

        const guest = rows[0];
        const isMatch = await bcrypt.compare(password, guest.password);
        if (!isMatch) {
            return res.status(401).send('Invalid email or password');
        }

        req.session.user = {
            id: guest.id,
            full_name: guest.full_name,
            email: guest.email
        };
        res.redirect('/guest/profile');
    } catch (err) {
        console.error(err);
        res.status(500).send('Login failed');
    }
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/auth/login');
});

module.exports = router;
