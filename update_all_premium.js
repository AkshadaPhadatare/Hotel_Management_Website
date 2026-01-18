const { promisePool: db } = require('./config/db');

async function updateAllPremium() {
    try {
        console.log('updating prices...');

        // Spa is definitely premium
        await db.query('UPDATE services SET price = 6000 WHERE service_name LIKE "%Spa%"');

        // Airport Pickup
        await db.query('UPDATE services SET price = 6500 WHERE service_name LIKE "%Airport%"');

        // Tours usually premium
        await db.query('UPDATE services SET price = 8500 WHERE service_name LIKE "%Tour%"');

        // Yoga / Wellness
        await db.query('UPDATE services SET price = 6000 WHERE service_name LIKE "%Yoga%"');

        // Dining experiences
        await db.query('UPDATE services SET price = 7500 WHERE service_name LIKE "%Dinner%"');

        console.log('✅ Premium services updated to realistic luxury prices (INR).');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

updateAllPremium();
