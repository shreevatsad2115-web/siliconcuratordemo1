/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp 
} from './firebase';
import { useAuthState } from 'react-firebase-hooks/auth';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MemoryStick as Memory, 
  Search, 
  MessageSquare, 
  User, 
  Menu, 
  ArrowRight, 
  ArrowLeft, 
  ShoppingCart, 
  ExternalLink, 
  Cpu, 
  Database, 
  Monitor, 
  HardDrive, 
  Camera, 
  Wifi, 
  Zap, 
  TrendingUp, 
  Info, 
  AlertTriangle, 
  Mic, 
  Paperclip, 
  Send, 
  Sparkles,
  LogOut,
  ChevronRight,
  LayoutGrid
} from 'lucide-react';
import { cn } from './lib/utils';
import { generateLaptopInsights, generateLaptopImage, chatWithCurator } from './services/geminiService';
import ReactMarkdown from 'react-markdown';

// --- Types ---
interface Laptop {
  id: string;
  name: string;
  price: number;
  specs: {
    cpu: string;
    ram: string;
    gpu: string;
    display: string;
    storage: string;
  };
  matchScore: number;
  verdict: string;
  advantages: string[];
  risks: string[];
  image?: string;
  edition?: string;
}

interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: any;
}

// --- Error Boundary ---
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-4">
            <AlertTriangle className="w-16 h-16 text-error mx-auto" />
            <h1 className="text-2xl font-headline font-bold">Something went wrong</h1>
            <p className="text-on-surface-variant">
              {this.state.error?.message || "An unexpected error occurred."}
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="gradient-button px-6 py-2 rounded-xl font-bold text-on-primary"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// --- Components ---

