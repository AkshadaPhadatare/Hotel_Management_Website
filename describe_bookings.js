
const { promisePool } = require('./config/db');

async function describeBookings() {
    try {
        const [rows] = await promisePool.query('DESCRIBE bookings');
        console.log('Bookings Table Schema:', rows);
        process.exit();
    } catch (error) {
        console.error('Error describing bookings:', error);
        process.exit(1);
    }
}

describeBookings();
