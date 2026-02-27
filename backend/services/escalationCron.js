const cron = require('node-cron');
const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3000/api';

// Run escalation check every hour
const startEscalationCron = () => {
  // Run every hour at minute 0
  cron.schedule('0 * * * *', async () => {
    try {
      console.log('🔍 Running escalation check...');
      const response = await axios.post(`${API_URL}/grievances/check-escalations`);
      console.log(`✅ Escalation check complete: ${response.data.message}`);
    } catch (error) {
      console.error('❌ Error in escalation cron job:', error.message);
    }
  });

  console.log('⏰ Escalation cron job started (runs every hour)');
};

module.exports = { startEscalationCron };
