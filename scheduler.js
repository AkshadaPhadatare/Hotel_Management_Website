
const cron = require('node-cron');
const { backupDatabase } = require('./backup_db');

function initScheduler() {
    console.log('⏳ Backup Scheduler Initialized: Running daily at midnight.');

    // Schedule task to run every day at midnight (00:00)
    cron.schedule('0 0 * * *', async () => {
        console.log('⏰ trigger: Daily Backup Starting...');
        await backupDatabase();
    });
}

module.exports = initScheduler;
