const { promisePool: db } = require('./config/db');

async function checkData() {
    try {
        console.log('Checking Rooms...');
        const [rooms] = await db.query('SELECT * FROM rooms');
        console.log(`Found ${rooms.length} rooms.`);
        rooms.forEach(r => console.log(`- Room ${r.room_number}: ${r.status}`));

        console.log('\nChecking Bookings...');
        const [bookings] = await db.query('SELECT * FROM bookings');
        console.log(`Found ${bookings.length} bookings.`);
        bookings.forEach(b => console.log(`- Booking #${b.id}: Room ${b.room_id}, Status ${b.status}, Out: ${b.check_out_date}`));

        console.log('\nChecking Join...');
        const [occupied] = await db.query(`
            SELECT r.room_number, r.status as room_status, b.status as booking_status, b.check_out_date 
            FROM rooms r
            JOIN bookings b ON r.id = b.room_id
            WHERE r.status = 'Occupied' 
            AND b.status IN ('Confirmed', 'CheckedIn')
            AND b.check_out_date >= CURRENT_DATE
        `);
        console.log(`Query found ${occupied.length} occupied rooms with valid future bookings.`);
        occupied.forEach(o => console.log(`- Room ${o.room_number}: Release ${o.check_out_date}`));

    } catch (err) {
        console.error('Error:', err);
    }
    process.exit();
}

checkData();