const Navbar = ({ user, onSignOut, currentTab, setTab, searchQuery, setSearchQuery }: { 
  user: any, 
  onSignOut: () => void, 
  currentTab: string, 
  setTab: (t: string) => void,
  searchQuery: string,
  setSearchQuery: (q: string) => void
}) => (
  <header className="w-full top-0 sticky z-50 bg-black/80 backdrop-blur-md border-b border-white/10 shadow-[0_0_32px_rgba(255,255,255,0.02)]">
    <div className="flex items-center justify-between px-6 py-4 w-full max-w-7xl mx-auto">
      <div className="flex items-center gap-3 cursor-pointer shrink-0" onClick={() => setTab('home')}>
        <Memory className="text-white w-8 h-8" />
        <span className="hidden sm:inline text-white font-headline font-bold tracking-tighter text-2xl">Silicon Curator</span>
      </div>
      
      <div className="flex-1 max-w-md mx-8 hidden lg:block">
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 group-focus-within:text-white transition-colors" />
          <input 
            type="text"
            placeholder="Search curator..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-full py-2 pl-10 pr-4 text-white text-sm focus:outline-none focus:border-white/30 transition-all"
          />
        </div>
      </div>

      <div className="hidden md:flex items-center gap-8">
        <nav className="flex gap-6">
          {['home', 'about', 'contact', 'search', 'chat', 'profile'].map((tab) => (
            <button
              key={tab}
              onClick={() => setTab(tab)}
              className={cn(
                "font-headline font-medium transition-colors capitalize text-sm",
                currentTab === tab ? "text-white" : "text-white/40 hover:text-white"
              )}
            >
              {tab}
            </button>
          ))}
        </nav>
        {user && (
          <button onClick={onSignOut} className="text-white/40 hover:text-error transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        )}
      </div>
      <button className="md:hidden text-white">
        <Menu />
      </button>
    </div>
  </header>
);

const BottomNav = ({ currentTab, setTab }: { currentTab: string, setTab: (t: string) => void }) => (
  <nav className="fixed bottom-0 w-full z-50 rounded-t-2xl bg-black/90 backdrop-blur-xl border-t border-white/10 shadow-2xl md:hidden">
    <div className="flex justify-around items-center px-4 pb-6 pt-2">
      {[
        { id: 'home', icon: <LayoutGrid className="w-6 h-6" />, label: 'Home' },
        { id: 'search', icon: <Search className="w-6 h-6" />, label: 'Search' },
        { id: 'chat', icon: <MessageSquare className="w-6 h-6" />, label: 'AI Chat' },
        { id: 'lab', icon: <Camera className="w-6 h-6" />, label: 'Lab' },
        { id: 'profile', icon: <User className="w-6 h-6" />, label: 'Profile' },
      ].map((item) => (
        <button
          key={item.id}
          onClick={() => setTab(item.id)}
          className={cn(
            "flex flex-col items-center justify-center px-4 py-2 transition-transform active:scale-90",
            currentTab === item.id ? "bg-white/10 text-white rounded-xl" : "text-white/40 hover:text-white"
          )}
        >
          {item.icon}
          <span className="font-body text-[10px] uppercase tracking-widest mt-1">{item.label}</span>
        </button>
      ))}
    </div>
  </nav>
);

const LabView = ({ 
  prompt, setPrompt, aspectRatio, setAspectRatio, generatedImage, isGenerating, onGenerate 
}: { 
  prompt: string, setPrompt: (p: string) => void, 
  aspectRatio: string, setAspectRatio: (a: any) => void, 
  generatedImage: string | null, isGenerating: boolean, onGenerate: () => void 
}) => (
  <div className="max-w-4xl mx-auto px-6 pt-12 pb-32 space-y-12">
    <div className="space-y-4">
      <h2 className="text-4xl font-display font-medium tracking-tight text-slate-100">Image Lab</h2>
      <p className="text-slate-400 font-body max-w-2xl">
        Experiment with different laptop designs and aspect ratios. Our AI will generate a high-fidelity visualization based on your prompt.
      </p>
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <div className="space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-mono uppercase tracking-widest text-white/40">Design Prompt</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your dream laptop (e.g., 'A carbon fiber workstation with dual screens and RGB accents')"
            className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-white/30 transition-colors resize-none"
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-mono uppercase tracking-widest text-white/40">Aspect Ratio</label>
          <div className="grid grid-cols-3 gap-2">
            {["1:1", "3:4", "4:3", "9:16", "16:9"].map((ratio) => (
              <button
                key={ratio}
                onClick={() => setAspectRatio(ratio)}
                className={cn(
                  "py-2 rounded-xl border transition-all font-mono text-xs",
                  aspectRatio === ratio 
                    ? "bg-white/10 border-white text-white" 
                    : "bg-white/5 border-white/10 text-white/40 hover:border-white/30"
                )}
              >
                {ratio}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onGenerate}
          disabled={isGenerating || !prompt.trim()}
          className="w-full py-4 rounded-2xl bg-white hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed text-black font-display font-medium transition-all shadow-lg flex items-center justify-center gap-2"
        >
          {isGenerating ? <Sparkles className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
          {isGenerating ? "Generating..." : "Generate Visualization"}
        </button>
      </div>

      <div className="relative aspect-square lg:aspect-auto lg:h-full min-h-[400px] bg-black rounded-3xl border border-white/10 overflow-hidden flex items-center justify-center">
        {generatedImage ? (
          <img 
            src={generatedImage} 
            alt="Generated Laptop" 
            className="w-full h-full object-contain"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="text-center space-y-4 px-8">
            <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto">
              <Camera className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/40 font-body text-sm">Your generated visualization will appear here.</p>
          </div>
        )}
        {isGenerating && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center">
            <div className="text-center space-y-4">
              <Sparkles className="w-12 h-12 text-white animate-pulse mx-auto" />
              <p className="text-white font-mono text-xs uppercase tracking-widest">Synthesizing Pixels...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  </div>
);

const AboutView = () => (
  <div className="max-w-4xl mx-auto px-6 pt-12 pb-32 space-y-12">
    <div className="space-y-4">
      <h2 className="text-4xl font-display font-medium tracking-tight text-slate-100">About Silicon Curator</h2>
      <p className="text-slate-400 font-body text-lg leading-relaxed">
        Silicon Curator is an advanced AI-driven platform designed to help professionals and enthusiasts find their perfect computing command center. By leveraging the latest in machine learning and real-time benchmark data, we decode the complexities of modern hardware into personalized recommendations.
      </p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-4">
        <Cpu className="w-10 h-10 text-white" />
        <h3 className="text-xl font-headline font-bold text-white">Neural Intelligence</h3>
        <p className="text-white/60 text-sm font-body">Our curator uses Gemini 3.1 Pro to analyze thousands of data points across the web, ensuring you get the most up-to-date insights.</p>
      </div>
      <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-4">
        <Zap className="w-10 h-10 text-white" />
        <h3 className="text-xl font-headline font-bold text-white">Real-time Benchmarks</h3>
        <p className="text-white/60 text-sm font-body">We integrate live search data to verify pricing and availability, so you never miss a deal on your ideal machine.</p>
      </div>
    </div>
  </div>
);

const ContactView = () => (
  <div className="max-w-4xl mx-auto px-6 pt-12 pb-32 space-y-12">
    <div className="space-y-4">
      <h2 className="text-4xl font-display font-medium tracking-tight text-slate-100">Contact Us</h2>
      <p className="text-slate-400 font-body text-lg">
        Have questions or feedback? Our team is here to help you navigate the silicon landscape.
      </p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
      <div className="space-y-8">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <Send className="w-6 h-6 text-white" />
          </div>
          <div>
            <h4 className="text-white font-headline font-bold">Email Support</h4>
            <p className="text-slate-400 text-sm font-body">support@siliconcurator.ai</p>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <MessageSquare className="w-6 h-6 text-white" />
          </div>
          <div>
            <h4 className="text-white font-headline font-bold">Community Discord</h4>
            <p className="text-slate-400 text-sm font-body">Join our expert community</p>
          </div>
        </div>
      </div>
      <div className="bg-white/5 p-8 rounded-3xl border border-white/10 space-y-6">
        <div className="space-y-2">
          <label className="text-xs font-mono uppercase tracking-widest text-white/40">Message</label>
          <textarea 
            placeholder="How can we help?"
            className="w-full h-32 bg-black border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-white/30 transition-colors resize-none"
          />
        </div>
        <button className="w-full py-4 rounded-2xl bg-white hover:bg-white/90 text-black font-display font-medium transition-all">
          Send Message
        </button>
      </div>
    </div>
  </div>
);

const Footer = () => (
  <footer className="w-full bg-black border-t border-white/10 py-12 mt-auto">
    <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-8">
      <div className="flex items-center gap-3">
        <Memory className="text-white w-6 h-6" />
        <span className="text-white font-headline font-bold tracking-tighter text-xl">Silicon Curator</span>
      </div>
      <div className="text-white/40 font-body text-sm">
        © {new Date().getFullYear()} Silicon Curator. All rights reserved.
      </div>
      <div className="flex gap-8">
        <a href="#" className="text-white/40 hover:text-white transition-colors text-sm font-body">Terms of Service</a>
        <a href="#" className="text-white/40 hover:text-white transition-colors text-sm font-body">Privacy Policy</a>
      </div>
    </div>
  </footer>
);

// --- Main App ---

export default function App() {
  const [user, loading, error] = useAuthState(auth);
  const [currentTab, setCurrentTab] = useState('home');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [selectedLaptop, setSelectedLaptop] = useState<Laptop | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imagePrompt, setImagePrompt] = useState("");
  const [imageAspectRatio, setImageAspectRatio] = useState<"1:1" | "3:4" | "4:3" | "9:16" | "16:9">("16:9");
  const [recommendations, setRecommendations] = useState<Laptop[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) {
      // Sync user to Firestore
      const userRef = doc(db, 'users', user.uid);
      setDoc(userRef, {
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        role: 'user',
        createdAt: serverTimestamp(),
      }, { merge: true });

      // Listen for chat messages
      const q = query(collection(db, 'users', user.uid, 'chats'), orderBy('timestamp', 'asc'));
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const msgs = snapshot.docs.map(doc => doc.data() as Message);
        setChatMessages(msgs);
      });
      return () => unsubscribe();
    }
  }, [user]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error("Sign in error:", err);
    }
  };

  const handleSignOut = () => signOut(auth);

  const startFinding = async () => {
    if (!user) {
      handleSignIn();
      return;
    }
    setIsSearching(true);
    setCurrentTab('search');
    try {
      const insights = await generateLaptopInsights("Full-Stack Developer", 150000);
      const laptopsWithImages = await Promise.all(insights.map(async (l: any) => {
        const img = await generateLaptopImage(l.name);
        return { ...l, id: Math.random().toString(36).substr(2, 9), image: img };
      }));
      setRecommendations(laptopsWithImages);
    } catch (err) {
      console.error("Search error:", err);
    } finally {
      setIsSearching(false);
    }
  };

  const sendMessage = async () => {
    if (!chatInput.trim() || !user) return;
    const userMsg: Message = {
      role: 'user',
      content: chatInput,
      timestamp: serverTimestamp()
    };
    setChatInput('');
    await addDoc(collection(db, 'users', user.uid, 'chats'), userMsg);

    setIsTyping(true);
    try {
      const response = await chatWithCurator([...chatMessages, userMsg]);
      const modelMsg: Message = {
        role: 'model',
        content: response,
        timestamp: serverTimestamp()
      };
      await addDoc(collection(db, 'users', user.uid, 'chats'), modelMsg);
    } catch (err) {
      console.error("Chat error:", err);
    } finally {
      setIsTyping(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center"><Sparkles className="w-12 h-12 text-primary animate-pulse" /></div>;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar 
          user={user} 
          onSignOut={handleSignOut} 
          currentTab={currentTab} 
          setTab={setCurrentTab} 
          searchQuery={globalSearchQuery}
          setSearchQuery={setGlobalSearchQuery}
        />
        
        <main className="flex-1 relative overflow-hidden">
          <AnimatePresence mode="wait">
            {currentTab === 'home' && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-7xl mx-auto px-6 pt-12 pb-32"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                  <div className="lg:col-span-7 space-y-8">
                    <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 ai-shimmer">
                      <Sparkles className="w-4 h-4 text-white mr-2" />
                      <span className="text-white text-[10px] font-bold tracking-widest uppercase font-label">Neural Engine v4.0 Active</span>
                    </div>
                    <h1 className="font-headline text-5xl md:text-7xl font-bold tracking-tight text-on-surface leading-[1.1]">
                      Find Your <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60">Perfect</span> Laptop
                    </h1>
                    <p className="text-lg md:text-xl text-on-surface-variant max-w-xl leading-relaxed font-body">
                      Harness the power of the Silicon Curator's machine learning model to decode thousands of specs and benchmarks into your ideal creative command center.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 pt-4">
                      <button 
                        onClick={startFinding}
                        className="gradient-button text-black font-headline font-bold px-8 py-4 rounded-xl text-lg shadow-2xl shadow-white/10 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2"
                      >
                        Start Finding <ArrowRight className="w-5 h-5" />
                      </button>
                      <button 
                        onClick={() => setCurrentTab('lab')}
                        className="border border-outline-variant/40 hover:bg-surface-container-high text-on-surface font-headline font-bold px-8 py-4 rounded-xl text-lg transition-all flex items-center justify-center gap-2"
                      >
                        <Camera className="w-5 h-5" />
                        Design Lab
                      </button>
                    </div>
                    <div className="pt-12 grid grid-cols-3 gap-8">
                      <div>
                        <div className="text-3xl font-headline font-bold text-white">12k+</div>
                        <div className="text-[10px] uppercase tracking-widest text-slate-500 font-label mt-1">Benchmarks</div>
                      </div>
                      <div>
                        <div className="text-3xl font-headline font-bold text-white">99.8%</div>
                        <div className="text-[10px] uppercase tracking-widest text-slate-500 font-label mt-1">Match Rate</div>
                      </div>
                      <div>
                        <div className="text-3xl font-headline font-bold text-white/60">24/7</div>
                        <div className="text-[10px] uppercase tracking-widest text-slate-500 font-label mt-1">AI Concierge</div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 relative">
                    <div className="glass-morphism ai-shimmer p-8 rounded-[2rem] shadow-2xl relative z-10">
                      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center shadow-[0_0_32px_rgba(255,255,255,0.2)] border-4 border-background">
                        <span className="text-black font-headline text-2xl font-bold">98%</span>
                        <span className="text-black/80 text-[10px] font-label uppercase font-bold">AI Match</span>
                      </div>
                      <div className="mb-6 overflow-hidden rounded-2xl">
                        <img 
                          src="https://picsum.photos/seed/laptop/800/600" 
                          alt="Zenith Pro" 
                          className="w-full aspect-[4/3] object-cover hover:scale-105 transition-transform duration-700"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="space-y-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-headline text-2xl font-bold text-white">Zenith Pro 16"</h3>
                            <p className="text-on-surface-variant text-sm font-body">Optimized for: Creative Suite & 3D Rendering</p>
                          </div>
                          <span className="bg-white text-black px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider self-start">Editor's Pick</span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div className="bg-surface-container-low p-3 rounded-xl">
                            <span className="text-slate-500 text-[10px] uppercase font-label block mb-1">Processor</span>
                            <span className="text-on-surface font-headline font-bold text-sm">Ultra 9 Gen 2</span>
                          </div>
                          <div className="bg-surface-container-low p-3 rounded-xl">
                            <span className="text-slate-500 text-[10px] uppercase font-label block mb-1">Memory</span>
                            <span className="text-on-surface font-headline font-bold text-sm">64GB LPDDR5X</span>
                          </div>
                        </div>
                        <div className="pt-4 border-t border-outline-variant/20 flex items-center justify-between">
                          <span className="font-headline text-2xl font-bold text-white">₹2,09,999</span>
                          <button className="bg-surface-container-highest hover:bg-surface-bright text-white px-6 py-2 rounded-full font-headline font-bold text-sm transition-colors flex items-center gap-2">
                            Details <ExternalLink className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="absolute -bottom-10 -left-10 w-full h-full border border-white/20 rounded-[2rem] -z-10 translate-x-4 translate-y-4"></div>
                  </div>
                </div>

                <section className="mt-32">
                  <div className="bg-surface-container-low rounded-[2.5rem] p-12 overflow-hidden relative">
                    <div className="absolute top-0 right-0 w-1/3 h-full bg-gradient-to-l from-white/5 to-transparent pointer-events-none"></div>
                    <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
                      <div className="md:w-1/2 space-y-4 text-center md:text-left">
                        <h2 className="font-headline text-4xl font-bold">Unsure where to start?</h2>
                        <p className="text-on-surface-variant text-lg">Talk to our AI Curator about your workflow and get a personalized selection in seconds.</p>
                      </div>
                      <div className="md:w-1/3 flex justify-center md:justify-end">
                        <button 
                          onClick={() => setCurrentTab('chat')}
                          className="bg-white text-black p-8 rounded-full shadow-[0_0_40px_rgba(255,255,255,0.2)] hover:scale-110 active:scale-90 transition-transform"
                        >
                          <MessageSquare className="w-8 h-8 fill-current" />
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              </motion.div>
            )}

            {currentTab === 'search' && (
              <motion.div
                key="search"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="max-w-7xl mx-auto px-6 pt-8 pb-32"
              >
                <section className="mb-12">
                  <div className="ai-shimmer rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-8">
                    <div className="max-w-xl">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white border border-white/20 mb-4">
                        <Sparkles className="w-3 h-3 fill-current" />
                        <span className="text-[10px] font-bold tracking-widest uppercase">Personalized Recommendation</span>
                      </div>
                      <h2 className="font-headline text-4xl font-bold tracking-tight mb-4 leading-tight">Finding the <span className="text-white">perfect logic</span> for your workflow.</h2>
                      <p className="text-on-surface-variant text-lg max-w-md">Based on your activity as a Full-Stack Developer, I've curated these high-performance systems for you.</p>
                    </div>
                    <div className="relative w-full md:w-auto flex justify-center">
                      <div className="absolute inset-0 bg-white/10 blur-3xl rounded-full"></div>
                      <img 
                        src="https://picsum.photos/seed/laptop-hero/400/300" 
                        alt="Hero Laptop" 
                        className="relative z-10 w-64 h-auto transform -rotate-12 drop-shadow-2xl"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  </div>
                </section>

                <section className="mb-8 overflow-x-auto no-scrollbar">
                  <div className="flex gap-3 pb-2">
                    {['All Systems', 'Gaming', 'Coding', 'Ultraportable', 'Under 80k', 'Workstations'].map((filter, i) => (
                      <button
                        key={filter}
                        className={cn(
                          "px-6 py-2 rounded-full font-medium text-sm transition-all whitespace-nowrap",
                          i === 0 ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface-variant hover:text-on-surface border border-outline-variant/20"
                        )}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </section>

                {isSearching ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-4">
                    <Sparkles className="w-12 h-12 text-white animate-spin" />
                    <p className="text-on-surface-variant font-headline animate-pulse">Curating your perfect setup...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {recommendations.filter(laptop => 
                      laptop.name.toLowerCase().includes(globalSearchQuery.toLowerCase()) ||
                      laptop.verdict.toLowerCase().includes(globalSearchQuery.toLowerCase())
                    ).map((laptop) => (
                      <div 
                        key={laptop.id} 
                        className="group relative bg-surface-container-low rounded-[2rem] p-6 transition-all hover:bg-surface-container-high cursor-pointer"
                        onClick={() => {
                          setSelectedLaptop(laptop);
                          setCurrentTab('details');
                        }}
                      >
                        <div className="absolute top-6 right-6 z-20">
                          <div className="bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/20 flex flex-col items-center">
                            <span className="text-[10px] font-bold text-black uppercase tracking-tighter">AI Match</span>
                            <span className="font-headline font-bold text-lg text-black leading-none">{laptop.matchScore}%</span>
                          </div>
                        </div>
                        <div className="mb-8 relative h-48 flex items-center justify-center">
                          <img 
                            src={laptop.image || "https://picsum.photos/seed/laptop-card/400/300"} 
                            alt={laptop.name} 
                            className="w-56 h-auto transform group-hover:scale-110 transition-transform duration-500 drop-shadow-xl"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-headline text-2xl font-bold tracking-tight text-white">{laptop.name}</h3>
                              <p className="text-on-surface-variant text-sm">{laptop.edition || "Standard Edition"}</p>
                            </div>
                            <p className="font-headline font-medium text-xl text-white">₹{laptop.price.toLocaleString()}</p>
                          </div>
                          <div className="grid grid-cols-3 gap-2 py-4">
                            <div className="bg-surface-container-highest/50 p-2 rounded-xl border border-outline-variant/10 text-center">
                              <span className="block text-[10px] uppercase text-slate-500 font-bold mb-1">CPU</span>
                              <span className="text-[10px] font-medium truncate">{laptop.specs.cpu}</span>
                            </div>
                            <div className="bg-surface-container-highest/50 p-2 rounded-xl border border-outline-variant/10 text-center">
                              <span className="block text-[10px] uppercase text-slate-500 font-bold mb-1">RAM</span>
                              <span className="text-[10px] font-medium truncate">{laptop.specs.ram}</span>
                            </div>
                            <div className="bg-surface-container-highest/50 p-2 rounded-xl border border-outline-variant/10 text-center">
                              <span className="block text-[10px] uppercase text-slate-500 font-bold mb-1">GPU</span>
                              <span className="text-[10px] font-medium truncate">{laptop.specs.gpu}</span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button className="flex-1 py-3 gradient-button text-black font-bold rounded-xl active:scale-95 transition-all text-sm">View Details</button>
                            <button className="px-4 py-3 bg-surface-container-highest text-on-surface rounded-xl border border-outline-variant/20 active:scale-95 transition-all flex items-center justify-center">
                              <TrendingUp className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="bg-surface-container-low rounded-[2rem] p-6 flex flex-col justify-between border border-white/10">
                      <div>
                        <Sparkles className="text-white w-10 h-10 mb-4" />
                        <h3 className="font-headline text-2xl font-bold text-white mb-2">Can't decide?</h3>
                        <p className="text-on-surface-variant text-sm mb-6">Let the Curator analyze your specific software stack and suggest the optimal thermal performance profile.</p>
                      </div>
                      <button 
                        onClick={() => setCurrentTab('chat')}
                        className="w-full py-4 bg-white text-black font-bold rounded-2xl flex items-center justify-center gap-2 hover:bg-white/90 transition-colors active:scale-95"
                      >
                        <MessageSquare className="w-4 h-4" />
                        Start AI Chat
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {currentTab === 'details' && selectedLaptop && (
              <motion.div
                key="details"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-7xl mx-auto px-6 py-12 pb-32"
              >
                <nav 
                  onClick={() => setCurrentTab('search')}
                  className="mb-12 flex items-center gap-2 text-on-surface-variant cursor-pointer hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="font-label text-[10px] uppercase tracking-widest">Back to Recommendations</span>
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                  <div className="lg:col-span-7 relative group">
                    <div className="absolute -top-12 -left-12 w-64 h-64 bg-white/5 blur-[100px] rounded-full pointer-events-none"></div>
                    <div className="relative rounded-3xl overflow-hidden bg-surface-container-low border border-outline-variant/30">
                      <img 
                        src={selectedLaptop.image || "https://picsum.photos/seed/laptop-detail/800/600"} 
                        alt={selectedLaptop.name} 
                        className="w-full h-auto object-cover transform transition-transform duration-700 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="absolute -bottom-6 right-6 glass-morphism p-6 rounded-2xl shadow-2xl border border-outline-variant/20 flex gap-8">
                      <div className="text-center">
                        <p className="text-[10px] uppercase tracking-tighter text-white/60">Weight</p>
                        <p className="font-headline font-bold text-xl">1.2kg</p>
                      </div>
                      <div className="w-px h-10 bg-outline-variant/30"></div>
                      <div className="text-center">
                        <p className="text-[10px] uppercase tracking-tighter text-white/60">Battery</p>
                        <p className="font-headline font-bold text-xl">22h</p>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5 flex flex-col gap-8">
                    <div>
                      <span className="bg-white/10 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-4 inline-block">AI Optimized</span>
                      <h2 className="font-headline text-5xl font-extrabold tracking-tighter text-on-surface mb-2 leading-none">
                        {selectedLaptop.name.split(' ').slice(0, 2).join(' ')} <br/>
                        <span className="text-white">{selectedLaptop.name.split(' ').slice(2).join(' ')}</span>
                      </h2>
                      <p className="text-white/60 font-body leading-relaxed max-w-sm">{selectedLaptop.verdict}</p>
                    </div>
                    <div className="flex items-baseline gap-4">
                      <span className="font-headline text-4xl font-bold">₹{selectedLaptop.price.toLocaleString()}</span>
                      <span className="text-white/20 line-through text-xl">₹{(selectedLaptop.price * 1.15).toLocaleString()}</span>
                    </div>
                    <div className="flex flex-col gap-4">
                      <button className="gradient-button text-black font-headline font-bold text-lg py-5 px-8 rounded-xl shadow-[0_0_24px_rgba(255,255,255,0.1)] hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3">
                        <span>Buy Now</span>
                        <ShoppingCart className="w-5 h-5" />
                      </button>
                      <button className="border border-outline-variant/40 text-on-surface font-headline font-bold py-5 px-8 rounded-xl hover:bg-surface-container-high transition-colors">
                        Configure Specs
                      </button>
                    </div>
                    <div className="p-6 bg-surface-container-low rounded-2xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-2">
                        <Sparkles className="text-white/5 w-16 h-16" />
                      </div>
                      <h4 className="font-headline font-bold text-white mb-3 flex items-center gap-2">
                        <Info className="w-4 h-4" />
                        The Curator's Verdict
                      </h4>
                      <p className="text-on-surface-variant text-sm leading-relaxed italic">
                        "{selectedLaptop.verdict}"
                      </p>
                    </div>
                  </div>
                </div>

                <section className="mt-24">
                  <h3 className="font-headline text-3xl font-bold mb-8">AI Intelligence Brief</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="md:col-span-2 glass-morphism p-8 rounded-3xl border border-white/10">
                      <div className="flex items-center gap-3 mb-6">
                        <TrendingUp className="text-white w-6 h-6" />
                        <h4 className="font-headline text-xl font-bold text-white">Strategic Advantages</h4>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        {selectedLaptop.advantages.map((adv, i) => (
                          <div key={i} className="flex flex-col gap-2">
                            <span className="font-bold text-on-surface">{adv.split(':')[0]}</span>
                            <p className="text-sm text-on-surface-variant">{adv.split(':')[1] || adv}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-surface-container-highest p-8 rounded-3xl">
                      <div className="flex items-center gap-3 mb-6">
                        <Info className="text-white/40 w-6 h-6" />
                        <h4 className="font-headline text-xl font-bold text-white/40">Risk Assessment</h4>
                      </div>
                      <ul className="space-y-6">
                        {selectedLaptop.risks.map((risk, i) => (
                          <li key={i} className="flex gap-4">
                            <AlertTriangle className="text-error shrink-0 w-5 h-5" />
                            <p className="text-sm text-on-surface-variant">{risk}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </section>

                <section className="mt-24">
                  <div className="flex justify-between items-end mb-12 border-b border-outline-variant/20 pb-4">
                    <h3 className="font-headline text-3xl font-bold">Technical Blueprint</h3>
                    <span className="text-white/40 font-label text-[10px] tracking-[0.2em] uppercase">Architecture v2.04</span>
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-12 gap-x-8">
                    {[
                      { label: 'Processor', value: selectedLaptop.specs.cpu, detail: '12-core CPU, 30-core GPU' },
                      { label: 'Memory', value: selectedLaptop.specs.ram, detail: '8533 MT/s Frequency' },
                      { label: 'Storage', value: selectedLaptop.specs.storage, detail: '10,000 MB/s Read Speed' },
                      { label: 'Display', value: selectedLaptop.specs.display, detail: '1600 nits Peak Brightness' },
                      { label: 'Webcam', value: '1080p AI Sensory', detail: 'Auto-framing enabled' },
                      { label: 'Ports', value: '3x Thunderbolt 5', detail: 'SDXC, HDMI 2.1, MagSafe' },
                      { label: 'Wireless', value: 'Wi-Fi 7 / BT 5.4', detail: 'Ultra-wideband support' },
                      { label: 'OS', value: 'PulseOS 14', detail: 'Native Curator Integration' },
                    ].map((spec, i) => (
                      <div key={i}>
                        <p className="text-white/40 text-[10px] uppercase tracking-widest mb-1">{spec.label}</p>
                        <p className="font-headline text-xl font-medium">{spec.value}</p>
                        <p className="text-[10px] text-white/60 mt-2">{spec.detail}</p>
                      </div>
                    ))}
                  </div>
                </section>
              </motion.div>
            )}

            {currentTab === 'chat' && (
              <motion.div
                key="chat"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col h-[calc(100vh-80px)] max-w-4xl mx-auto w-full"
              >
                <div className="flex-1 overflow-y-auto px-4 py-8 space-y-12 no-scrollbar pb-40">
                  {chatMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-full text-center space-y-6 opacity-50">
                      <MessageSquare className="w-16 h-16" />
                      <div>
                        <h3 className="text-xl font-headline font-bold">Start a conversation</h3>
                        <p className="text-sm">Ask about specs, benchmarks, or comparisons.</p>
                      </div>
                    </div>
                  )}
                  {chatMessages.map((msg, i) => (
                    <div 
                      key={i}
                      className={cn(
                        "flex flex-col space-y-2",
                        msg.role === 'user' ? "items-end" : "items-start"
                      )}
                    >
                      {msg.role === 'model' && (
                        <div className="flex items-center gap-3 mb-1">
                          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shadow-[0_0_12px_rgba(255,255,255,0.2)]">
                            <Sparkles className="w-5 h-5 text-black fill-current" />
                          </div>
                          <span className="font-headline font-bold text-xs tracking-wide text-white uppercase">Silicon AI</span>
                        </div>
                      )}
                      <div className={cn(
                        "max-w-[85%] px-6 py-4 rounded-3xl shadow-sm border border-outline-variant/10",
                        msg.role === 'user' ? "bg-surface-container-high rounded-tr-none" : "glass-morphism rounded-tl-none border-white/10"
                      )}>
                        <div className="prose prose-invert prose-sm max-w-none">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                      <span className="text-[8px] font-label uppercase tracking-widest text-white/40 px-2">
                        {msg.timestamp?.toDate ? msg.timestamp.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                      </span>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex items-center gap-2 text-white animate-pulse">
                      <Sparkles className="w-4 h-4" />
                      <span className="text-xs font-label uppercase tracking-widest">Curator is thinking...</span>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="fixed bottom-0 left-0 w-full z-40 bg-gradient-to-t from-background via-background to-transparent pt-12">
                  <div className="max-w-4xl mx-auto px-4 pb-8">
                    <div className="relative group">
                      <div className="absolute -inset-0.5 bg-gradient-to-r from-white/20 to-white/10 rounded-full blur opacity-30 group-focus-within:opacity-100 transition duration-500"></div>
                      <div className="relative flex items-center bg-surface-container-high rounded-full border border-outline-variant/20 px-6 py-2 shadow-2xl">
                        <button className="p-2 text-white/40 hover:text-white transition-colors">
                          <Paperclip className="w-5 h-5" />
                        </button>
                        <input 
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                          className="flex-1 bg-transparent border-none focus:ring-0 text-on-surface placeholder:text-white/20 px-4 py-3 font-body" 
                          placeholder="Ask the Curator about specs, pricing, or comparisons..." 
                          type="text"
                        />
                        <div className="flex items-center gap-2">
                          <button className="p-2 text-white/40 hover:text-white transition-colors">
                            <Mic className="w-5 h-5" />
                          </button>
                          <button 
                            onClick={sendMessage}
                            disabled={!chatInput.trim()}
                            className="h-10 w-10 flex items-center justify-center bg-white rounded-full text-black shadow-lg hover:scale-105 active:scale-90 transition-all disabled:opacity-50"
                          >
                            <Send className="w-5 h-5 fill-current" />
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-center gap-2 mt-4 overflow-x-auto no-scrollbar pb-2">
                      {['Compare with XPS 13', '16GB RAM Options', 'Gaming Under 70k'].map((chip) => (
                        <button 
                          key={chip}
                          onClick={() => setChatInput(chip)}
                          className="whitespace-nowrap px-4 py-1.5 rounded-full bg-surface-container-low border border-outline-variant/30 text-[10px] font-label text-on-surface-variant hover:border-white/50 transition-colors uppercase tracking-wider"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {currentTab === 'lab' && (
              <motion.div
                key="lab"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <LabView 
                  prompt={imagePrompt}
                  setPrompt={setImagePrompt}
                  aspectRatio={imageAspectRatio}
                  setAspectRatio={setImageAspectRatio}
                  generatedImage={generatedImage}
                  isGenerating={isGeneratingImage}
                  onGenerate={async () => {
                    setIsGeneratingImage(true);
                    try {
                      const img = await generateLaptopImage(imagePrompt, imageAspectRatio);
                      setGeneratedImage(img);
                    } catch (err) {
                      console.error(err);
                    } finally {
                      setIsGeneratingImage(false);
                    }
                  }}
                />
              </motion.div>
            )}

            {currentTab === 'about' && (
              <motion.div
                key="about"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <AboutView />
              </motion.div>
            )}

            {currentTab === 'contact' && (
              <motion.div
                key="contact"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <ContactView />
              </motion.div>
            )}

            {currentTab === 'profile' && user && (
              <motion.div
                key="profile"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <ProfileView user={user} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <Footer />
        <BottomNav currentTab={currentTab} setTab={setCurrentTab} />
      </div>
    </ErrorBoundary>
  );
}

const ProfileView = ({ user }: { user: any }) => (
  <div className="max-w-4xl mx-auto px-6 pt-12 pb-32 space-y-12">
    <div className="flex items-center gap-6">
      <img src={user.photoURL} alt={user.displayName} className="w-24 h-24 rounded-full border-4 border-white/10 shadow-2xl" />
      <div>
        <h2 className="text-4xl font-display font-medium tracking-tight text-white">{user.displayName}</h2>
        <p className="text-white/40 font-body">{user.email}</p>
      </div>
    </div>
    
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-4">
        <TrendingUp className="w-10 h-10 text-white" />
        <h3 className="text-xl font-headline font-bold text-white">Workflow Preferences</h3>
        <p className="text-white/60 text-sm font-body">Optimized for: Full-Stack Development</p>
        <p className="text-white/60 text-sm font-body">Budget: ₹1,50,000</p>
        <button className="text-white text-sm font-bold hover:underline">Edit Preferences</button>
      </div>
      <div className="p-8 rounded-3xl bg-white/5 border border-white/10 space-y-4">
        <ShoppingCart className="w-10 h-10 text-white" />
        <h3 className="text-xl font-headline font-bold text-white">Saved Laptops</h3>
        <p className="text-white/60 text-sm font-body">You haven't saved any laptops yet.</p>
        <button className="text-white text-sm font-bold hover:underline">Browse Recommendations</button>
      </div>
    </div>
  </div>
);


