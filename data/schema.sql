-- This script defines the schema for the Amana Marketing database.
--
-- To use this file:
-- 1. Make sure your PostgreSQL server is running.
-- 2. Create the database (if it doesn't exist) using:
--    CREATE DATABASE amana_marketing;
-- 3. Connect to your database:
--    \c amana_marketing
-- 4. Run this script to create the tables:
--    \i /path/to/this/file/data/schema.sql


-- Table for company_info
CREATE TABLE company_info (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    founded INT,
    headquarters VARCHAR(255),
    industry VARCHAR(255),
    description TEXT
);

-- Table for marketing_stats
CREATE TABLE marketing_stats (
    id SERIAL PRIMARY KEY,
    total_campaigns INT,
    active_campaigns INT,
    total_spend NUMERIC(12, 2),
    total_revenue NUMERIC(12, 2),
    total_conversions INT,
    average_roas NUMERIC(5, 2),
    top_performing_medium VARCHAR(255),
    top_performing_region VARCHAR(255),
    total_impressions BIGINT,
    total_clicks INT,
    average_ctr NUMERIC(5, 2),
    average_conversion_rate NUMERIC(5, 2)
);

-- Table for market_insights
CREATE TABLE market_insights (
    id SERIAL PRIMARY KEY,
    last_updated TIMESTAMPTZ,
    peak_performance_day VARCHAR(50),
    peak_performance_time VARCHAR(50),
    top_converting_product VARCHAR(255),
    fastest_growing_region VARCHAR(255)
);

-- Main campaigns table
CREATE TABLE campaigns (
    id INT PRIMARY KEY,
    name VARCHAR(255),
    status VARCHAR(50),
    objective VARCHAR(100),
    medium VARCHAR(100),
    format VARCHAR(100),
    product_category VARCHAR(255),
    budget NUMERIC(12, 2),
    spend NUMERIC(12, 2),
    budget_utilization NUMERIC(5, 2),
    impressions INT,
    clicks INT,
    conversions INT,
    revenue NUMERIC(12, 2),
    average_order_value NUMERIC(10, 2),
    ctr NUMERIC(5, 2),
    conversion_rate NUMERIC(5, 2),
    cpc NUMERIC(5, 2),
    cpa NUMERIC(10, 2),
    roas NUMERIC(10, 2),
    start_date DATE,
    end_date DATE,
    created_date DATE,
    last_updated DATE,
    target_age_groups TEXT[],
    target_genders TEXT[],
    primary_device VARCHAR(50),
    targeting_regions TEXT[],
    targeting_interests TEXT[],
    targeting_behaviors TEXT[],
    targeting_custom_audiences TEXT[]
);

-- Table for demographic_breakdown
CREATE TABLE demographic_breakdown (
    id SERIAL PRIMARY KEY,
    campaign_id INT REFERENCES campaigns(id) ON DELETE CASCADE,
    age_group VARCHAR(50),
    gender VARCHAR(50),
    percentage_of_audience INT,
    impressions INT,
    clicks INT,
    conversions INT,
    ctr NUMERIC(5, 2),
    conversion_rate NUMERIC(5, 2)
);

-- Table for device_performance
CREATE TABLE device_performance (
    id SERIAL PRIMARY KEY,
    campaign_id INT REFERENCES campaigns(id) ON DELETE CASCADE,
    device VARCHAR(50),
    impressions INT,
    clicks INT,
    conversions INT,
    spend NUMERIC(12, 2),
    revenue NUMERIC(12, 2),
    ctr NUMERIC(5, 2),
    conversion_rate NUMERIC(5, 2),
    percentage_of_traffic INT
);

-- Table for weekly_performance
CREATE TABLE weekly_performance (
    id SERIAL PRIMARY KEY,
    campaign_id INT REFERENCES campaigns(id) ON DELETE CASCADE,
    week_start DATE,
    week_end DATE,
    impressions INT,
    clicks INT,
    conversions INT,
    spend NUMERIC(12, 2),
    revenue NUMERIC(12, 2)
);

-- Table for regional_performance
CREATE TABLE regional_performance (
    id SERIAL PRIMARY KEY,
    campaign_id INT REFERENCES campaigns(id) ON DELETE CASCADE,
    region VARCHAR(255),
    country VARCHAR(255),
    impressions INT,
    clicks INT,
    conversions INT,
    spend NUMERIC(12, 2),
    revenue NUMERIC(12, 2),
    ctr NUMERIC(5, 2),
    conversion_rate NUMERIC(5, 2),
    cpc NUMERIC(5, 2),
    cpa NUMERIC(10, 2),
    roas NUMERIC(10, 2)
);

-- Table for creatives
CREATE TABLE creatives (
    id INT PRIMARY KEY,
    campaign_id INT REFERENCES campaigns(id) ON DELETE CASCADE,
    name VARCHAR(255),
    format VARCHAR(100),
    url VARCHAR(255),
    performance_score NUMERIC(3, 1),
    is_primary BOOLEAN,
    impressions INT,
    clicks INT,
    ctr NUMERIC(5, 2),
    a_b_test_variant VARCHAR(10)
);