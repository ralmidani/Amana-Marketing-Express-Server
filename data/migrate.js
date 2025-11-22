const fs = require('fs');
const { Pool } = require('pg');

// Configure your PostgreSQL connection
const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'amana_marketing',
    password: 'postgres',
    port: 5432,
});

const migrate = async () => {
    const client = await pool.connect();
    try {
        console.log('Reading data from marketing-data.json...');
        const marketingData = JSON.parse(fs.readFileSync('/Users/ragheed/Code/Amana-Marketing-Express-Server/data/marketing-data.json', 'utf-8'));

        await client.query('BEGIN');

        // company_info
        const companyInfo = marketingData.company_info;
        await client.query(
            `INSERT INTO company_info (name, founded, headquarters, industry, description)
             VALUES ($1, $2, $3, $4, $5)`,
            [companyInfo.name, companyInfo.founded, companyInfo.headquarters, companyInfo.industry, companyInfo.description]
        );
        console.log('Migrated company_info.');

        // marketing_stats
        const stats = marketingData.marketing_stats;
        await client.query(
            `INSERT INTO marketing_stats (total_campaigns, active_campaigns, total_spend, total_revenue, total_conversions, average_roas, top_performing_medium, top_performing_region, total_impressions, total_clicks, average_ctr, average_conversion_rate)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
            [stats.total_campaigns, stats.active_campaigns, stats.total_spend, stats.total_revenue, stats.total_conversions, stats.average_roas, stats.top_performing_medium, stats.top_performing_region, stats.total_impressions, stats.total_clicks, stats.average_ctr, stats.average_conversion_rate]
        );
        console.log('Migrated marketing_stats.');

        // market_insights
        const insights = marketingData.market_insights;
        await client.query(
            `INSERT INTO market_insights (last_updated, peak_performance_day, peak_performance_time, top_converting_product, fastest_growing_region)
             VALUES ($1, $2, $3, $4, $5)`,
            [insights.last_updated, insights.peak_performance_day, insights.peak_performance_time, insights.top_converting_product, insights.fastest_growing_region]
        );
        console.log('Migrated market_insights.');

        // campaigns and related tables
        for (const campaign of marketingData.campaigns) {
            await client.query(
                `INSERT INTO campaigns (id, name, status, objective, medium, format, product_category, budget, spend, budget_utilization, impressions, clicks, conversions, revenue, average_order_value, ctr, conversion_rate, cpc, cpa, roas, start_date, end_date, created_date, last_updated, target_age_groups, target_genders, primary_device, targeting_regions, targeting_interests, targeting_behaviors, targeting_custom_audiences)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31)`,
                [
                    campaign.id, campaign.name, campaign.status, campaign.objective, campaign.medium, campaign.format, campaign.product_category, campaign.budget, campaign.spend, campaign.budget_utilization, campaign.impressions, campaign.clicks, campaign.conversions, campaign.revenue, campaign.average_order_value, campaign.ctr, campaign.conversion_rate, campaign.cpc, campaign.cpa, campaign.roas,
                    campaign.timeline.start_date, campaign.timeline.end_date, campaign.timeline.created_date, campaign.timeline.last_updated,
                    campaign.target_demographics.age_groups, campaign.target_demographics.genders, campaign.target_demographics.primary_device,
                    campaign.targeting.regions, campaign.targeting.interests, campaign.targeting.behaviors, campaign.targeting.custom_audiences
                ]
            );

            for (const demo of campaign.demographic_breakdown || []) {
                await client.query(
                    `INSERT INTO demographic_breakdown (campaign_id, age_group, gender, percentage_of_audience, impressions, clicks, conversions, ctr, conversion_rate)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                    [campaign.id, demo.age_group, demo.gender, demo.percentage_of_audience, demo.performance.impressions, demo.performance.clicks, demo.performance.conversions, demo.performance.ctr, demo.performance.conversion_rate]
                );
            }

            for (const device of campaign.device_performance || []) {
                await client.query(
                    `INSERT INTO device_performance (campaign_id, device, impressions, clicks, conversions, spend, revenue, ctr, conversion_rate, percentage_of_traffic)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
                    [campaign.id, device.device, device.impressions, device.clicks, device.conversions, device.spend, device.revenue, device.ctr, device.conversion_rate, device.percentage_of_traffic]
                );
            }

            for (const week of campaign.weekly_performance || []) {
                await client.query(
                    `INSERT INTO weekly_performance (campaign_id, week_start, week_end, impressions, clicks, conversions, spend, revenue)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
                    [campaign.id, week.week_start, week.week_end, week.impressions, week.clicks, week.conversions, week.spend, week.revenue]
                );
            }

            for (const region of campaign.regional_performance || []) {
                await client.query(
                    `INSERT INTO regional_performance (campaign_id, region, country, impressions, clicks, conversions, spend, revenue, ctr, conversion_rate, cpc, cpa, roas)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
                    [campaign.id, region.region, region.country, region.impressions, region.clicks, region.conversions, region.spend, region.revenue, region.ctr, region.conversion_rate, region.cpc, region.cpa, region.roas]
                );
            }

            for (const creative of campaign.creatives || []) {
                await client.query(
                    `INSERT INTO creatives (id, campaign_id, name, format, url, performance_score, is_primary, impressions, clicks, ctr, a_b_test_variant)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
                    [creative.id, campaign.id, creative.name, creative.format, creative.url, creative.performance_score, creative.is_primary, creative.impressions, creative.clicks, creative.ctr, creative.a_b_test_variant]
                );
            }
            console.log(`Migrated campaign ${campaign.id}: ${campaign.name}`);
        }

        await client.query('COMMIT');
        console.log('Data migration completed successfully!');
    } catch (e) {
        await client.query('ROLLBACK');
        console.error('Error during migration:', e);
    } finally {
        client.release();
        await pool.end();
    }
};

migrate();
