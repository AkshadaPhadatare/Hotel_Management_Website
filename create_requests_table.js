const { promisePool: db } = require('./config/db');

async function createRequestsTable() {
    try {
        console.log('Creating guest_requests table...');

        await db.query(`
            CREATE TABLE IF NOT EXISTS guest_requests (
                id INT AUTO_INCREMENT PRIMARY KEY,
                guest_id INT NOT NULL,
                request_type ENUM('Housekeeping', 'Toiletries', 'Maintenance', 'Room Service', 'Other') NOT NULL,
                details TEXT,
                status ENUM('Pending', 'In Progress', 'Completed', 'Cancelled') DEFAULT 'Pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (guest_id) REFERENCES guests (id)
            )
        `);

        console.log('✅ Table guest_requests created successfully.');
        process.exit(0);
    } catch (err) {
        console.error('Error creating table:', err);
        process.exit(1);
    }
}

createRequestsTable();
