const { promisePool: db } = require('./config/db');

async function debugOccupancy() {
    try {
        console.log('--- Debugging Occupied Rooms ---');

        // 1. Get all occupied rooms
        const [occupiedRooms] = await db.query("SELECT * FROM rooms WHERE status = 'Occupied'");
        console.log(`Found ${occupiedRooms.length} Occupied rooms.`);

        for (const room of occupiedRooms) {
            console.log(`\nRoom ${room.room_number} (ID: ${room.id}) is Occupied.`);

            // 2. Find any active-ish booking for this room
            const [bookings] = await db.query(`
                SELECT id, status, check_in_date, check_out_date 
                FROM bookings 
                WHERE room_id = ? 
                ORDER BY check_out_date DESC
            `, [room.id]);

            if (bookings.length === 0) {
                console.log('  ->  NO BOOKINGS found for this room!');
            } else {
                bookings.forEach(b => {
                    console.log(`  -> Booking ${b.id}: Status='${b.status}', Out='${b.check_out_date}'`);
                });
            }
        }

    } catch (err) {
        console.error('Error:', err);
    }
    process.exit();
}

debugOccupancy();
