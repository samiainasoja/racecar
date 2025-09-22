#!/usr/bin/env node

// Load sample data for testing purposes
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data.json');
const SAMPLE_FILE = path.join(__dirname, 'sample-data.json');

console.log('🏁 Loading sample data for Beachside Racetrack...');

try {
  // Check if sample data exists
  if (!fs.existsSync(SAMPLE_FILE)) {
    console.error('❌ Sample data file not found: sample-data.json');
    process.exit(1);
  }

  // Read sample data
  const sampleData = JSON.parse(fs.readFileSync(SAMPLE_FILE, 'utf8'));
  
  // Write to data.json
  fs.writeFileSync(DATA_FILE, JSON.stringify(sampleData, null, 2));
  
  console.log('✅ Sample data loaded successfully!');
  console.log('');
  console.log('📋 Loaded data includes:');
  console.log(`   - ${sampleData.sessions.length} race sessions`);
  sampleData.sessions.forEach((session, index) => {
    console.log(`   - Session ${index + 1}: ${session.drivers.length} drivers`);
    session.drivers.forEach(driver => {
      console.log(`     • ${driver.name} - Car #${driver.carNumber}`);
    });
  });
  console.log('');
  console.log('🚀 You can now start the server with: npm run dev');
  console.log('   The sample sessions will be available for testing!');
  
} catch (error) {
  console.error('❌ Error loading sample data:', error.message);
  process.exit(1);
}
