'use client';

import { useUser } from '@clerk/nextjs';
import { useState, useEffect } from 'react';
import { Video, TrendingUp, Sparkles, ChevronRight, Bell, Users, UserCircle, FileText, X } from 'lucide-react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function CreatorDashboard() {
  const { user } = useUser();
  const router = useRouter();
  const [videoData, setVideoData] = useState([]);
  const [stats, setStats] = useState({
    videosSynced: 0,
    scriptsGenerated: 0,
    trendingTopics: 0,
    creatorDNA: 0,
  });
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [showIdeaModal, setShowIdeaModal] = useState(false);
  const [videoIdea, setVideoIdea] = useState('');

  const links = [
    {
      label: "Videos",
      href: "/videos",
      icon: <Video className="text-gray-300 group-hover/sidebar:text-purple-400 h-5 w-5 shrink-0 transition-colors" />,
    },
    {
      label: "Transcripts",
      href: "/transcripts",
      icon: <FileText className="text-gray-300 group-hover/sidebar:text-purple-400 h-5 w-5 shrink-0 transition-colors" />,
    },
    {
      label: "AI Scripts",
      href: "#",
      icon: <Sparkles className="text-gray-300 group-hover/sidebar:text-purple-400 h-5 w-5 shrink-0 transition-colors" />,
    },
    {
      label: "Profile",
      href: "#",
      icon: <UserCircle className="text-gray-300 group-hover/sidebar:text-purple-400 h-5 w-5 shrink-0 transition-colors" />,
    },
  ];

  useEffect(() => {
    // Fetch data in background without blocking UI
    fetchVideoData();
  }, []);

  const fetchVideoData = async () => {
    try {
      const response = await fetch('/api/getVideoUrl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelUrl: 'https://www.youtube.com/@triggeredinsaan' }),
      });
      const data = await response.json();
      
      if (data.videos) {
        setVideoData(data.videos.slice(0, 3));
        
        // Calculate stats
        const totalViews = data.videos.reduce((sum, v) => sum + (parseInt(v.viewCount) || 0), 0);
        const avgEngagement = totalViews / data.videos.length / 1000000;
        
        setStats({
          videosSynced: data.videos.length,
          scriptsGenerated: Math.floor(data.videos.length * 0.8),
          trendingTopics: 5,
          creatorDNA: Math.min(Math.floor(avgEngagement * 10), 95),
        });
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const handleGenerateScript = () => {
    if (videoIdea.trim()) {
      router.push(`/generate-script?idea=${encodeURIComponent(videoIdea)}`);
    }
  };

  return (
    <div className={cn(
      "flex flex-col md:flex-row bg-[#1a1a2e] w-full flex-1 border-neutral-200 dark:border-neutral-700 overflow-hidden",
      "h-screen"
    )}>
      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody className="justify-between items-center hover:items-start gap-10 bg-[#16213e] border-r border-gray-700">
          <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
            {open ? <Logo /> : <LogoIcon />}
            <div className="mt-8 flex flex-col gap-2">
              {links.map((link, idx) => (
                <SidebarLink key={idx} link={link} />
              ))}
            </div>
          </div>
        </SidebarBody>
      </Sidebar>
      
      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto bg-[#1a1a2e] text-white">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white">Welcome back{user?.firstName ? `, ${user.firstName}` : ''}</h2>
              <p className="text-gray-400 mt-1">Here's what's happening with your content</p>
            </div>
            <div className="flex gap-3">
              <button className="p-2 rounded-lg bg-[#0f3460] border border-gray-700 hover:border-gray-600 transition">
                <Bell size={20} className="text-gray-400" />
              </button>
              <div className="px-4 py-2 rounded-lg bg-[#0f3460] border border-green-600/30 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-sm text-green-400">Connected</span>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#0f3460] border border-gray-700 rounded-xl p-6 hover:border-gray-600 transition cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-blue-600/10">
                  <Video size={20} className="text-blue-400" />
                </div>
                <ChevronRight size={16} className="text-gray-600" />
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {stats.videosSynced || (
                  <div className="h-9 bg-[#16213e] rounded animate-pulse w-16"></div>
                )}
              </div>
              <div className="text-sm font-medium text-gray-300">Videos Synced</div>
              <div className="text-xs text-gray-500 mt-1">Across your channel</div>
            </div>

            <div className="bg-[#0f3460] border border-gray-700 rounded-xl p-6 hover:border-gray-600 transition cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-purple-600/10">
                  <Sparkles size={20} className="text-purple-400" />
                </div>
                <ChevronRight size={16} className="text-gray-600" />
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {stats.scriptsGenerated || (
                  <div className="h-9 bg-[#16213e] rounded animate-pulse w-16"></div>
                )}
              </div>
              <div className="text-sm font-medium text-gray-300">Scripts Generated</div>
              <div className="text-xs text-gray-500 mt-1">AI-powered content</div>
            </div>

            <div className="bg-[#0f3460] border border-gray-700 rounded-xl p-6 hover:border-gray-600 transition cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-orange-600/10">
                  <TrendingUp size={20} className="text-orange-400" />
                </div>
                <ChevronRight size={16} className="text-gray-600" />
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {stats.trendingTopics || (
                  <div className="h-9 bg-[#16213e] rounded animate-pulse w-16"></div>
                )}
              </div>
              <div className="text-sm font-medium text-gray-300">Trending Topics</div>
              <div className="text-xs text-gray-500 mt-1">In your niche</div>
            </div>

            <div className="bg-[#0f3460] border border-gray-700 rounded-xl p-6 hover:border-gray-600 transition cursor-pointer">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2 rounded-lg bg-green-600/10">
                  <Users size={20} className="text-green-400" />
                </div>
                <ChevronRight size={16} className="text-gray-600" />
              </div>
              <div className="text-3xl font-bold text-white mb-1">
                {stats.creatorDNA ? `${stats.creatorDNA}%` : (
                  <div className="h-9 bg-[#16213e] rounded animate-pulse w-16"></div>
                )}
              </div>
              <div className="text-sm font-medium text-gray-300">Engagement Score</div>
              <div className="text-xs text-gray-500 mt-1">Based on performance</div>
            </div>
          </div>

          {/* Activity Feed and Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Activity Feed */}
            <div className="lg:col-span-2 bg-[#0f3460] border border-gray-700 rounded-xl p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Recent Videos</h3>
                <Link href="/videos" className="text-sm text-purple-400 hover:text-purple-300 transition">View All</Link>
              </div>
              
              <div className="space-y-4">
                {videoData.length > 0 ? (
                  videoData.map((video, idx) => (
                    <div key={idx} className="flex items-start gap-4 pb-4 border-b border-gray-700 last:border-0 last:pb-0">
                      <div className="w-24 h-16 rounded-lg overflow-hidden bg-[#16213e] shrink-0">
                        <img 
                          src={`https://img.youtube.com/vi/${video.id}/mqdefault.jpg`} 
                          alt={video.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-white mb-1 truncate">{video.title}</h4>
                        <p className="text-xs text-gray-400">{(parseInt(video.viewCount) || 0).toLocaleString()} views</p>
                        <p className="text-xs text-gray-500 mt-1">Published {video.date}</p>
                      </div>
                      <button className="p-2 rounded-lg bg-[#16213e] hover:bg-[#1a1a2e] transition shrink-0">
                        <ChevronRight size={16} className="text-gray-400" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="space-y-4">
                    {[1, 2, 3].map((idx) => (
                      <div key={idx} className="flex items-start gap-4 pb-4 border-b border-gray-700 last:border-0 last:pb-0">
                        <div className="w-24 h-16 rounded-lg bg-[#16213e] shrink-0 animate-pulse"></div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="h-4 bg-[#16213e] rounded animate-pulse w-3/4"></div>
                          <div className="h-3 bg-[#16213e] rounded animate-pulse w-1/2"></div>
                          <div className="h-3 bg-[#16213e] rounded animate-pulse w-1/3"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-[#0f3460] border border-gray-700 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-6">Quick Actions</h3>
              
              <div className="space-y-3">
                <Link href="/trending-topics" className="w-full px-4 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:from-purple-700 hover:to-blue-700 transition text-left flex items-center justify-between">
                  <span>Trending Topics</span>
                  <ChevronRight size={16} />
                </Link>
                
                <button 
                  onClick={() => setShowIdeaModal(true)}
                  className="w-full px-4 py-3 rounded-lg bg-[#16213e] text-white font-medium hover:bg-[#1a1a2e] transition text-left flex items-center justify-between"
                >
                  <span>Generate Script</span>
                  <ChevronRight size={16} />
                </button>
                
                <button className="w-full px-4 py-3 rounded-lg bg-[#16213e] text-white font-medium hover:bg-[#1a1a2e] transition text-left flex items-center justify-between">
                  <span>Analyze Script</span>
                  <ChevronRight size={16} />
                </button>
                
                <button className="w-full px-4 py-3 rounded-lg bg-[#16213e] text-white font-medium hover:bg-[#1a1a2e] transition text-left flex items-center justify-between">
                  <span>Export Report</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Video Idea Modal */}
      {showIdeaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#0f3460] border border-gray-700 rounded-xl p-6 max-w-lg w-full shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-bold text-white">Share Your Video Idea</h3>
              <button
                onClick={() => setShowIdeaModal(false)}
                className="p-2 rounded-lg hover:bg-[#16213e] transition"
              >
                <X size={20} className="text-gray-400" />
              </button>
            </div>
            
            <p className="text-gray-400 mb-4">
              Describe your video concept and we'll generate a script based on your creator DNA
            </p>
            
            <textarea
              value={videoIdea}
              onChange={(e) => setVideoIdea(e.target.value)}
              placeholder="Example: A challenge video where I try expensive vs cheap gadgets with my family..."
              className="w-full h-32 px-4 py-3 rounded-lg bg-[#16213e] border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-purple-600 resize-none"
              autoFocus
            />
            
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => setShowIdeaModal(false)}
                className="flex-1 px-4 py-3 rounded-lg bg-[#16213e] border border-gray-700 text-white font-medium hover:bg-[#1a1a2e] transition"
              >
                Cancel
              </button>
              <button
                onClick={handleGenerateScript}
                disabled={!videoIdea.trim()}
                className="flex-1 px-4 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:from-purple-700 hover:to-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Generate Script
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

const Logo = () => {
  return (
    <Link
      href="#"
      className="font-normal flex flex-col space-y-1 py-2 relative z-20 group"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex items-center justify-center gap-2 w-full"
      >
        <div className="h-8 w-8 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg shrink-0 flex items-center justify-center shadow-md">
          <span className="text-white font-bold text-sm">CC</span>
        </div>
        <span className="font-bold text-lg text-white whitespace-pre tracking-tight">
          CO CREATOR
        </span>
      </motion.div>
      <div className="h-px w-full bg-gradient-to-r from-purple-600/50 via-blue-600/50 to-transparent" />
    </Link>
  );
};

const LogoIcon = () => {
  return (
    <Link
      href="#"
      className="font-normal flex flex-col items-center py-2 relative z-20 group"
    >
      <div className="h-9 w-9 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg shrink-0 flex items-center justify-center shadow-lg shadow-purple-600/20 group-hover:shadow-purple-600/40 transition-shadow">
        <span className="text-white font-bold text-sm">CC</span>
      </div>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-purple-600/50 to-transparent mt-2" />
    </Link>
  );
};
