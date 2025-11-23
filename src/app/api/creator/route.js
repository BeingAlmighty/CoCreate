import { supabase } from '@/db/supabase'

export async function POST(request) {
    try {
        const { channelUrl, userId } = await request.json()

        if (!channelUrl || !userId) {
            return Response.json({ 
                error: 'Channel URL and User ID are required' 
            }, { status: 400 })
        }

        console.log(`Processing channel: ${channelUrl} for user: ${userId}`)

        // Initialize progress tracking
        let processingStatus = 'started'

        // Step 1: Fetch videos from channel
        console.log('Step 1: Fetching videos from channel...')
        const videoResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/getVideoUrl`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ channelUrl })
        })

        if (!videoResponse.ok) {
            const errorText = await videoResponse.text()
            return Response.json({ 
                error: 'Failed to fetch videos from channel',
                details: errorText 
            }, { status: 500 })
        }

        const videoData = await videoResponse.json()
        
        if (!videoData.success || !videoData.videos || videoData.videos.length === 0) {
            return Response.json({ 
                error: 'No videos found in channel' 
            }, { status: 404 })
        }

        const videos = videoData.videos
        const totalVideos = Math.min(videos.length, 5) // Limit to 5 videos
        console.log(`Found ${totalVideos} videos to process`)

        // Step 2: Process each video one by one
        console.log('Step 2: Processing videos and generating transcripts...')
        
        const processedVideos = []
        const failedVideos = []
        
        for (let i = 0; i < totalVideos; i++) {
            const video = videos[i]

            try {
                console.log(`\n--- Processing video ${i + 1}/${totalVideos} ---`)
                console.log(`Title: ${video.title || 'Untitled'}`)
                console.log(`URL: ${video.url}`)
                
                // Generate transcript for this specific video by index
                const transcriptResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/generateActualTranscript`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ 
                        channelUrl,
                        videoIndex: i 
                    })
                })

                if (transcriptResponse.ok) {
                    const transcriptData = await transcriptResponse.json()

                    if (transcriptData.success && transcriptData.transcript) {
                        console.log(`✅ Transcript generated (${transcriptData.transcript.length} characters)`)
                        
                        // Save to database
                        const { data, error } = await supabase
                            .from('creator_transcripts')
                            .insert({
                                user_id: userId,
                                video_id: video.id,
                                video_url: transcriptData.videoUrl,
                                video_title: transcriptData.videoData.title,
                                thumbnail_url: transcriptData.videoData.thumbnail,
                                duration: transcriptData.videoData.duration,
                                view_count: transcriptData.videoData.views,
                                published_at: transcriptData.videoData.publishDate ? new Date(transcriptData.videoData.publishDate).toISOString() : null,
                                channel_name: transcriptData.videoData.channel,
                                transcript: transcriptData.transcript,
                                processed_at: new Date().toISOString()
                            })

                        if (error) {
                            console.error(`❌ Database error for video ${i + 1}:`, error)
                            failedVideos.push({
                                title: video.title,
                                url: video.url,
                                error: error.message
                            })
                        } else {
                            console.log(`✅ Saved to database successfully`)
                            processedVideos.push({
                                video_id: video.id,
                                title: transcriptData.videoData.title,
                                url: transcriptData.videoUrl,
                                thumbnail: transcriptData.videoData.thumbnail,
                                transcript_length: transcriptData.transcript.length
                            })
                        }
                    } else {
                        console.error(`❌ No transcript in response`)
                        failedVideos.push({
                            title: video.title,
                            url: video.url,
                            error: transcriptData.error || 'No transcript generated'
                        })
                    }
                } else {
                    const errorText = await transcriptResponse.text()
                    console.error(`❌ Transcript API failed:`, errorText)
                    failedVideos.push({
                        title: video.title,
                        url: video.url,
                        error: errorText
                    })
                }

            } catch (videoError) {
                console.error(`❌ Error processing video ${i + 1}:`, videoError.message)
                failedVideos.push({
                    title: video.title,
                    url: video.url,
                    error: videoError.message
                })
            }

            // Add delay between videos to avoid rate limiting
            if (i < totalVideos - 1) {
                console.log(`Waiting 3 seconds before next video...`)
                await new Promise(resolve => setTimeout(resolve, 3000))
            }
        }

        // Final update to consolidate all video data in a single creator record
        console.log('\n--- Step 3: Updating consolidated creator data ---')
        const { data: consolidatedData, error: consolidatedError } = await supabase
            .from('creator_data')
            .upsert({
                user_id: userId,
                channel_url: channelUrl,
                channel_name: videos[0]?.channelName || 'Unknown',
                channel_id: videos[0]?.channelId || null,
                channel_avatar: videos[0]?.channelAvatarUrl || null,
                channel_banner: videos[0]?.channelBannerUrl || null,
                channel_description: videos[0]?.channelDescription || null,
                total_subscribers: videos[0]?.numberOfSubscribers || null,
                total_channel_views: videos[0]?.channelTotalViews || null,
                total_channel_videos: videos[0]?.channelTotalVideos || null,
                total_videos: totalVideos,
                processed_videos: processedVideos.length,
                all_transcripts: processedVideos,
                last_updated: new Date().toISOString()
            }, {
                onConflict: 'user_id'
            })

        if (consolidatedError) {
            console.error('❌ Consolidated data error:', consolidatedError)
        } else {
            console.log('✅ Creator data updated successfully')
        }

        processingStatus = 'completed'

        // Return success response
        return Response.json({
            success: true,
            status: processingStatus,
            summary: {
                user_id: userId,
                channel_url: channelUrl,
                channel_name: videos[0]?.channelName || 'Unknown',
                total_videos_found: totalVideos,
                videos_processed: processedVideos.length,
                videos_failed: failedVideos.length,
                processing_completed: true
            },
            processed_videos: processedVideos,
            failed_videos: failedVideos,
            message: `Successfully processed ${processedVideos.length} out of ${totalVideos} videos`
        })

    } catch (error) {
        console.error('Error in creator processing:', error)
        
        return Response.json({
            success: false,
            error: 'Failed to process creator channel',
            details: error.message,
            status: 'failed'
        }, { status: 500 })
    }
}

// GET endpoint to check processing status
export async function GET(request) {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
        return Response.json({ error: 'User ID required' }, { status: 400 })
    }

    try {
        // Check creator data
        const { data: creatorData, error: creatorError } = await supabase
            .from('creator_data')
            .select('*')
            .eq('user_id', userId)
            .single()

        if (creatorError) {
            return Response.json({ 
                error: 'Creator not found',
                details: creatorError.message 
            }, { status: 404 })
        }

        // Check individual transcripts
        const { data: transcripts, error: transcriptsError } = await supabase
            .from('creator_transcripts')
            .select('video_id, video_title, video_url, thumbnail_url, processed_at')
            .eq('user_id', userId)
            .order('processed_at', { ascending: false })

        return Response.json({
            success: true,
            creator_data: creatorData,
            transcripts: transcripts || [],
            total_transcripts: transcripts?.length || 0
        })

    } catch (error) {
        return Response.json({
            error: 'Failed to fetch creator status',
            details: error.message
        }, { status: 500 })
    }
}