'use strict';

require('dotenv').config();

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 3000,
  dbPath: process.env.DB_PATH || './data/terra_insights.db',
};

module.exports = config;
