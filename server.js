const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);


const { pool, promisePool: db } = require('./config/db');
const initScheduler = require('./scheduler');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Start Scheduler
initScheduler();


// Middleware
app.use(helmet({
    contentSecurityPolicy: false, // Disabled for simplicity with inline scripts/CDNs in this demo
}));

// Rate Limiter for Auth Routes
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many login attempts, please try again later.'
});
app.use('/auth', authLimiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');

const sessionStore = new MySQLStore({}, pool);

app.use(session({
    key: 'hotel_session',
    secret: process.env.SESSION_SECRET || 'hotel_secret_key',
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24, // 1 day
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production' // Set to true only in production
    }
}));

// Global user session middleware
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});

// Routes
app.use('/api', require('./routes/api'));
app.use('/auth', require('./routes/auth'));
app.use('/guest', require('./routes/guest'));

app.get('/', async (req, res) => {
    try {
        // Parallel fetching for performance
        const [roomStats] = await db.query(`
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) as available,
                SUM(CASE WHEN status = 'Occupied' THEN 1 ELSE 0 END) as occupied,
                SUM(CASE WHEN status = 'Maintenance' THEN 1 ELSE 0 END) as maintenance
            FROM rooms
        `);

        // Calculate Revenue (sum of all completed payments)
        const [revenueRow] = await db.query('SELECT SUM(amount) as total FROM payments WHERE payment_status = "Completed"');
        const revenue = revenueRow[0].total || 0;

        // Recent Bookings
        const [recentBookings] = await db.query(`
            SELECT b.*, g.full_name, r.room_number 
            FROM bookings b 
            JOIN guests g ON b.guest_id = g.id 
            JOIN rooms r ON b.room_id = r.id 
            ORDER BY b.created_at DESC 
            LIMIT 5
        `);

        res.render('index', {
            stats: roomStats[0],
            revenue,
            recentBookings
        });
    } catch (err) {
        console.error('Dashboard Error:', err);
        res.render('index', {
            stats: { available: 0, occupied: 0, maintenance: 0, total: 0 },
            revenue: 0,
            recentBookings: []
        });
    }
});

app.get('/welcome', (req, res) => {
    res.render('landing');
});

app.get('/rooms', (req, res) => {
    res.render('rooms');
});

app.get('/staff', async (req, res) => {
    try {
        const [staff] = await db.query('SELECT * FROM staff ORDER BY role, name');
        res.render('staff', { staff });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching staff');
    }
});

app.get('/reviews', async (req, res) => {
    try {
        const [reviews] = await db.query(`
            SELECT f.*, g.full_name, g.email 
            FROM feedback f 
            JOIN guests g ON f.guest_id = g.id 
            ORDER BY f.created_at DESC
        `);
        res.render('reviews', { reviews });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching reviews');
    }
});

app.get('/bookings', async (req, res) => {
    try {
        const [bookings] = await db.query(`
            SELECT b.*, r.room_number, g.full_name as guest_name 
            FROM bookings b
            JOIN rooms r ON b.room_id = r.id
            JOIN guests g ON b.guest_id = g.id
            ORDER BY b.created_at DESC
        `);
        res.render('bookings', { bookings });
    } catch (err) {
        console.error('Bookings Error:', err);
        res.render('bookings', { bookings: [] });
    }
});

app.get('/guests', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM guests ORDER BY created_at DESC');
        res.render('guests', { guests: rows });
    } catch (err) {
        console.error('Database Error:', err);
        res.status(500).send(`Error fetching guests: ${err.message}`);
    }
});

app.get('/guests/:id', async (req, res) => {
    try {
        const guestId = req.params.id;

        // Fetch Guest Info
        const [guestRows] = await db.query('SELECT * FROM guests WHERE id = ?', [guestId]);
        if (guestRows.length === 0) return res.status(404).send('Guest not found');
        const guest = guestRows[0];

        // Fetch Guest Bookings with room details
        const [bookings] = await db.query(
            `SELECT b.*, r.room_number, r.room_type, r.price_per_night 
             FROM bookings b 
             JOIN rooms r ON b.room_id = r.id 
             WHERE b.guest_id = ? 
             ORDER BY b.created_at DESC`,
            [guestId]
        );

        // Fetch all services used by this guest across all bookings
        const [services] = await db.query(
            `SELECT s.service_name, s.price, bs.quantity, bs.booking_date, bs.booking_id
             FROM booking_services bs 
             JOIN services s ON bs.service_id = s.id 
             JOIN bookings b ON bs.booking_id = b.id
             WHERE b.guest_id = ? 
             ORDER BY bs.booking_date DESC`,
            [guestId]
        );

        res.render('guest-details', { guest, bookings, services });
    } catch (err) {
        console.error('Database Error:', err);
        res.status(500).send('Error fetching guest details');
    }
});

app.get('/services', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM services');
        res.render('services', { services: rows });
    } catch (err) {
        res.status(500).send('Error fetching services');
    }
});

app.get('/invoices', async (req, res) => {
    // If an ID is provided, show the specific invoice (Billing Page)
    if (req.query.id) {
        try {
            const bookingId = req.query.id;

            // Get booking details
            const [bookings] = await db.query(
                `SELECT b.*, r.room_number, r.room_type, r.price_per_night, g.full_name, g.email, g.phone 
                 FROM bookings b 
                 JOIN rooms r ON b.room_id = r.id 
                 JOIN guests g ON b.guest_id = g.id
                 WHERE b.id = ?`,
                [bookingId]
            );

            if (bookings.length === 0) {
                return res.status(404).send('Booking not found');
            }

            const booking = bookings[0];

            // Get services for this booking
            const [services] = await db.query(
                `SELECT s.service_name, s.price, bs.quantity, bs.booking_date 
                 FROM booking_services bs 
                 JOIN services s ON bs.service_id = s.id 
                 WHERE bs.booking_id = ?`,
                [bookingId]
            );

            // Calculate totals
            const roomTotal = booking.price_per_night * ((new Date(booking.check_out_date) - new Date(booking.check_in_date)) / (1000 * 60 * 60 * 24));
            const servicesTotal = services.reduce((acc, curr) => acc + (curr.price * curr.quantity), 0);
            const grandTotal = roomTotal + servicesTotal;

            // Render the specific invoice view (using the same invoices.ejs template)
            return res.render('invoices', { booking, services, roomTotal, servicesTotal, grandTotal });

        } catch (err) {
            console.error(err);
            return res.status(500).send('Error generating invoice');
        }
    }

    // Default: Show list of checked-in guests
    try {
        const [activeBookings] = await db.query(`
            SELECT b.id as booking_id, b.check_in_date, b.check_out_date, 
                   g.full_name, g.email, 
                   r.room_number, r.room_type
            FROM bookings b 
            JOIN guests g ON b.guest_id = g.id
            JOIN rooms r ON b.room_id = r.id
            WHERE b.status = 'CheckedIn'
            ORDER BY b.check_in_date DESC
        `);

        res.render('invoices', { guests: activeBookings });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error fetching active guests');
    }
});

// Socket.io connection
io.on('connection', (socket) => {
    console.log('A user connected');

    socket.on('disconnect', () => {
        console.log('User disconnected');
    });

    // Real-time notification broadcast example
    socket.on('new_booking', (data) => {
        io.emit('notification', { message: `New booking for Room ${data.roomNumber}` });
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
