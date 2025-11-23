'use client';

import { useUser } from '@clerk/nextjs';
import { useState } from 'react';
import { Video, TrendingUp, Sparkles, ChevronRight, ArrowLeft, Loader2, Users, UserCircle, FileText } from 'lucide-react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function TrendingTopics() {
  const { user } = useUser();
  const [loading, setLoading] = useState(false);
  const [trends, setTrends] = useState([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(null);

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

  const fetchTrendingTopics = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/trending-topics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch trending topics');
      }
      
      setTrends(data.trends || []);
    } catch (error) {
      console.error('Error fetching trends:', error);
      setError(error.message);
    } finally {
      setLoading(false);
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
          <div className="flex items-center gap-4 mb-8">
            <Link 
              href="/creator-dashboard"
              className="p-2 rounded-lg bg-[#0f3460] border border-gray-700 hover:border-gray-600 transition"
            >
              <ArrowLeft size={20} className="text-gray-400" />
            </Link>
            <div>
              <h2 className="text-3xl font-bold text-white">Trending Topics</h2>
              <p className="text-gray-400 mt-1">AI-powered insights tailored to your content style</p>
            </div>
          </div>

          {/* Generate Button */}
          <div className="mb-8">
            <button 
              onClick={fetchTrendingTopics}
              disabled={loading}
              className="px-6 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:from-purple-700 hover:to-blue-700 transition flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Analyzing your creator DNA...
                </>
              ) : (
                <>
                  <TrendingUp size={20} />
                  Get Trending Topics
                </>
              )}
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-red-600/10 border border-red-600/30">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Trends Grid */}
          {trends.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {trends.map((trend, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-[#0f3460] border border-gray-700 rounded-xl p-6 hover:border-purple-600/30 transition"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-white mb-2">{trend.title}</h3>
                      <p className="text-gray-400 text-sm">{trend.description}</p>
                    </div>
                    <div className="p-2 rounded-lg bg-purple-600/10 shrink-0 ml-4">
                      <TrendingUp size={20} className="text-purple-400" />
                    </div>
                  </div>

                  {/* Engagement Score */}
                  {trend.engagementScore && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-400">Engagement Potential</span>
                        <span className="text-sm font-bold text-purple-400">{trend.engagementScore}/10</span>
                      </div>
                      <div className="h-2 bg-[#16213e] rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-purple-600 to-blue-600 rounded-full transition-all duration-500"
                          style={{ width: `${(trend.engagementScore / 10) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Keywords */}
                  {trend.keywords && trend.keywords.length > 0 && (
                    <div className="mb-4">
                      <div className="flex flex-wrap gap-2">
                        {trend.keywords.map((keyword, kidx) => (
                          <span 
                            key={kidx}
                            className="px-3 py-1 rounded-full bg-[#16213e] text-xs text-gray-300 border border-gray-700"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reason */}
                  {trend.reason && (
                    <div className="mb-4 p-3 rounded-lg bg-[#16213e] border border-gray-700">
                      <p className="text-sm text-gray-400 italic">"{trend.reason}"</p>
                    </div>
                  )}

                  {/* Action Button */}
                  <Link 
                    href={`/generate-script?topic=${encodeURIComponent(trend.title)}&description=${encodeURIComponent(trend.description)}`}
                    className="w-full px-4 py-2 rounded-lg bg-[#16213e] hover:bg-[#1a1a2e] text-white font-medium transition flex items-center justify-between"
                  >
                    <span>Create Script</span>
                    <ChevronRight size={16} />
                  </Link>
                </motion.div>
              ))}
            </div>
          )}

          {/* Empty State */}
          {!loading && trends.length === 0 && !error && (
            <div className="text-center py-16">
              <div className="inline-flex p-4 rounded-full bg-purple-600/10 mb-4">
                <TrendingUp size={48} className="text-purple-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Discover Trending Topics</h3>
              <p className="text-gray-400 mb-6">
                Click the button above to get AI-powered trending topics tailored to your creator DNA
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
      href="/creator-dashboard"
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
      href="/creator-dashboard"
      className="font-normal flex flex-col items-center py-2 relative z-20 group"
    >
      <div className="h-9 w-9 bg-gradient-to-br from-purple-600 to-blue-600 rounded-lg shrink-0 flex items-center justify-center shadow-lg shadow-purple-600/20 group-hover:shadow-purple-600/40 transition-shadow">
        <span className="text-white font-bold text-sm">CC</span>
      </div>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-purple-600/50 to-transparent mt-2" />
    </Link>
  );
};
