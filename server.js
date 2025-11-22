const express = require('express')
const fs = require('fs')
const path = require('path')
const { Pool } = require('pg')
const { simpleDecrypt } = require('./auth/decrypt.js')

const app = express()
const port = 3001

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'amana_marketing',
    password: 'postgres',
    port: 5432,
});

/**
 * A wrapper for pool.query that logs the query and its execution time.
 * @param {string} text - The SQL query text.
 * @param {Array} [params] - The parameters for the query.
 * @returns {Promise<QueryResult>} A promise that resolves with the query result.
 */
async function query(text, params) {
  const start = Date.now();
  console.log('[DB] Executing query:', { text, params: params || [] });
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('[DB] Query executed successfully:', { query: text, duration_ms: duration, rowCount: res.rowCount });
    return res;
  } catch (error) {
    console.error('[DB] Error executing query:', { text, error: error.message });
    throw error;
  }
}





// ============================================================


// Request Logger
const requestLogger = require('./logging/logger.js')

// Use imported Morgan request logger
app.use(requestLogger)

// Middleware for parsing JSON and URL-encoded data
app.use(express.json())
app.use(express.urlencoded({ extended: true }))


// ============================================================




// Example: GET http://localhost:3000/
app.get('/', (req, res) => {
  res.send('Hello World!')
})




// ============================================================




// DATA ACCESS BASIC
// ------------------------------------------------------------
// Get the Full Data File
// Example: GET http://localhost:3001/full-data
app.get('/full-data', async (req, res) => {
  try {
    // Fetch static data
    const companyInfoPromise = query('SELECT * FROM company_info LIMIT 1');
    const marketingStatsPromise = query('SELECT * FROM marketing_stats LIMIT 1');
    const marketInsightsPromise = query('SELECT * FROM market_insights LIMIT 1');

    // Fetch campaigns and their related data
    const campaignsPromise = query('SELECT * FROM campaigns ORDER BY id');
    const demographicBreakdownPromise = query('SELECT * FROM demographic_breakdown');
    const devicePerformancePromise = query('SELECT * FROM device_performance');
    const weeklyPerformancePromise = query('SELECT * FROM weekly_performance');
    const regionalPerformancePromise = query('SELECT * FROM regional_performance');
    const creativesPromise = query('SELECT * FROM creatives');

    const [
        companyInfoRes,
        marketingStatsRes,
        marketInsightsRes,
        campaignsRes,
        demographicBreakdownRes,
        devicePerformanceRes,
        weeklyPerformanceRes,
        regionalPerformanceRes,
        creativesRes
    ] = await Promise.all([
        companyInfoPromise, marketingStatsPromise, marketInsightsPromise,
        campaignsPromise, demographicBreakdownPromise, devicePerformancePromise,
        weeklyPerformancePromise, regionalPerformancePromise, creativesPromise
    ]);

    // Structure the data similarly to the original JSON
    const campaigns = campaignsRes.rows.map(campaign => {
        return {
            ...campaign,
            // Nest related data back into the campaign object
            demographic_breakdown: demographicBreakdownRes.rows.filter(d => d.campaign_id === campaign.id),
            device_performance: devicePerformanceRes.rows.filter(d => d.campaign_id === campaign.id),
            weekly_performance: weeklyPerformanceRes.rows.filter(w => w.campaign_id === campaign.id),
            regional_performance: regionalPerformanceRes.rows.filter(r => r.campaign_id === campaign.id),
            creatives: creativesRes.rows.filter(c => c.campaign_id === campaign.id),
        };
    });

    const responseData = {
        message: "Amana Marketing campaign data retrieved successfully",
        company_info: companyInfoRes.rows[0],
        marketing_stats: marketingStatsRes.rows[0],
        campaigns: campaigns,
        market_insights: marketInsightsRes.rows[0],
        // Filters can be hardcoded or fetched from another table if needed
        filters: JSON.parse(fs.readFileSync(__dirname + '/data/marketing-data.json', 'utf8')).filters
    };

    res.json(responseData);

  } catch (error) {
      console.error('Error fetching marketing data:', error);
      res.status(500).json({ message: 'Failed to retrieve marketing data' });
  }
})

