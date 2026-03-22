import { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from "motion/react";
import { 
  Camera, 
  Layout, 
  Newspaper, 
  Share2, 
  Sparkles, 
  Loader2, 
  Image as ImageIcon,
  ArrowRight,
  Maximize2
} from "lucide-react";

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

type Medium = 'billboard' | 'newspaper' | 'social';

interface BrandShot {
  id: Medium;
  title: string;
  icon: any;
  imageUrl: string | null;
  loading: boolean;
}

export default function App() {
  const [productDescription, setProductDescription] = useState('');
  const [masterImage, setMasterImage] = useState<string | null>(null);
  const [isGeneratingMaster, setIsGeneratingMaster] = useState(false);
  const [shots, setShots] = useState<BrandShot[]>([
    { id: 'billboard', title: 'Billboard', icon: Layout, imageUrl: null, loading: false },
    { id: 'newspaper', title: 'Newspaper', icon: Newspaper, imageUrl: null, loading: false },
    { id: 'social', title: 'Social Post', icon: Share2, imageUrl: null, loading: false },
  ]);

  const generateMaster = async () => {
    if (!productDescription) return;
    setIsGeneratingMaster(true);
    setMasterImage(null);
    setShots(prev => prev.map(s => ({ ...s, imageUrl: null })));

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { text: `A professional, high-end product shot of ${productDescription}. Clean, neutral studio background. Sharp focus, cinematic lighting. NO PEOPLE. NO HUMANS. Just the product.` }
          ]
        }
      });

      let base64 = '';
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          base64 = part.inlineData.data;
          break;
        }
      }

      if (base64) {
        const url = `data:image/png;base64,${base64}`;
        setMasterImage(url);
        // Automatically start generating the mediums
        generateMediums(base64);
      }
    } catch (error) {
      console.error("Error generating master image:", error);
    } finally {
      setIsGeneratingMaster(false);
    }
  };

  const generateMediums = async (masterBase64: string) => {
    const mediumPrompts: Record<Medium, string> = {
      billboard: "A massive outdoor billboard in a bustling city square at dusk. The billboard prominently features the exact product from the reference image. Bold, modern typography. NO PEOPLE. Cinematic urban atmosphere.",
      newspaper: "A full-page black and white newspaper advertisement. Elegant, classic layout with the product from the reference image as the centerpiece. NO PEOPLE. High contrast, vintage newspaper texture.",
      social: "A high-quality social media lifestyle shot of the product from the reference image. Vibrant colors, modern minimal aesthetic. NO PEOPLE. Shallow depth of field, natural lighting."
    };

    const updateShot = (id: Medium, data: Partial<BrandShot>) => {
      setShots(prev => prev.map(s => s.id === id ? { ...s, ...data } : s));
    };

    // Generate each medium in parallel
    await Promise.all(shots.map(async (shot) => {
      updateShot(shot.id, { loading: true });
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash-image',
          contents: {
            parts: [
              {
                inlineData: {
                  data: masterBase64,
                  mimeType: 'image/png'
                }
              },
              { text: `${mediumPrompts[shot.id]} Maintain strict product consistency with the reference image. ABSOLUTELY NO PEOPLE OR HUMANS.` }
            ]
          }
        });

        let base64 = '';
        for (const part of response.candidates?.[0]?.content?.parts || []) {
          if (part.inlineData) {
            base64 = part.inlineData.data;
            break;
          }
        }

        if (base64) {
          updateShot(shot.id, { imageUrl: `data:image/png;base64,${base64}`, loading: false });
        }
      } catch (error) {
        console.error(`Error generating ${shot.id}:`, error);
        updateShot(shot.id, { loading: false });
      }
    }));
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/10 py-6 px-8 flex justify-between items-center sticky top-0 bg-[#0a0a0a]/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
            <Sparkles className="text-black w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight uppercase italic font-serif">Brand Builder</h1>
        </div>
        <div className="text-xs font-mono text-white/40 uppercase tracking-widest">
          Nano-Banana Powered
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-8 space-y-12">
        {/* Input Section */}
        <section className="grid lg:grid-cols-2 gap-12 items-start">
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-4xl font-light leading-tight">
                Imagine your product <br />
                <span className="italic font-serif text-emerald-400">everywhere.</span>
              </h2>
              <p className="text-white/60 max-w-md">
                Describe your product in detail. We'll generate a master visual identity and project it across various advertising mediums.
              </p>
            </div>

            <div className="relative group">
              <textarea
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                placeholder="e.g. A sleek, matte black electric toothbrush with minimalist copper accents..."
                className="w-full h-40 bg-white/5 border border-white/10 rounded-2xl p-6 text-lg focus:outline-none focus:border-emerald-500/50 transition-all resize-none placeholder:text-white/20"
              />
              <button
                onClick={generateMaster}
                disabled={isGeneratingMaster || !productDescription}
                className="absolute bottom-4 right-4 bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/10 disabled:text-white/20 text-black px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95"
              >
                {isGeneratingMaster ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Build Brand <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Master Image Display */}
          <div className="aspect-square bg-white/5 rounded-3xl border border-white/10 overflow-hidden relative group">
            <AnimatePresence mode="wait">
              {masterImage ? (
                <motion.div
                  initial={{ opacity: 0, scale: 1.1 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-full h-full"
                >
                  <img
                    src={masterImage}
                    alt="Master Product"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-8">
                    <div>
                      <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest">Master Identity</span>
                      <h3 className="text-xl font-medium">Core Visual Asset</h3>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/20 gap-4">
                  {isGeneratingMaster ? (
                    <div className="flex flex-col items-center gap-4">
                      <Loader2 className="w-12 h-12 animate-spin text-emerald-500" />
                      <p className="text-sm font-mono animate-pulse">Establishing Identity...</p>
                    </div>
                  ) : (
                    <>
                      <ImageIcon className="w-16 h-16 stroke-1" />
                      <p className="text-sm uppercase tracking-widest font-mono">Awaiting Description</p>
                    </>
                  )}
                </div>
              )}
            </AnimatePresence>
          </div>
        </section>

        {/* Mediums Section */}
        <section className="space-y-8">
          <div className="flex items-center gap-4">
            <div className="h-px flex-1 bg-white/10" />
            <h2 className="text-xs font-mono text-white/40 uppercase tracking-[0.3em]">Campaign Rollout</h2>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {shots.map((shot) => (
              <div key={shot.id} className="space-y-4 group">
                <div className="flex items-center justify-between px-2">
                  <div className="flex items-center gap-2 text-white/60">
                    <shot.icon className="w-4 h-4" />
                    <span className="text-sm font-medium uppercase tracking-wider">{shot.title}</span>
                  </div>
                  {shot.imageUrl && (
                    <button className="text-white/20 hover:text-emerald-400 transition-colors">
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="aspect-[4/5] bg-white/5 rounded-2xl border border-white/10 overflow-hidden relative">
                  <AnimatePresence mode="wait">
                    {shot.imageUrl ? (
                      <motion.img
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        src={shot.imageUrl}
                        alt={shot.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-white/10">
                        {shot.loading ? (
                          <div className="flex flex-col items-center gap-3">
                            <Loader2 className="w-8 h-8 animate-spin text-emerald-500/50" />
                            <p className="text-[10px] font-mono uppercase tracking-widest">Rendering...</p>
                          </div>
                        ) : (
                          <ImageIcon className="w-10 h-10 stroke-1" />
                        )}
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-12 px-8 mt-20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-3 opacity-50">
            <Sparkles className="w-5 h-5" />
            <span className="text-sm font-serif italic">Brand Builder v1.0</span>
          </div>
          <div className="flex gap-8 text-xs font-mono text-white/30 uppercase tracking-widest">
            <span>No Humans Policy</span>
            <span>Consistent Assets</span>
            <span>AI Studio Build</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
