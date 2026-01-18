
const { promisePool } = require('./config/db');

async function checkServiceImages() {
    try {
        const [rows] = await promisePool.query('SELECT id, service_name, image_url FROM services');
        console.table(rows);
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
}

checkServiceImages();
