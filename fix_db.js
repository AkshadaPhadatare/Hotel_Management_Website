const { promisePool: db } = require('./config/db');

async function fixRooms() {
    try {
        console.log('Fixing Phantom Occupied Rooms...');

        // Find rooms that are 'Occupied' but have NO 'CheckedIn' or 'Confirmed' bookings
        // (Simplification: If they have NO bookings at all, definitely fix them)

        // 1. Get all occupied rooms
        const [occupiedRooms] = await db.query("SELECT id, room_number FROM rooms WHERE status = 'Occupied'");

        for (const room of occupiedRooms) {
            // Check for active bookings
            const [bookings] = await db.query(`
                SELECT id FROM bookings 
                WHERE room_id = ? 
                AND status IN ('Confirmed', 'CheckedIn')
            `, [room.id]);

            if (bookings.length === 0) {
                console.log(`Fixing Room ${room.room_number}: Setting to Available (Was Occupied but no active bookings)`);
                await db.query("UPDATE rooms SET status = 'Available' WHERE id = ?", [room.id]);
            }
        }

        console.log('Done.');

    } catch (err) {
        console.error('Error:', err);
    }
    process.exit();
}

fixRooms();
