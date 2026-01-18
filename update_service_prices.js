const { promisePool: db } = require('./config/db');

async function updatePremiumServices() {
    try {
        console.log('Current Services:');
        const [rows] = await db.query('SELECT * FROM services');
        console.log(rows);

        // Update Spa and maybe others
        console.log('Updating Premium Services...');
        await db.query('UPDATE services SET price = 6000 WHERE service_name = "Spa"');
        await db.query('UPDATE services SET price = 6500 WHERE service_name = "Airport Pickup"'); // Assuming this is premium enough

        console.log('✅ Updated Spa to 6000 and Airport Pickup to 6500.');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

updatePremiumServices();
