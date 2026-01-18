const mysql = require('mysql2/promise');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
    console.log('--- Starting Database Setup ---');

    // 1. Connection configuration (connecting to MySQL server first)
    const dbConfig = {
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || ''
    };

    let connection;

    try {
        console.log(`Connecting to MySQL at ${dbConfig.host}...`);
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ Connected to MySQL server.');

        // 2. Create the Database
        const dbName = process.env.DB_NAME || 'hotel_db';
        console.log(`Creating database "${dbName}" if it doesn't exist...`);
        await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName}`);
        await connection.query(`USE ${dbName}`);
        console.log(`✅ Database "${dbName}" is ready.`);

        // 3. Read and execute schema.sql
        console.log('Reading schema.sql...');
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');

        // Split by semicolon and filter empty lines
        const queries = schemaSql
            .split(';')
            .map(q => q.trim())
            .filter(q => q.length > 0);

        console.log(`Executing ${queries.length} SQL commands...`);
        for (let query of queries) {
            try {
                // Skip the "CREATE DATABASE" and "USE" lines if they are in the schema 
                // because we already handled them above
                if (query.toUpperCase().startsWith('CREATE DATABASE') || query.toUpperCase().startsWith('USE')) {
                    continue;
                }
                await connection.query(query);
            } catch (err) {
                // If it's just a "Table already exists" error, we can ignore it
                if (!err.message.includes('already exists')) {
                    console.warn(`⚠️ Warning on query: ${query.substring(0, 50)}...`);
                    console.warn(`   Message: ${err.message}`);
                }
            }
        }

        console.log('\n--- Success! ---');
        console.log('The database "hotel_db" has been created and tables have been set up.');
        console.log('You can now use the Guest Portal and Admin Dashboard.');

    } catch (error) {
        console.error('\n--- Setup Failed ---');
        if (error.code === 'ECONNREFUSED') {
            console.error('❌ Could not connect to MySQL.');
            console.error('👉 IMPORTANT: Please make sure XAMPP (or MySQL) is RUNNING before running this script.');
        } else {
            console.error('❌ Error details:', error.message);
        }
    } finally {
        if (connection) await connection.end();
        process.exit();
    }
}

setupDatabase();
