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

    const { topicTitle, topicDescription, videoIdea } = await req.json();

    // Read DNA.json file
    const dnaPath = path.join(process.cwd(), 'DNA.json');
    const dnaContent = fs.readFileSync(dnaPath, 'utf8');
    const dnaData = JSON.parse(dnaContent);

    // Create prompt based on input type
    let contentBrief = '';
    if (topicTitle) {
      contentBrief = `Topic: ${topicTitle}\nDescription: ${topicDescription || 'Generate based on topic'}`;
    } else if (videoIdea) {
      contentBrief = `Creator's Idea: ${videoIdea}`;
    } else {
      contentBrief = 'Generate a trending video script based on the creator DNA';
    }

    // Create comprehensive prompt for Gemini
    const prompt = `You are an expert YouTube script writer. Create a detailed, engaging video script based on the creator's DNA profile and the given content brief.

Creator DNA Profile:
${JSON.stringify(dnaData, null, 2)}

Content Brief:
${contentBrief}

CRITICAL INSTRUCTIONS:
1. Study the creator's voice, tone, catchphrases, and linguistic style from the DNA
2. Use their exact dialogue patterns, energy level, and pacing
3. Incorporate their signature catchphrases and keywords naturally
4. Match their content formulas (Roast/Challenge/Prank algorithms)
5. Include family dynamics or character interactions if relevant
6. Write in their language style (Hinglish for this creator)
7. Add visual cues and editing notes based on their style

Generate a complete video script in the following JSON format:
{
  "title": "Engaging video title in creator's style",
  "hook": "Opening hook (first 15 seconds that grabs attention)",
  "duration": "Estimated duration (e.g., 12-15 minutes)",
  "tone": "Overall tone (e.g., Sarcastic, High Energy, Wholesome)",
  "targetAudience": "Target demographic",
  "sections": [
    {
      "title": "Section name (e.g., Intro, Challenge Setup, The Roast, Climax, Outro)",
      "timestamp": "Approximate timing (e.g., 0:00-2:00)",
      "content": "Full dialogue and action description. Write EXACTLY how the creator would speak, including their catchphrases, tone, and energy. Be very detailed.",
      "notes": "Director's notes: camera angles, editing effects, music cues, visual elements (memes, zooms, effects)"
    }
  ],
  "callToAction": "Ending call to action (like/subscribe request in creator's style)"
}

STYLE REQUIREMENTS:
- Use the creator's exact speaking style and catchphrases
- Include natural Hindi-English code-switching
- Add sudden volume changes and emphasis where the creator would shout
- Include fourth-wall breaks and direct audience address
- Add timing for comedic pauses and reactions
- Suggest specific meme references or visual effects from their style guide
- Write minimum 5 detailed sections for a complete video
- Each section should be 2-3 minutes worth of content

Make it authentic, engaging, and true to the creator's unique voice!`;

    const scriptSchema = {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        hook: { type: "STRING" },
        duration: { type: "STRING" },
        tone: { type: "STRING" },
        targetAudience: { type: "STRING" },
        sections: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              title: { type: "STRING" },
              timestamp: { type: "STRING" },
              content: { type: "STRING" },
              notes: { type: "STRING" }
            },
            required: ["title", "timestamp", "content"]
          }
        },
        callToAction: { type: "STRING" }
      },
      required: ["title", "hook", "duration", "tone", "targetAudience", "sections", "callToAction"]
    };

    // Add retry logic for API quota issues
    let attempts = 0;
    const maxAttempts = 2;
    let response;
    
    console.log('Generating script with Gemini...');
    
    while (attempts < maxAttempts) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-2.5-pro',
          config: {
            responseMimeType: "application/json",
            responseSchema: scriptSchema,
            temperature: 0.8, // Higher temperature for more creative scripts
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
      
      let scriptData;
      try {
        // Parse the JSON response
        scriptData = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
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
          scriptData = JSON.parse(cleanedJson);
          console.log('Successfully parsed cleaned JSON');
        } catch (secondParseError) {
          throw new Error(`Failed to parse Gemini response as JSON: ${parseError.message}`);
        }
      }

      return Response.json({
        success: true,
        script: scriptData
      });
    } else {
      throw new Error("Gemini returned an empty response.");
    }

  } catch (error) {
    console.error('Error generating script:', error);

    if (error.message && error.message.includes('404') && error.message.includes('models/')) {
      return Response.json({
        error: 'AI Model Error',
        details: 'The specified Gemini model version was not found. Try updating the model string.',
        rawError: error.message
      }, { status: 500 });
    }

    return Response.json({
      error: 'Failed to generate script',
      details: error.message
    }, { status: 500 });
  }
}
