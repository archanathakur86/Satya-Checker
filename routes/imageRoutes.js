const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { checkImage } = require('../controllers/imageController');

router.post('/', protect, checkImage);

module.exports = router;
