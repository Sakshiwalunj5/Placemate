const QUESTION_TEMPLATES = require('../config/aiFallbackQuestions');

const generateSuggestions = async (req, res) => {
  try {
    const { company, role, difficulty } = req.body || {};

    const targetCompany = company && company.trim() !== '' ? company.trim() : 'General Tech';
    const targetRole = role && role.trim() !== '' ? role.trim() : 'Software Engineer';
    const targetDiff = difficulty && difficulty !== 'All' ? difficulty : 'Medium';

    // Use live Gemini API when key is configured, otherwise fall back to rule-based bank
    if (process.env.GEMINI_API_KEY) {
      try {
        const geminiQuestions = await callGeminiAPI(targetCompany, targetRole, targetDiff);
        if (geminiQuestions && geminiQuestions.length > 0) {
          return res.status(200).json({
            success: true,
            source: 'gemini-live',
            company: targetCompany,
            role: targetRole,
            count: geminiQuestions.length,
            questions: geminiQuestions,
          });
        }
      } catch (geminiError) {
        console.warn('Gemini fallback used:', geminiError.message);
      }
    }

    const questions = buildFallbackQuestions(targetCompany, targetRole, targetDiff);

    return res.status(200).json({
      success: true,
      source: 'placemate-ai-engine',
      company: targetCompany,
      role: targetRole,
      count: questions.length,
      questions,
    });
  } catch (error) {
    console.error('AI Suggestion Error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Server error generating interview question suggestions.',
    });
  }
};

async function callGeminiAPI(company, role, difficulty) {
  const apiKey = process.env.GEMINI_API_KEY;
  const modelsToTry = ['gemini-flash-lite-latest', 'gemini-3.8-flash'];

  const prompt = `You are a senior technical interviewer at ${company}.
Generate exactly 10 high-frequency, realistic interview questions for a candidate applying for the role of "${role}" with difficulty level "${difficulty}".
Output strictly a valid JSON array of 10 objects, with no markdown code fences or conversational text.
Each object must have these exact keys:
- "title": (string, concise problem title)
- "company": "${company}"
- "role": "${role}"
- "difficulty": ("Easy", "Medium", or "Hard")
- "topic": (string, primary data structure, algorithm or domain concept)
- "description": (string, 2-3 sentence problem statement or question breakdown)
- "keyFocus": (string, 1 sentence on the critical concept or optimal approach)`;

  let data = null;
  let lastError = null;

  for (const model of modelsToTry) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 4096,
            responseMimeType: 'application/json',
          },
        }),
      });

      if (!response.ok) {
        lastError = new Error(`Gemini HTTP error ${response.status} on ${model}`);
        continue;
      }

      data = await response.json();
      break;
    } catch (err) {
      lastError = err;
    }
  }

  if (!data) {
    throw lastError || new Error('All Gemini models failed.');
  }

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleanedText = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleanedText);

  if (!Array.isArray(parsed) || parsed.length === 0) return null;

  return parsed.map((q, idx) => ({
    id: `ai-${Date.now()}-${idx + 1}`,
    title: q.title || `Interview Question #${idx + 1}`,
    company,
    role,
    difficulty: q.difficulty || difficulty || 'Medium',
    topic: q.topic || 'Data Structures & Algorithms',
    description: q.description || '',
    keyFocus: q.keyFocus || 'Optimal time and space complexity.',
    disclaimer: 'Suggested by AI · Not confirmed real interview question',
  }));
}

function buildFallbackQuestions(company, role, difficulty) {
  const companyLower = company.toLowerCase();
  const roleLower = role.toLowerCase();

  const serviceCompanies = ['tcs', 'infosys', 'accenture', 'wipro', 'cognizant', 'capgemini', 'hcl', 'tech mahindra'];
  const isServiceCompany = serviceCompanies.some((c) => companyLower.includes(c));
  const isFrontend = roleLower.includes('front') || roleLower.includes('ui') || roleLower.includes('react') || roleLower.includes('web');

  let pool = QUESTION_TEMPLATES.product;
  if (isFrontend) {
    pool = QUESTION_TEMPLATES.frontend;
  } else if (isServiceCompany) {
    pool = QUESTION_TEMPLATES.service;
  }

  return pool.slice(0, 10).map((template, idx) => ({
    id: `ai-${Date.now()}-${idx + 1}`,
    title: template.title,
    company,
    role,
    difficulty: difficulty !== 'All' ? difficulty : template.difficulty,
    topic: template.topic,
    description: template.description,
    keyFocus: template.keyFocus,
    disclaimer: 'Suggested by AI · Not confirmed real interview question',
  }));
}

module.exports = { generateSuggestions };
