'use client';

import { useUser } from '@clerk/nextjs';
import { useState, useEffect } from 'react';
import { Video, Search, Filter, TrendingUp, Eye, Calendar, Clock, ChevronRight, Bell, UserCircle, FileText, Sparkles } from 'lucide-react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function VideosPage() {
  const { user } = useUser();
  const [videoData, setVideoData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [open, setOpen] = useState(false);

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
    fetchAllVideos();
  }, []);

  const fetchAllVideos = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/getVideoUrl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelUrl: 'https://www.youtube.com/@triggeredinsaan' }),
      });
      const data = await response.json();
      
      if (data.videos) {
        setVideoData(data.videos);
      }
    } catch (error) {
      console.error('Error fetching videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredVideos = videoData.filter(video => {
    const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (filterBy === 'all') return matchesSearch;
    if (filterBy === 'recent') {
      // Filter videos from last 30 days
      return matchesSearch;
    }
    if (filterBy === 'popular') {
      // Filter videos with high view count
      return matchesSearch && parseInt(video.viewCount) > 100000;
    }
    return matchesSearch;
  });

  return (
    <div className={cn(
      "flex flex-col md:flex-row bg-[#0a0a0f] w-full flex-1 border-neutral-200 dark:border-neutral-700 overflow-hidden",
      "h-screen"
    )}>
      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody className="justify-between items-center hover:items-start gap-10 bg-[#12121a] border-r border-gray-800">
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
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto bg-[#0a0a0f] text-white">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white">All Videos</h2>
              <p className="text-gray-400 mt-1">
                {videoData.length} videos synced from your channel
              </p>
            </div>
            <div className="flex gap-3">
              <button className="p-2 rounded-lg bg-[#12121a] border border-gray-800 hover:border-gray-700 transition">
                <Bell size={20} className="text-gray-400" />
              </button>
              <div className="px-4 py-2 rounded-lg bg-[#12121a] border border-green-600/30 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-sm text-green-400">Connected</span>
              </div>
            </div>
          </div>

          {/* Search and Filter Bar */}
          <div className="mb-6 flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search videos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-lg bg-[#12121a] border border-gray-800 text-white placeholder-gray-500 focus:outline-none focus:border-purple-600 transition"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setFilterBy('all')}
                className={cn(
                  "px-4 py-3 rounded-lg font-medium transition flex items-center gap-2",
                  filterBy === 'all' 
                    ? "bg-purple-600 text-white" 
                    : "bg-[#12121a] border border-gray-800 text-gray-300 hover:border-gray-700"
                )}
              >
                All
              </button>
              <button
                onClick={() => setFilterBy('recent')}
                className={cn(
                  "px-4 py-3 rounded-lg font-medium transition flex items-center gap-2",
                  filterBy === 'recent' 
                    ? "bg-purple-600 text-white" 
                    : "bg-[#12121a] border border-gray-800 text-gray-300 hover:border-gray-700"
                )}
              >
                <Calendar size={16} />
                Recent
              </button>
              <button
                onClick={() => setFilterBy('popular')}
                className={cn(
                  "px-4 py-3 rounded-lg font-medium transition flex items-center gap-2",
                  filterBy === 'popular' 
                    ? "bg-purple-600 text-white" 
                    : "bg-[#12121a] border border-gray-800 text-gray-300 hover:border-gray-700"
                )}
              >
                <TrendingUp size={16} />
                Popular
              </button>
            </div>
          </div>

          {/* Videos Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div key={idx} className="bg-[#12121a] border border-gray-800 rounded-xl overflow-hidden">
                  <div className="w-full h-48 bg-[#1a1a24] animate-pulse"></div>
                  <div className="p-4 space-y-3">
                    <div className="h-4 bg-[#1a1a24] rounded animate-pulse w-full"></div>
                    <div className="h-4 bg-[#1a1a24] rounded animate-pulse w-3/4"></div>
                    <div className="flex gap-4 mt-4">
                      <div className="h-3 bg-[#1a1a24] rounded animate-pulse w-20"></div>
                      <div className="h-3 bg-[#1a1a24] rounded animate-pulse w-20"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredVideos.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVideos.map((video, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="bg-[#12121a] border border-gray-800 rounded-xl overflow-hidden hover:border-gray-700 transition group cursor-pointer"
                >
                  <div className="relative">
                    <img 
                      src={`https://img.youtube.com/vi/${video.id}/maxresdefault.jpg`} 
                      alt={video.title}
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        e.target.src = `https://img.youtube.com/vi/${video.id}/hqdefault.jpg`;
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="absolute bottom-4 right-4">
                        <div className="p-2 rounded-full bg-purple-600/80 backdrop-blur-sm">
                          <ChevronRight size={20} className="text-white" />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-4">
                    <h3 className="text-white font-medium mb-2 line-clamp-2 group-hover:text-purple-400 transition">
                      {video.title}
                    </h3>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-400 mb-3">
                      <div className="flex items-center gap-1">
                        <Eye size={14} />
                        <span>{(parseInt(video.viewCount) || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar size={14} />
                        <span>{video.date}</span>
                      </div>
                    </div>
                    
                    <a 
                      href={`https://www.youtube.com/watch?v=${video.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full px-3 py-2 rounded-lg bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 transition text-center"
                    >
                      Visit Video
                    </a>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20">
              <div className="p-6 rounded-full bg-[#12121a] border border-gray-800 mb-4">
                <Video size={48} className="text-gray-600" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">No videos found</h3>
              <p className="text-gray-400 text-center max-w-md">
                {searchQuery 
                  ? "Try adjusting your search or filters" 
                  : "Start by syncing videos from your YouTube channel"}
              </p>
            </div>
          )}
        </main>
      </div>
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