// Get campaign data filtered by ID
// Example: GET http://localhost:3001/campaign-data?campaignId=2
app.get('/campaign-data', async (req, res) => {
  const { campaignId } = req.query
  
  if (!campaignId) {
    return res.status(400).json({
      error: "Missing campaign ID",
      message: "campaignId query parameter is required"
    })
  }

  // Convert campaignId to number since IDs in JSON are numeric
  const numericCampaignId = parseInt(campaignId, 10)
  
  if (isNaN(numericCampaignId)) {
    return res.status(400).json({
      error: "Invalid campaign ID",
      message: "campaignId must be a valid number"
    })
  }

  const campaignResult = await query('SELECT * FROM campaigns WHERE id = $1', [numericCampaignId]);
  const campaign = campaignResult.rows[0];

  // const campaign = data.campaigns.find(c => c.id === numericCampaignId)
  
  if (!campaign) {
    return res.status(404).json({
      error: "Campaign not found",
      message: "No campaign found with the provided ID"
    })
  }
  
  res.json(campaign)
})

app.get('/campaigns/:id/weekly-clicks', async (req, res) => {
    // Log the request using the repo's logger
    // logRequest(req);
    
    // 1. Get the campaign ID from the URL parameters
    // We use parseInt to make sure it's a number for comparison
    const campaignId = parseInt(req.params.id, 10);
    
    const weeklyClicksResult = await query(
      'SELECT week_start, week_end, clicks FROM weekly_performance WHERE campaign_id = $1 ORDER BY week_start',
      [campaignId]
    );

    // 3. Handle cases where the campaign isn't found or has no weekly data
    if (weeklyClicksResult.rows.length === 0) {
        return res.status(404).json({ error: 'Campaign not found' });
    }

    // 4. Extract (map) just the data you requested
    // This creates a new, clean array with only the fields we want.
    const weeklyClicks = weeklyClicksResult.rows.map(week => {
        return {
            ...week
        };
    });

    // 5. Send the extracted data as a JSON response
    res.json(weeklyClicksResult.rows);
});

// Get campaigns filtered by region
// Example: GET http://localhost:3001/region-data?region=Dubai
app.get('/region-data', async (req, res) => {
  const { region } = req.query
  
  if (!region) {
    return res.status(400).json({
      error: "Missing region",
      message: "region query parameter is required"
    })
  }

  const sqlQuery = `
    SELECT c.id AS campaign_id, c.name, rp.*
    FROM regional_performance rp
    JOIN campaigns c ON rp.campaign_id = c.id
    WHERE rp.region = $1
  `;

  const regionalDataResult = await query(sqlQuery, [region]);
  const regionalData = regionalDataResult.rows;
  
  if (regionalData.length === 0) {
    return res.status(404).json({
      error: "No campaigns found",
      message: `No campaigns found for region: ${region}`
    })
  }
  
  res.json(regionalData)
})

// Get creative performance data by creative IDs
// Example: POST http://localhost:3001/creative-data
// Body: { "creativeIds": [101, 102, 201] }
app.post('/creative-data', async (req, res) => {
  const { creativeIds } = req.body
  
  if (!creativeIds || !Array.isArray(creativeIds)) {
    return res.status(400).json({
      error: "Missing or invalid creative IDs",
      message: "creativeIds must be provided as an array in the request body",
      example: { "creativeIds": [101, 102, 201] }
    })
  }

  if (creativeIds.length === 0) {
    return res.status(400).json({
      error: "Empty creative IDs array",
      message: "Please provide at least one creative ID"
    })
  }

  // Convert all creative IDs to numbers
  const numericCreativeIds = creativeIds.map(id => {
    const numericId = parseInt(id, 10)
    if (isNaN(numericId)) {
      return null
    }
    return numericId
  }).filter(id => id !== null)

  if (numericCreativeIds.length === 0) {
    return res.status(400).json({
      error: "Invalid creative IDs",
      message: "All creative IDs must be valid numbers"
    })
  }

  const sqlQuery = `
    SELECT c.id AS campaign_id, c.name as campaign_name, c.status as campaign_status, c.medium as campaign_medium, cr.*
    FROM creatives cr
    JOIN campaigns c ON cr.campaign_id = c.id
    WHERE cr.id = ANY($1::int[])
  `;

  const creativesResult = await query(sqlQuery, [numericCreativeIds]);
  const creativePerformanceData = creativesResult.rows;

  
  if (creativePerformanceData.length === 0) {
    return res.status(404).json({
      error: "No creatives found",
      message: `No creatives found for the provided IDs: ${creativeIds.join(', ')}`
    })
  }
  
  res.json({
    message: "Creative performance data retrieved successfully",
    requested_ids: creativeIds,
    found_creatives: creativePerformanceData.length,
    data: creativePerformanceData
  })
})





// ============================================================






