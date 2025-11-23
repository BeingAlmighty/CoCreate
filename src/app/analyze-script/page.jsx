'use client';

import { useUser } from '@clerk/nextjs';
import { useState, useEffect } from 'react';
import { Video, Sparkles, ArrowLeft, Loader2, FileText, Users, UserCircle, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { Sidebar, SidebarBody, SidebarLink } from '@/components/ui/sidebar';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function AnalyzeScript() {
  const { user } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [script, setScript] = useState(null);
  const [analysis, setAnalysis] = useState(null);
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
    // Get script from sessionStorage
    const storedScript = sessionStorage.getItem('scriptToAnalyze');
    if (storedScript) {
      const parsedScript = JSON.parse(storedScript);
      setScript(parsedScript);
      analyzeScript(parsedScript);
    } else {
      setError('No script found to analyze');
    }
  }, []);

  const analyzeScript = async (scriptData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/analyze-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script: scriptData }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze script');
      }
      
      setAnalysis(data.analysis);
    } catch (error) {
      console.error('Error analyzing script:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 8) return 'text-green-400';
    if (score >= 6) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getScoreBg = (score) => {
    if (score >= 8) return 'bg-green-600/10 border-green-600/30';
    if (score >= 6) return 'bg-yellow-600/10 border-yellow-600/30';
    return 'bg-red-600/10 border-red-600/30';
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
              href="/generate-script"
              className="p-2 rounded-lg bg-[#0f3460] border border-gray-700 hover:border-gray-600 transition"
            >
              <ArrowLeft size={20} className="text-gray-400" />
            </Link>
            <div>
              <h2 className="text-3xl font-bold text-white">Script Analysis</h2>
              <p className="text-gray-400 mt-1">AI-powered analysis based on your creator DNA</p>
            </div>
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
              <h3 className="text-xl font-bold text-white mb-2">Analyzing Script</h3>
              <p className="text-gray-400">Evaluating against your creator DNA profile...</p>
            </div>
          )}

          {/* Analysis Display */}
          {analysis && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Overall Score */}
              <div className="bg-gradient-to-r from-purple-600/10 to-blue-600/10 border border-purple-600/30 rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl font-bold text-white">Overall DNA Match</h3>
                  <div className={`text-4xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                    {analysis.overallScore}/10
                  </div>
                </div>
                <p className="text-gray-300">{analysis.overallSummary}</p>
              </div>

              {/* Individual Scores */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {analysis.scores && analysis.scores.map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`rounded-xl p-6 border ${getScoreBg(item.score)}`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-lg font-bold text-white">{item.category}</h4>
                      <span className={`text-2xl font-bold ${getScoreColor(item.score)}`}>
                        {item.score}/10
                      </span>
                    </div>
                    <p className="text-sm text-gray-300 mb-3">{item.feedback}</p>
                    {item.examples && item.examples.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-700">
                        <span className="text-xs font-medium text-gray-400">Examples:</span>
                        <ul className="mt-2 space-y-1">
                          {item.examples.map((example, eidx) => (
                            <li key={eidx} className="text-xs text-gray-400 flex items-start gap-2">
                              <span className="text-purple-400 mt-1">•</span>
                              <span>{example}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>

              {/* Strengths */}
              {analysis.strengths && analysis.strengths.length > 0 && (
                <div className="bg-[#0f3460] border border-green-600/30 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <CheckCircle className="text-green-400" size={24} />
                    <h3 className="text-xl font-bold text-white">Strengths</h3>
                  </div>
                  <ul className="space-y-2">
                    {analysis.strengths.map((strength, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="text-green-400 mt-1">✓</span>
                        <span className="text-gray-300">{strength}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Improvements */}
              {analysis.improvements && analysis.improvements.length > 0 && (
                <div className="bg-[#0f3460] border border-orange-600/30 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <AlertCircle className="text-orange-400" size={24} />
                    <h3 className="text-xl font-bold text-white">Suggestions for Improvement</h3>
                  </div>
                  <ul className="space-y-2">
                    {analysis.improvements.map((improvement, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="text-orange-400 mt-1">→</span>
                        <span className="text-gray-300">{improvement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Missing Elements */}
              {analysis.missingElements && analysis.missingElements.length > 0 && (
                <div className="bg-[#0f3460] border border-red-600/30 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <XCircle className="text-red-400" size={24} />
                    <h3 className="text-xl font-bold text-white">Missing DNA Elements</h3>
                  </div>
                  <ul className="space-y-2">
                    {analysis.missingElements.map((element, idx) => (
                      <li key={idx} className="flex items-start gap-3">
                        <span className="text-red-400 mt-1">✗</span>
                        <span className="text-gray-300">{element}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4">
                <Link 
                  href="/generate-script"
                  className="flex-1 px-6 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium hover:from-purple-700 hover:to-blue-700 transition text-center"
                >
                  Generate New Script
                </Link>
                <button 
                  onClick={() => window.print()}
                  className="flex-1 px-6 py-3 rounded-lg bg-[#0f3460] border border-gray-700 text-white font-medium hover:bg-[#16213e] transition"
                >
                  Print Analysis
                </button>
              </div>
            </motion.div>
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
