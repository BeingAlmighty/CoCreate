-- Create the required tables for the application

-- Table for storing individual video transcripts
CREATE TABLE IF NOT EXISTS creator_transcripts (
    id SERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    video_id TEXT,
    video_url TEXT,
    video_title TEXT,
    thumbnail_url TEXT,
    duration TEXT,
    view_count BIGINT,
    published_at TIMESTAMP,
    likes BIGINT,
    comments_count BIGINT,
    channel_name TEXT,
    channel_id TEXT,
    channel_avatar TEXT,
    is_age_restricted BOOLEAN DEFAULT FALSE,
    is_monetized BOOLEAN,
    transcript JSONB,
    processed_at TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Table for storing consolidated creator data
CREATE TABLE IF NOT EXISTS creator_data (
    id SERIAL PRIMARY KEY,
    user_id TEXT UNIQUE NOT NULL,
    channel_url TEXT,
    channel_name TEXT,
    channel_id TEXT,
    channel_avatar TEXT,
    channel_banner TEXT,
    channel_description TEXT,
    total_subscribers BIGINT,
    total_channel_views BIGINT,
    total_channel_videos INTEGER,
    total_videos INTEGER DEFAULT 0,
    processed_videos INTEGER DEFAULT 0,
    all_transcripts JSONB,
    last_updated TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_creator_transcripts_user_id ON creator_transcripts(user_id);
CREATE INDEX IF NOT EXISTS idx_creator_transcripts_video_id ON creator_transcripts(video_id);
CREATE INDEX IF NOT EXISTS idx_creator_transcripts_processed_at ON creator_transcripts(processed_at);
CREATE INDEX IF NOT EXISTS idx_creator_data_user_id ON creator_data(user_id);

-- Add constraints
ALTER TABLE creator_data ADD CONSTRAINT IF NOT EXISTS unique_user_id UNIQUE (user_id);