'use client';

import { useUser } from '@clerk/nextjs';
import { useState, useEffect } from 'react';
import { Video, Sparkles, ArrowLeft, Loader2, FileText, Users, UserCircle, TrendingUp, Eye } from 'lucide-react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function GenerateScript() {
  const { user } = useUser();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [script, setScript] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState(null);

  // Get topic and idea from URL params
  const topicTitle = searchParams.get('topic');
  const topicDescription = searchParams.get('description');
  const videoIdea = searchParams.get('idea');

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
      href: "/generate-script",
      icon: <Sparkles className="text-gray-300 group-hover/sidebar:text-purple-400 h-5 w-5 shrink-0 transition-colors" />,
    },
    {
      label: "Profile",
      href: "#",
      icon: <UserCircle className="text-gray-300 group-hover/sidebar:text-purple-400 h-5 w-5 shrink-0 transition-colors" />,
    },
  ];

  useEffect(() => {
    // Auto-generate if we have a topic or idea
    if ((topicTitle || videoIdea) && !script && !loading) {
      generateScript();
    }
  }, [topicTitle, videoIdea]);

  const generateScript = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/generate-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle,
          topicDescription,
          videoIdea,
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate script');
      }
      
      setScript(data.script);
    } catch (error) {
      console.error('Error generating script:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeScript = () => {
    if (script) {
      // Store script in sessionStorage to pass to analyze page
      sessionStorage.setItem('scriptToAnalyze', JSON.stringify(script));
      router.push('/analyze-script');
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
              href={topicTitle ? "/trending-topics" : "/creator-dashboard"}
              className="p-2 rounded-lg bg-[#0f3460] border border-gray-700 hover:border-gray-600 transition"
            >
              <ArrowLeft size={20} className="text-gray-400" />
            </Link>
            <div className="flex-1">
              <h2 className="text-3xl font-bold text-white">Generate Script</h2>
              <p className="text-gray-400 mt-1">
                {topicTitle && `Creating script for: ${topicTitle}`}
                {videoIdea && `Creating script for your idea`}
                {!topicTitle && !videoIdea && 'AI-powered script generation based on your creator DNA'}
              </p>
            </div>
            {script && (
              <button 
                onClick={handleAnalyzeScript}
                className="px-4 py-2 rounded-lg bg-[#0f3460] border border-purple-600/30 text-purple-400 font-medium hover:bg-[#16213e] transition flex items-center gap-2"
              >
                <Eye size={20} />
                Analyze Script
              </button>
            )}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 rounded-lg bg-red-600/10 border border-red-600/30">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {/* Loading State */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="animate-spin text-purple-400 mb-4" size={48} />
              <h3 className="text-xl font-bold text-white mb-2">Generating Your Script</h3>
              <p className="text-gray-400">Analyzing your creator DNA and crafting the perfect script...</p>
            </div>
          )}

          {/* Script Display */}
          {script && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Script Header */}
              <div className="bg-[#0f3460] border border-gray-700 rounded-xl p-6">
                <h3 className="text-2xl font-bold text-white mb-3">{script.title}</h3>
                {script.hook && (
                  <div className="mb-4">
                    <span className="text-sm font-medium text-purple-400">Hook:</span>
                    <p className="text-gray-300 mt-1">{script.hook}</p>
                  </div>
                )}
                <div className="flex flex-wrap gap-4 text-sm text-gray-400">
                  {script.duration && <span>Duration: {script.duration}</span>}
                  {script.tone && <span>Tone: {script.tone}</span>}
                  {script.targetAudience && <span>Audience: {script.targetAudience}</span>}
                </div>
              </div>

              {/* Script Sections */}
              {script.sections && script.sections.map((section, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-[#0f3460] border border-gray-700 rounded-xl p-6"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h4 className="text-xl font-bold text-white mb-1">{section.title}</h4>
                      {section.timestamp && (
                        <span className="text-sm text-purple-400">{section.timestamp}</span>
                      )}
                    </div>
                    <div className="px-3 py-1 rounded-full bg-purple-600/10 text-purple-400 text-xs font-medium">
                      Section {idx + 1}
                    </div>
                  </div>
                  
                  <div className="prose prose-invert max-w-none">
                    <p className="text-gray-300 whitespace-pre-wrap leading-relaxed">{section.content}</p>
                  </div>

                  {section.notes && (
                    <div className="mt-4 p-3 rounded-lg bg-[#16213e] border border-gray-700">
                      <span className="text-sm font-medium text-orange-400">Director's Note:</span>
                      <p className="text-sm text-gray-400 mt-1 italic">{section.notes}</p>
                    </div>
                  )}
                </motion.div>
              ))}

              {/* Call to Action */}
              {script.callToAction && (
                <div className="bg-gradient-to-r from-purple-600/10 to-blue-600/10 border border-purple-600/30 rounded-xl p-6">
                  <h4 className="text-lg font-bold text-white mb-2">Call to Action</h4>
                  <p className="text-gray-300">{script.callToAction}</p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(script, null, 2));
                  }}
                  className="flex-1 px-6 py-3 rounded-lg bg-[#0f3460] border border-gray-700 text-white font-medium hover:bg-[#16213e] transition"
                >
                  Copy Script
                </button>
                <button 
                  onClick={() => window.print()}
                  className="flex-1 px-6 py-3 rounded-lg bg-[#0f3460] border border-gray-700 text-white font-medium hover:bg-[#16213e] transition"
                >
                  Print Script
                </button>
                <button 
                  onClick={generateScript}
                  className="flex-1 px-6 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:from-purple-700 hover:to-blue-700 transition"
                >
                  Regenerate
                </button>
              </div>
            </motion.div>
          )}

          {/* Empty State */}
          {!loading && !script && !error && !topicTitle && !videoIdea && (
            <div className="text-center py-16">
              <div className="inline-flex p-4 rounded-full bg-purple-600/10 mb-4">
                <Sparkles size={48} className="text-purple-400" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Ready to Create</h3>
              <p className="text-gray-400 mb-6">
                Select a trending topic or provide your own idea to generate a script
              </p>
              <Link 
                href="/trending-topics"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:from-purple-700 hover:to-blue-700 transition"
              >
                <TrendingUp size={20} />
                Browse Trending Topics
              </Link>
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
