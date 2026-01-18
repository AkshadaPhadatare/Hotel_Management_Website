const { promisePool: db } = require('./config/db');

async function updateSchema() {
    try {
        const query = `
            CREATE TABLE IF NOT EXISTS staff (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                role ENUM('Manager', 'Receptionist', 'Housekeeping', 'Chef', 'Security', 'Other') NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                phone VARCHAR(20) NOT NULL,
                salary DECIMAL(10, 2) NOT NULL,
                shift ENUM('Morning', 'Evening', 'Night') NOT NULL,
                status ENUM('Active', 'On Leave', 'Resigned') DEFAULT 'Active',
                joined_at DATE DEFAULT (CURRENT_DATE),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `;
        await db.query(query);
        console.log('Staff table created successfully');

        // Seed initial staff
        const seedQuery = `
            INSERT INTO staff (name, role, email, phone, salary, shift, status) VALUES 
            ('John Manager', 'Manager', 'john@hotel.com', '1234567890', 50000, 'Morning', 'Active'),
            ('Alice Frontdesk', 'Receptionist', 'alice@hotel.com', '0987654321', 30000, 'Evening', 'Active')
            ON DUPLICATE KEY UPDATE name=name;
        `;
        await db.query(seedQuery);
        console.log('Staff table seeded');

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

updateSchema();
