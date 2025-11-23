import { ApifyClient } from 'apify-client';
import { GoogleGenAI } from "@google/genai";

const apifyClient = new ApifyClient({
    token: process.env.APIFY_API_TOKEN,
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(request) {
    try {
        const { channelUrl, videoIndex = 0 } = await request.json();

        if (!channelUrl || !channelUrl.startsWith('http')) {
            return Response.json({ error: 'Valid Channel URL is required' }, { status: 400 });
        }

        console.log(`Fetching videos from channel: ${channelUrl}`);

        // Step 1: Get video URLs from channel using getVideoUrl API
        const videoResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/getVideoUrl`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ channelUrl })
        });

        if (!videoResponse.ok) {
            const errorText = await videoResponse.text();
            return Response.json({ 
                error: 'Failed to fetch videos from channel',
                details: errorText 
            }, { status: 500 });
        }

        const { success, videos } = await videoResponse.json();

        if (!success || !videos || videos.length === 0) {
            return Response.json({ 
                error: 'No videos found in channel' 
            }, { status: 404 });
        }

        // Get the specific video by index
        if (videoIndex >= videos.length) {
            return Response.json({ 
                error: 'Video index out of range',
                totalVideos: videos.length 
            }, { status: 400 });
        }

        const video = videos[videoIndex];
        const videoUrl = video.url;
        
        console.log(`Processing video ${videoIndex + 1}/${videos.length}: ${video.title}`);
        console.log(`Generating transcript for: ${videoUrl}`);

        // Step 2: Get video metadata
        const apifyInput = {
            "startUrls": [{ "url": videoUrl }],
            "maxResults": 1,
            "subtitlesLanguage": "en",
            "subtitlesFormat": "srt"
        };

        const run = await apifyClient.actor("h7sDV53CddomktSi5").call(apifyInput);
        const { items } = await apifyClient.dataset(run.defaultDatasetId).listItems();

        if (!items || items.length === 0) {
            return Response.json({ error: 'No video data found' }, { status: 404 });
        }

        const videoData = items[0];

        // Step 3: Process video URL directly with Gemini for transcription
        const detailedPrompt = `Transcribe this YouTube video word-for-word. Return the transcript as spoken.

CRITICAL RULES:
1. Transcribe the EXACT spoken words - DO NOT translate anything
2. If words are in Hindi/Hinglish, write them in English script (transliteration) EXACTLY as spoken
3. Example: "me tujhe bohot marunga" stays "me tujhe bohot marunga" (NOT "I will beat you a lot")
4. Fix only grammar, punctuation, and formatting
5. Remove filler words like "um", "uh", "like" (when used as filler)
6. Make it readable but preserve the original language mix
7. Return ONLY the cleaned transcript as a single JSON object with a "transcript" field

Video URL: ${videoUrl}`;

        const transcriptSchema = {
            type: "OBJECT",
            properties: {
                transcript: { type: "STRING" }
            },
            required: ["transcript"]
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
                                        mimeType: "video/*", 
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
                    await new Promise(resolve => setTimeout(resolve, 35000));
                    continue;
                }
                
                // If max attempts reached or different error, throw
                throw apiError;
            }
        }

        let cleanedTranscript = '';
        
        if (response && response.text) {
            const jsonText = response.text;
            console.log('Raw Gemini response length:', jsonText.length);
            
            try {
                const parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
                cleanedTranscript = parsed.transcript || '';
            } catch (parseError) {
                console.error('JSON Parse Error:', parseError);
                console.log('Failed JSON text preview:', jsonText.substring(0, 500) + '...');
                
                // Try to clean up the JSON string
                let cleanedJson = jsonText;
                const lastBraceIndex = cleanedJson.lastIndexOf('}');
                if (lastBraceIndex > -1) {
                    cleanedJson = cleanedJson.substring(0, lastBraceIndex + 1);
                }
                
                try {
                    const parsed = JSON.parse(cleanedJson);
                    cleanedTranscript = parsed.transcript || '';
                    console.log('Successfully parsed cleaned JSON');
                } catch (secondParseError) {
                    throw new Error(`Failed to parse Gemini response as JSON: ${parseError.message}`);
                }
            }
        } else {
            throw new Error("Gemini returned an empty response.");
        }

        return Response.json({
            success: true,
            videoUrl: videoUrl,
            videoIndex: videoIndex,
            totalVideos: videos.length,
            hasMoreVideos: videoIndex + 1 < videos.length,
            nextVideoIndex: videoIndex + 1,
            videoData: {
                title: videoData.title,
                channel: videoData.channelName,
                views: videoData.viewCount,
                duration: videoData.duration,
                description: videoData.description,
                publishDate: videoData.date,
                thumbnail: videoData.thumbnailUrl
            },
            transcript: cleanedTranscript
        });

    } catch (error) {
        console.error('Error generating transcript:', error);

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
            error: 'Transcript generation failed',
            details: error.message
        }, { status: 500 });
    }
}
