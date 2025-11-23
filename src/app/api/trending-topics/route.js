import { GoogleGenAI } from "@google/genai";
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

    // Read DNA.json file
    const dnaPath = path.join(process.cwd(), 'DNA.json');
    const dnaContent = fs.readFileSync(dnaPath, 'utf8');
    const dnaData = JSON.parse(dnaContent);

    // Create prompt for Gemini
    const prompt = `You are an AI content strategist analyzing a YouTube creator's profile. Based on the creator DNA provided, generate 6-8 trending topic ideas that would resonate with their audience and align with their content style.

Creator DNA:
${JSON.stringify(dnaData, null, 2)}

Please analyze:
1. The creator's content verticals and primary archetype
2. Their voice, tone, and linguistic patterns
3. Their content formulas and what works for them
4. Their target audience demographics

Generate 6-8 trending topic ideas in JSON format with the following structure:
{
  "trends": [
    {
      "title": "Topic Title",
      "description": "Brief description of the topic (2-3 sentences)",
      "engagementScore": 8.5,
      "keywords": ["keyword1", "keyword2", "keyword3"],
      "reason": "Why this topic aligns with the creator's DNA and would engage their audience"
    }
  ]
}

IMPORTANT: engagementScore must be a decimal number between 0 and 10 (e.g., 7.5, 8.2, 9.1)

Focus on:
- Current trends in Indian social media and YouTube
- Topics that match the creator's energy level and style
- Ideas that incorporate their catchphrases and dialogue style
- Concepts that can leverage their family dynamics or challenge formats
- Trends that appeal to Gen-Z and Millennials in India

Return ONLY the JSON object, no additional text.`;

    const trendsSchema = {
      type: "OBJECT",
      properties: {
        trends: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              description: { type: "STRING" },
              engagementScore: { type: "NUMBER" },
              keywords: {
                type: "ARRAY",
                items: { type: "STRING" }
              },
              reason: { type: "STRING" }
            },
            required: ["title", "description", "engagementScore", "keywords", "reason"]
          }
        }
      },
      required: ["trends"]
    };

    // Add retry logic for API quota issues
    let attempts = 0;
    const maxAttempts = 2;
    let response;
    
    while (attempts < maxAttempts) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-2.5-pro',
          config: {
            responseMimeType: "application/json",
            responseSchema: trendsSchema,
            temperature: 0.7,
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
        console.log(`Gemini API attempt ${attempts}/${maxAttempts} failed:`, apiError.message);
        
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
      
      let trendsData;
      try {
        // Parse the JSON response
        trendsData = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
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
          trendsData = JSON.parse(cleanedJson);
          console.log('Successfully parsed cleaned JSON');
        } catch (secondParseError) {
          throw new Error(`Failed to parse Gemini response as JSON: ${parseError.message}`);
        }
      }

      return Response.json(trendsData);
    } else {
      throw new Error("Gemini returned an empty response.");
    }

  } catch (error) {
    console.error('Error generating trending topics:', error);

    if (error.message && error.message.includes('404') && error.message.includes('models/')) {
      return Response.json({
        error: 'AI Model Error',
        details: 'The specified Gemini model version was not found. Try updating the model string.',
        rawError: error.message
      }, { status: 500 });
    }

    return Response.json({
      error: 'Failed to generate trending topics',
      details: error.message
    }, { status: 500 });
  }
}
