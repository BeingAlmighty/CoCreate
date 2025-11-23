import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req) {
  try {
    // Check API key
    if (!process.env.GEMINI_API_KEY) {
      return Response.json(
        { error: 'Gemini API key not configured' },
        { status: 500 }
      );
    }

    const { script } = await req.json();

    if (!script) {
      return Response.json({ error: "Script is required" }, { status: 400 });
    }

    // Read DNA.json file
    const dnaPath = path.join(process.cwd(), 'DNA.json');
    const dnaContent = fs.readFileSync(dnaPath, 'utf8');
    const dnaData = JSON.parse(dnaContent);

    const prompt = `You are an expert content analyst specializing in YouTube creator optimization. Analyze how well this script matches the creator's DNA profile.

Creator DNA Profile:
${JSON.stringify(dnaData, null, 2)}

Script to Analyze:
${JSON.stringify(script, null, 2)}

Perform a comprehensive analysis evaluating:
1. Voice & Tone Match: Does it use the creator's energy level, emotional range, and speaking style?
2. Linguistic DNA: Are catchphrases, keywords, and dialogue style authentic?
3. Content Formula: Does it follow their proven content structures?
4. Character Dynamics: Are family/character interactions true to their dynamics?
5. Audience Appeal: Will this resonate with their target demographic?

Return analysis in the following JSON format:
{
  "overallScore": 8.5,
  "overallSummary": "Brief summary of overall DNA match",
  "scores": [
    {
      "category": "Voice & Tone",
      "score": 9.0,
      "feedback": "Detailed feedback on this aspect",
      "examples": ["Example 1 from script", "Example 2 from script"]
    }
  ],
  "strengths": [
    "Specific strength 1",
    "Specific strength 2"
  ],
  "improvements": [
    "Specific actionable improvement 1",
    "Specific actionable improvement 2"
  ],
  "missingElements": [
    "Missing catchphrase or element",
    "Missing character dynamic"
  ]
}

Be specific, cite examples from the script, and provide actionable feedback. Scores should be decimal numbers out of 10.`;

    const analysisSchema = {
      type: "OBJECT",
      properties: {
        overallScore: { type: "NUMBER" },
        overallSummary: { type: "STRING" },
        scores: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              category: { type: "STRING" },
              score: { type: "NUMBER" },
              feedback: { type: "STRING" },
              examples: {
                type: "ARRAY",
                items: { type: "STRING" }
              }
            },
            required: ["category", "score", "feedback"]
          }
        },
        strengths: {
          type: "ARRAY",
          items: { type: "STRING" }
        },
        improvements: {
          type: "ARRAY",
          items: { type: "STRING" }
        },
        missingElements: {
          type: "ARRAY",
          items: { type: "STRING" }
        }
      },
      required: ["overallScore", "overallSummary", "scores", "strengths", "improvements", "missingElements"]
    };

    // Add retry logic for API quota issues
    let attempts = 0;
    const maxAttempts = 2;
    let response;
    
    console.log('Analyzing script with Gemini...');
    
    while (attempts < maxAttempts) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-2.5-pro',
          config: {
            responseMimeType: "application/json",
            responseSchema: analysisSchema,
            temperature: 0.3, // Lower temperature for more consistent analysis
          },
          contents: [
            {
              role: "user",
              parts: [
                { 
                  text: prompt
                }
              ]
            }
          ]
        });
        break; // Success, exit retry loop
        
      } catch (apiError) {
        attempts++;
        console.error(`Gemini API attempt ${attempts}/${maxAttempts} failed:`, {
          message: apiError.message,
          status: apiError.status,
          stack: apiError.stack
        });
        
        // If it's a quota error and we have attempts left, wait and retry
        if (apiError.status === 429 && attempts < maxAttempts) {
          console.log(`Quota exceeded, waiting 35 seconds before retry...`);
          await new Promise(resolve => setTimeout(resolve, 35000));
          continue;
        }
        
        // If max attempts reached or different error, throw
        throw apiError;
      }
    }

    if (response && response.text) {
      const jsonText = response.text;
      console.log('Raw Gemini response length:', jsonText.length);
      
      let analysisData;
      try {
        // Parse the JSON response
        analysisData = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
      } catch (parseError) {
        console.error('JSON Parse Error:', parseError);
        console.log('Failed JSON text preview:', jsonText.substring(0, 500) + '...');
        
        // Try to clean up the JSON string
        let cleanedJson = jsonText;
        
        // Remove any trailing incomplete parts after the last complete brace
        const lastBraceIndex = cleanedJson.lastIndexOf('}');
        if (lastBraceIndex > -1) {
          cleanedJson = cleanedJson.substring(0, lastBraceIndex + 1);
        }
        
        try {
          analysisData = JSON.parse(cleanedJson);
          console.log('Successfully parsed cleaned JSON');
        } catch (secondParseError) {
          throw new Error(`Failed to parse Gemini response as JSON: ${parseError.message}`);
        }
      }

      return Response.json({
        success: true,
        analysis: analysisData
      });
    } else {
      throw new Error("Gemini returned an empty response.");
    }

  } catch (error) {
    console.error('Error analyzing script:', error);

    if (error.message && error.message.includes('404') && error.message.includes('models/')) {
      return Response.json({
        error: 'AI Model Error',
        details: 'The specified Gemini model version was not found. Try updating the model string.',
        rawError: error.message
      }, { status: 500 });
    }

    return Response.json({
      error: 'Failed to analyze script',
      details: error.message
    }, { status: 500 });
  }
}