// Protected route using non-encrypted credentials
// Example: GET http://localhost:3001/simple-protected-data?username=ahmed_hassan&password=ahmedadmin123
app.get('/simple-protected-data', async (req, res) => {
  try {
    // Extract query parameters
    const { username, password } = req.query

    // Check if credentials are provided
    if (!username || !password) {
      return res.status(400).json({
        error: "Missing credentials",
        message: "Username and password query parameters are required",
        example: "/simple-protected-data?username=ahmed_hassan&password=ahmedadmin123"
      })
    }

    // Load non-encrypted users data
    const usersPath = path.join(__dirname, 'data', 'users.json')
    const usersData = JSON.parse(fs.readFileSync(usersPath, 'utf8'))
    
    // Find user by username
    const user = usersData.users.find(u => u.username === username)
    
    if (!user) {
      return res.status(404).json({
        error: "User not found",
        message: "User not found"
      })
    }

    // Direct password comparison (no decryption needed)
    if (user.password !== password) {
      return res.status(401).json({
        error: "Invalid credentials",
        message: "User not found"
      })
    }

    // Check user role and respond accordingly
    if (user.role === 'admin') {
      // Admin users get access to the marketing data
      const marketingData = await (await fetch('http://localhost:3001/full-data')).json();
      
      res.json({
        message: "Access granted - Admin user authenticated",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        },
        data: marketingData
      })
    } else if (user.role === 'user') {
      // Regular users get rejection message
      res.status(403).json({
        error: "Access denied",
        message: "User must be an admin to access this data.",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      })
    } else {
      // Any other role (shouldn't happen with current data)
      res.status(403).json({
        error: "Access denied",
        message: "User not found"
      })
    }

  } catch (error) {
    console.error('Error in simple-protected-data route:', error)
    res.status(500).json({
      error: "Internal server error",
      message: "An error occurred while processing your request"
    })
  }
})

// DATA ACCESS VIA USER CREDENTIALS
// ------------------------------------------------------------
// Protected route that requires encrypted credentials
//
// TEST CASES:
// 1. Admin Access (Success):
//    GET /protected-data?username=ahmed_hassan&password=hotlkhktpu123
//    Expected: 200 OK with full marketing data
//
// 2. Regular User (Blocked):
//    GET /protected-data?username=omar_mahmoud&password=vthy789whzz
//    Expected: 403 Forbidden with "They must be an admin" message
//
// 3. Invalid User (Not Found):
//    GET /protected-data?username=invalid_user&password=wrongpass123
//    Expected: 404 Not Found with "User not found" message
//
app.get('/encrypted-protected-data', async (req, res) => {
  try {
    // Extract query parameters
    const { username, password } = req.query

    // Check if credentials are provided
    if (!username || !password) {
      return res.status(400).json({
        error: "Missing credentials",
        message: "Username and password query parameters are required",
        example: "/protected-data?username=ahmed_hassan&password=hotlkhktpu123"
      })
    }

    // Load encrypted users data
    const encryptedUsersPath = path.join(__dirname, 'data', 'encrypted-users.json')
    const encryptedUsersData = JSON.parse(fs.readFileSync(encryptedUsersPath, 'utf8'))
    
    // Find user by username
    const user = encryptedUsersData.users.find(u => u.username === username)
    
    if (!user) {
      return res.status(404).json({
        error: "User not found",
        message: "User not found"
      })
    }

    // Decrypt the stored password and compare with provided password
    const decryptedStoredPassword = simpleDecrypt(user.password)
    const decryptedProvidedPassword = simpleDecrypt(password)

    if (decryptedStoredPassword !== decryptedProvidedPassword) {
      return res.status(401).json({
        error: "Invalid credentials",
        message: "User not found"
      })
    }

    // Check user role and respond accordingly
    if (user.role === 'admin') {
      // Admin users get access to the marketing data
      const marketingData = await (await fetch('http://localhost:3001/full-data')).json();
      
      res.json({
        message: "Access granted - Admin user authenticated",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        },
        data: marketingData
      })
    } else if (user.role === 'user') {
      // Regular users get rejection message
      res.status(403).json({
        error: "Access denied",
        message: "User must be an admin to access this data.",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      })
    } else {
      // Any other role (shouldn't happen with current data)
      res.status(403).json({
        error: "Access denied",
        message: "User not found"
      })
    }

  } catch (error) {
    console.error('Error in protected-data route:', error)
    res.status(500).json({
      error: "Internal server error",
      message: "An error occurred while processing your request"
    })
  }
})





// ============================================================






app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
