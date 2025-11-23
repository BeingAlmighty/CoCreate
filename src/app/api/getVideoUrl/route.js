import { ApifyClient } from 'apify-client';

const client = new ApifyClient({
    token: process.env.APIFY_API_TOKEN,
});

export async function POST(request) {
    try {
        const { channelUrl } = await request.json();

        if (!channelUrl) {
            return Response.json({ error: 'Channel URL is required' }, { status: 400 });
        }

        const youtubeChannelPattern = /^(https?:\/\/)?(www\.)?(youtube\.com\/(channel\/|c\/|@|user\/)?[a-zA-Z0-9_-]+)/;
        if (!youtubeChannelPattern.test(channelUrl)) {
            return Response.json({ 
                error: 'Invalid YouTube channel URL. Please provide a valid YouTube channel URL (e.g., https://www.youtube.com/@channelname or https://www.youtube.com/channel/CHANNEL_ID)',
                providedUrl: channelUrl
            }, { status: 400 });
        }

        console.log('Fetching latest videos from channel:', channelUrl);

        // Fetch YouTube channel's latest videos using Apify
        const input = {
            "searchQueries": [],
            "maxResults": 8,
            "maxResultsShorts": 0,
            "maxResultStreams": 0,
            "startUrls": [{ url: channelUrl }],
            "subtitlesLanguage": "en",
            "subtitlesFormat": "srt",
            "sortVideosBy": "NEWEST"
        };

        console.log('Apify input:', JSON.stringify(input, null, 2));

        const run = await client.actor("h7sDV53CddomktSi5").call(input);
        const { items } = await client.dataset(run.defaultDatasetId).listItems();

        if (!items || items.length === 0) {
            return Response.json({ error: 'No videos found for this channel' }, { status: 404 });
        }

        
   
        return Response.json({ 
            success: true, 
            channelUrl,
            videoCount: items.length,
            videos: items
        });

    } catch (error) {
        console.error('Error fetching channel videos:', error);
        return Response.json({ 
            error: 'Failed to fetch channel videos',
            details: error.message 
        }, { status: 500 });
    }
}
