'use strict';

// Vercel serverless entry point for Nicola's Seasoned Firewood.
// Imports the Express app and exports it as a serverless function handler.

const app = require('../server/index.js');

module.exports = app;
