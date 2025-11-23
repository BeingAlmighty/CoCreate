import Image from "next/image";
import {HeroSection} from "@/components/hero-section-dark";

function FeatureItem({number, title, children}){
  return (
    <div className="bg-white dark:bg-gray-950 rounded-lg p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-md bg-indigo-600 text-white flex items-center justify-center font-semibold">{number}</div>
        <h4 className="text-sm font-semibold">{title}</h4>
      </div>
      <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">{children}</p>
    </div>
  )
}

export default function Home() {
  return (
    <>
      <HeroSection />

      <section id="problem" className="max-w-screen-xl mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-2xl font-semibold">Problem we solve</h2>
          <p className="mt-4 text-gray-600 dark:text-gray-300">Creators spend too much time on repetitive, technical work — hunting edits, writing scripts, guessing trends, and crafting platform-specific metadata. That slows growth and kills creativity.</p>
        </div>
      </section>

      <section id="features" className="max-w-screen-xl mx-auto px-4 pb-16">
        <div className="max-w-4xl mx-auto">
          <h3 className="text-xl font-semibold text-center">Feature overview</h3>
          <p className="mt-2 text-center text-gray-600 dark:text-gray-300">Super short — everything a creator needs, in one AI-powered studio.</p>

          <div className="mt-8 grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureItem number={1} title="Creator Login + YouTube Sync">Sign in with Google and import all your YouTube videos, metadata, and analytics automatically.</FeatureItem>
            <FeatureItem number={2} title="Automatic Transcription">Instant, high-quality transcripts (Gemini 2.5 Pro) with timestamps — no audio downloading required.</FeatureItem>
            <FeatureItem number={3} title="Creator DNA System">We analyze transcripts & comments to build your Creator Persona JSON (tone, pacing, hooks, phrasing).</FeatureItem>
            <FeatureItem number={4} title="Trend Intelligence Engine">Scans YouTube, Google Trends and Reddit to rank topic opportunities with our Niche Opportunity Score (NOS).</FeatureItem>
            <FeatureItem number={5} title="Smart Topic Generator">Combines DNA + trends + audience signals to suggest only high-fit video ideas you’d actually make.</FeatureItem>
            <FeatureItem number={6} title="Script Generation">Full, long-form scripts written in your voice — hooks, punchlines, story arc and CTAs included.</FeatureItem>
            <FeatureItem number={7} title="Timeline & B-Roll Planner">Breaks scripts into short segments with timestamped B-roll suggestions and a mini editing timeline.</FeatureItem>
            <FeatureItem number={8} title="Platform Metadata Generator">Optimized titles, descriptions, tags & hashtags for YouTube, Reels, and TikTok.</FeatureItem>
            <FeatureItem number={9} title="Script Library + Save System">Save, edit, favorite and organize scripts with quick access to metadata and timelines.</FeatureItem>
            <FeatureItem number={10} title="Fully Integrated Dashboard">All tools — Trends, DNA, Transcripts, Scripts, Metadata and Timelines — in one unified dashboard.</FeatureItem>
          </div>
        </div>
      </section>

      <section id="try-it" className="bg-gray-50 dark:bg-gray-900 py-12">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <p className="mt-3 text-gray-700 dark:text-gray-300">We built an AI engine that turns any creator into their own virtual creative team: we read your videos, build your Creator DNA, scan the web for trends, suggest the best topics, write scripts in your voice, and output B-roll timelines & platform metadata — all in one place, powered by Gemini and our DNA engine.</p>

          <div className="mt-6 flex justify-center gap-3">
            <a href="/signup" className="inline-flex items-center px-5 py-3 bg-indigo-600 text-white rounded-lg">Try it free</a>
            <a href="/demo" className="inline-flex items-center px-5 py-3 border border-gray-200 dark:border-gray-700 rounded-lg">Request demo</a>
          </div>
        </div>
      </section>
    </>
  );
}
