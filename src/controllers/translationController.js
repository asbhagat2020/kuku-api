



const translateText = async (req, res) => {
  const { text, targetLanguage, sourceLanguage = 'en' } = req.body;
  console.log(`[Backend] Translating "${text}" to ${targetLanguage}, sourceLanguage="${sourceLanguage}"`);

  // Skip translation if text is already in Arabic and target is Arabic
  const isArabic = /[\u0600-\u06FF]/.test(text);
  if (targetLanguage === 'ar' && isArabic) {
    console.log(`[Backend] Skipping translation for "${text}" (already Arabic)`);
    return res.status(200).json({
      data: {
        translations: [{ translatedText: text, detectedSourceLanguage: 'ar' }],
      },
    });
  }

  try {
    const response = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: text,
          target: targetLanguage,
          source: sourceLanguage,
          format: 'text',
        }),
      }
    );
    const data = await response.json();
    // console.log(`[Backend] Google Translate API response:`, JSON.stringify(data, null, 2));
    if (!response.ok) {
      console.error(`[Backend] API error: ${data.error?.message || 'Translation failed'}`);
      return res.status(response.status).json({
        error: data.error?.message || 'Translation failed',
      });
    }
    if (!data?.data?.translations?.[0]?.translatedText) {
      console.error('[Backend] Invalid translation response structure:', data);
      return res.status(500).json({ error: 'Invalid translation response structure' });
    }
    res.status(200).json({
      data: {
        translations: [{
          translatedText: data.data.translations[0].translatedText,
          detectedSourceLanguage: data.data.translations[0].detectedSourceLanguage || sourceLanguage,
        }],
      },
    });
  } catch (error) {
    console.error('[Backend] Translation error:', error.message);
    console.error('[Backend] Full error:', error);
    res.status(500).json({ error: `Error translating text: ${error.message}` });
  }
};


const getSupportedLanguages = async (req, res) => {
  const { target = 'en' } = req.query;

  try {
    const response = await fetch(
      `https://translation.googleapis.com/language/translate/v2/languages?key=${process.env.GOOGLE_TRANSLATE_API_KEY}&target=${target}`
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Google Translate API error:', data);
      return res.status(response.status).json({
        error: data.error?.message || 'Failed to get supported languages'
      });
    }

    res.status(200).json(data);
  } catch (error) {
    console.error('Get languages error:', error);
    res.status(500).json({ error: 'Error fetching supported languages' });
  }
};

// Detect language
const detectLanguage = async (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ error: 'Text is required for language detection' });
  }

  try {
    const response = await fetch(
      `https://translation.googleapis.com/language/translate/v2/detect?key=${process.env.GOOGLE_TRANSLATE_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: text
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('Google Translate API error:', data);
      return res.status(response.status).json({
        error: data.error?.message || 'Language detection failed'
      });
    }

    res.status(200).json(data);
  } catch (error) {
    console.error('Language detection error:', error);
    res.status(500).json({ error: 'Error detecting language' });
  }
};

module.exports = { 
  translateText, 
  getSupportedLanguages, 
  detectLanguage 
};