
const fs = require('fs');
const path = require('path');
const { promisePool } = require('./config/db');

async function backupDatabase() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupDir = path.join(__dirname, 'backups');
    const backupFile = path.join(backupDir, `backup-${timestamp}.json`);

    try {
        console.log('Starting automated database backup...');

        // Ensure backup directory exists
        if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir);
        }

        // Get all tables
        const [tables] = await promisePool.query('SHOW TABLES');
        const backupData = {};

        for (const row of tables) {
            const tableName = Object.values(row)[0];
            const [rows] = await promisePool.query(`SELECT * FROM ${tableName}`);
            backupData[tableName] = rows;
        }

        // Write to file
        fs.writeFileSync(backupFile, JSON.stringify(backupData, null, 2));
        console.log(`✅ Backup successful! Saved to: ${backupFile}`);

        // Also save a latest copy
        fs.writeFileSync(path.join(backupDir, 'latest-backup.json'), JSON.stringify(backupData, null, 2));

        return true;
    } catch (error) {
        console.error('❌ Backup failed:', error);
        return false;
    }
}

// execute if run directly
if (require.main === module) {
    backupDatabase().then(() => process.exit(0));
}

module.exports = { backupDatabase };
