const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/login', authController.login);
router.post('/signup', authController.signup);
router.post('/check-email', authController.checkEmail);
router.post('/forgot-password', authController.forgotPassword);

module.exports = router;
