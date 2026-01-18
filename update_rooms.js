const { promisePool } = require('./config/db');

async function updateRooms() {
    let connection;
    try {
        connection = await promisePool.getConnection();

        console.log('Cleaning up existing rooms...');
        // Disable foreign key checks to allow deletion even if referenced (for dev/reset purposes)
        await connection.query('SET FOREIGN_KEY_CHECKS = 0');
        await connection.query('TRUNCATE TABLE rooms');
        await connection.query('SET FOREIGN_KEY_CHECKS = 1');
        console.log('Existing rooms removed.');

        const rooms = [
            // Single Rooms - Economy & Standard
            ['101', 'Single', 120.00, 'Available'],
            ['102', 'Single', 120.00, 'Occupied'],
            ['103', 'Single', 120.00, 'Available'],
            ['104', 'Single', 135.00, 'Available'], // Premium view
            ['105', 'Single', 135.00, 'Maintenance'],

            // Double Rooms - Standard & Deluxe
            ['201', 'Double', 180.00, 'Available'],
            ['202', 'Double', 180.00, 'Available'],
            ['203', 'Double', 195.00, 'Occupied'],
            ['204', 'Double', 195.00, 'Available'],
            ['205', 'Double', 180.00, 'Available'],

            // Deluxe Rooms - High End
            ['301', 'Deluxe', 350.00, 'Available'],
            ['302', 'Deluxe', 350.00, 'Occupied'],
            ['303', 'Deluxe', 380.00, 'Available'],
            ['304', 'Deluxe', 400.00, 'Available'],

            // Suites - Luxury
            ['401', 'Suite', 750.00, 'Available'],
            ['402', 'Suite', 850.00, 'Available'], // Presidential
            ['403', 'Suite', 750.00, 'Occupied']
        ];

        console.log('Seeding new premium rooms...');
        const query = 'INSERT INTO rooms (room_number, room_type, price_per_night, status) VALUES ?';
        await connection.query(query, [rooms]);

        console.log(`Successfully added ${rooms.length} new rooms.`);

    } catch (err) {
        console.error('Error updating rooms:', err);
    } finally {
        if (connection) connection.release();
        process.exit();
    }
}

updateRooms();
