const express = require('express');
const router = express.Router();
const { checkClaim } = require('../controllers/checkController');
const { protect } = require('../middleware/auth');

// Protected route for core fact-checking
router.post('/', protect, checkClaim);

module.exports = router;
