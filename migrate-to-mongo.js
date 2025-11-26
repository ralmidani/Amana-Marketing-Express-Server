const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

// --- Configuration ---
const mongoUrl = 'mongodb://localhost:27017';
const dbName = 'amana_marketing';
const marketingDataPath = path.join(__dirname, 'data', 'marketing-data.json');

async function migrate() {
    const client = new MongoClient(mongoUrl);

    try {
        // --- Connect to MongoDB ---
        await client.connect();
        const db = client.db(dbName);
        console.log(`Successfully connected to MongoDB database: ${dbName}`);

        // --- Clear existing collections to prevent duplicates ---
        await db.collection('company_info').deleteMany({});
        await db.collection('marketing_stats').deleteMany({});
        await db.collection('market_insights').deleteMany({});
        await db.collection('campaigns').deleteMany({});
        console.log('Cleared existing marketing data collections.');

        // --- Migrate Marketing Data ---
        console.log(`Reading marketing data from ${marketingDataPath}...`);
        const marketingData = JSON.parse(fs.readFileSync(marketingDataPath, 'utf-8'));

        // Insert single-document collections
        await db.collection('company_info').insertOne(marketingData.company_info);
        console.log('Migrated company_info.');

        await db.collection('marketing_stats').insertOne(marketingData.marketing_stats);
        console.log('Migrated marketing_stats.');

        await db.collection('market_insights').insertOne(marketingData.market_insights);
        console.log('Migrated market_insights.');

        // Insert campaigns collection
        if (marketingData.campaigns && marketingData.campaigns.length > 0) {
            await db.collection('campaigns').insertMany(marketingData.campaigns);
            console.log(`Migrated ${marketingData.campaigns.length} campaigns.`);
        }

        console.log('\nMarketing data migration completed successfully!');

    } catch (error) {
        console.error('An error occurred during migration:', error);
    } finally {
        // --- Close the connection ---
        await client.close();
        console.log('MongoDB connection closed.');
    }
}

// Run the migration
migrate();
