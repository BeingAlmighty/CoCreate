import { ApifyClient } from 'apify-client';
import { GoogleGenAI } from "@google/genai";

// Initialize Clients
const apifyClient = new ApifyClient({
    token: process.env.APIFY_API_TOKEN,
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request) {
    try {
        const { videoUrl } = await request.json();

        if (!videoUrl || !videoUrl.startsWith('http')) {
            return Response.json({ error: 'Valid Video URL is required' }, { status: 400 });
        }

        console.log(`Processing: ${videoUrl}`);

        // --- Step 1: Fetch Metadata & Official Subtitles via Apify ---
        const apifyInput = {
            "startUrls": [{ "url": videoUrl }], 
            "maxResults": 1,
            "subtitlesLanguage": "en",
            "subtitlesFormat": "srt",
            "downloadSubtitles": true
        };

        // Streamers YouTube Scraper
        const run = await apifyClient.actor("h7sDV53CddomktSi5").call(apifyInput);
        const { items } = await apifyClient.dataset(run.defaultDatasetId).listItems();

        if (!items || items.length === 0) {
            return Response.json({ error: 'No video data found by Apify' }, { status: 404 });
        }

        const videoData = items[0];
        let transcriptText = "";
        let source = "AI_GENERATED";

        // --- Step 2: Check for Official Captions ---
        if (videoData.subtitles && videoData.subtitles.length > 0) {
            const engSub = videoData.subtitles.find(s => s.language === 'en' || s.languageCode === 'en');
            
            if (engSub && engSub.url) {
                console.log("Found official subtitles, fetching...");
                try {
                    const srtResponse = await fetch(engSub.url);
                    if (srtResponse.ok) {
                        transcriptText = await srtResponse.text();
                        source = "OFFICIAL_CAPTIONS";
                    }
                } catch (err) {
                    console.warn("Failed to fetch subtitle URL, falling back to AI.");
                }
            }
        }

        // --- Step 3: Fallback - Generate Transcript with Gemini ---
        if (!transcriptText || source === "AI_GENERATED") {
            console.log("Generating transcript with Gemini...");

            const detailedPrompt = `Transcribe this YouTube video word-for-word. Return exactly what is spoken in the video as JSON.

{
  "title": "video title",
  "duration": "MM:SS", 
  "summary": "brief summary",
  "segments": [
    {
      "start": "MM:SS",
      "end": "MM:SS", 
      "text": "exact words spoken by the person",
      "speaker": "Creator"
    }
  ]
}

Video URL: ${videoUrl}

IMPORTANT: 
- Transcribe the ACTUAL WORDS spoken, not descriptions of what happens
- If Hindi/other language, keep original language but translate to English in parentheses if needed
- Break into natural speaking segments (10-30 seconds each)
- Maximum 20 segments to keep response size manageable
- Return only valid JSON`;

            const transcriptSchema = {
                type: "OBJECT",
                properties: {
                    title: { type: "STRING" },
                    duration: { type: "STRING" },
                    summary: { type: "STRING" },
                    segments: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                start: { type: "STRING" },
                                end: { type: "STRING" },
                                text: { type: "STRING" },
                                speaker: { type: "STRING" }
                            },
                            required: ["start", "end", "text", "speaker"]
                        }
                    }
                },
                required: ["title", "duration", "summary", "segments"]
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
                            responseSchema: transcriptSchema,
                            temperature: 0.2, 
                        },
                        contents: [
                            {
                                role: "user",
                                parts: [
                                    { 
                                        fileData: { 
                                            mimeType: "video/mp4", 
                                            fileUri: videoUrl 
                                        } 
                                    },
                                    { 
                                        text: detailedPrompt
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
                        await new Promise(resolve => setTimeout(resolve, 35000)); // Wait 35 seconds
                        continue;
                    }
                    
                    // If max attempts reached or different error, throw
                    throw apiError;
                }
            }

            if (response && response.text) {
                const jsonText = response.text;
                console.log('Raw Gemini response length:', jsonText.length);
                
                try {
                    // Parse it just to be safe before sending back
                    transcriptText = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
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
                        transcriptText = JSON.parse(cleanedJson);
                        console.log('Successfully parsed cleaned JSON');
                    } catch (secondParseError) {
                        throw new Error(`Failed to parse Gemini response as JSON: ${parseError.message}`);
                    }
                }
            } else {
                throw new Error("Gemini returned an empty response.");
            }
        }

        // --- Step 4: Finalize Response ---
        let finalOutput;
        if (source === "OFFICIAL_CAPTIONS") {
            finalOutput = {
                summary: "Generated from official captions.",
                rawSrt: transcriptText 
            };
        } else {
            finalOutput = transcriptText; 
        }

        return Response.json({
            success: true,
            source,
            videoData: {
                title: videoData.title,
                channel: videoData.channelName,
                views: videoData.viewCount,
                duration: videoData.duration
            },
            transcription: finalOutput
        });

    } catch (error) {
        console.error('Error processing video:', error);

        if (error.type === 'invalid-input') {
             return Response.json({
                error: 'Apify Input Error',
                details: 'The video URL provided was rejected.',
            }, { status: 400 });
        }

        if (error.message && error.message.includes('404') && error.message.includes('models/')) {
             return Response.json({
                error: 'AI Model Error',
                details: 'The specified Gemini model version was not found. Try updating the model string.',
                rawError: error.message
            }, { status: 500 });
        }

        return Response.json({
            error: 'Processing failed',
            details: error.message
        }, { status: 500 });
    }
}