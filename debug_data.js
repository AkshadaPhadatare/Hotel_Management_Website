
const { promisePool } = require('./config/db');

async function debugBookings() {
    try {
        console.log('--- Guests ---');
        const [guests] = await promisePool.query('SELECT id, full_name, email FROM guests');
        console.table(guests);

        console.log('\n--- Bookings ---');
        const [bookings] = await promisePool.query('SELECT id, guest_id, room_id, status FROM bookings');
        console.table(bookings);

        process.exit();
    } catch (error) {
        console.error('Error debugging data:', error);
        process.exit(1);
    }
}

debugBookings();
