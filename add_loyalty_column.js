const { promisePool: db } = require('./config/db');

async function addLoyaltyColumn() {
    try {
        console.log('Checking for loyalty_points column...');

        // Check if column exists
        const [columns] = await db.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = 'hotel_db' 
            AND TABLE_NAME = 'guests' 
            AND COLUMN_NAME = 'loyalty_points'
        `);

        if (columns.length === 0) {
            console.log('Adding loyalty_points column to guests table...');
            await db.query('ALTER TABLE guests ADD COLUMN loyalty_points INT DEFAULT 0');
            console.log('✅ Column loyalty_points added successfully.');
        } else {
            console.log('ℹ️ loyalty_points column already exists.');
        }

        // Optional: Update some existing users with points for testing
        await db.query('UPDATE guests SET loyalty_points = 120 WHERE loyalty_points = 0 LIMIT 1');
        console.log('Updated sample guest with loyalty points.');

        process.exit(0);
    } catch (err) {
        console.error('Error adding column:', err);
        process.exit(1);
    }
}

addLoyaltyColumn();
