import { ApifyClient } from 'apify-client';
import dotenv from 'dotenv';
dotenv.config();
import { GoogleGenAI } from "@google/genai";

const client = new ApifyClient({
    token: process.env.APIFY_API_TOKEN,
});

const genAI = new GoogleGenAI(process.env.GEMINI_API_KEY);




export const fetchYoutubeVideo = async (req, res) => {
    
    const run = await client.actor("h7sDV53CddomktSi5").call(input);

    console.log('Results from dataset');
    const { items } = await client.dataset(run.defaultDatasetId).listItems();
    items.forEach((item) => {
        console.dir(item);
    });
};

export const generateTranscription = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { videoUrl } = req.body;

    if (!videoUrl) {
        return res.status(400).json({ error: 'Video URL is required' });
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro" });

        const prompt = `You are a YouTube video transcription engine.

Task:
Generate a highly accurate full transcript of the YouTube video linked below.

Requirements:
- Use the YouTube URL directly (do NOT ask for audio files).
- Extract speech EXACTLY as spoken.
- Maintain the speaker's tone and style.
- Include filler words ONLY if they matter to meaning.
- Ignore background music or irrelevant sounds.

Output Format (VERY IMPORTANT):
{
  "title": "<video title>",
  "duration": "<hh:mm:ss>",
  "paragraphs": [
    "Long-form clean paragraphs of what was said…"
  ],
  "segments": [
    {
      "start": "00:00",
      "end": "00:10",
      "text": "Short text spoken in this segment"
    }
  ],
  "timestamps": [
    {
      "timestamp": "00:15",
      "text": "What was spoken at this timestamp"
    }
  ]
}

Now transcribe this video:
${videoUrl}`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Try to parse the response as JSON
        let transcription;
        try {
            transcription = JSON.parse(text);
        } catch (parseError) {
            // If not valid JSON, return as raw text
            transcription = { rawText: text };
        }

        res.status(200).json({ 
            success: true, 
            transcription 
        });

    } catch (error) {
        console.error('Error generating transcription:', error);
        res.status(500).json({ 
            error: 'Failed to generate transcription',
            details: error.message 
        });
    }
}