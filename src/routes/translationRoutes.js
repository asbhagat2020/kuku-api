// routes/translationRoutes.js
const express = require('express');
const router = express.Router();
const { 
  translateText, 
  getSupportedLanguages, 
  detectLanguage 
} = require('../controllers/translationController');

// POST /api/translate - Translate text
router.post('/translate', translateText);

// GET /api/translate/languages - Get supported languages
router.get('/translate/languages', getSupportedLanguages);

// POST /api/translate/detect - Detect language
router.post('/translate/detect', detectLanguage);

module.exports = router;