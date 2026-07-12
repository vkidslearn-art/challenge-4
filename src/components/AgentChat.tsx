import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Image as ImageIcon, 
  X, 
  Loader2, 
  Accessibility, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage, UserRole } from '../types.js';

interface AgentChatProps {
  role: UserRole;
  chatHistory: ChatMessage[];
  onSendMessage: (text: string, image?: string) => Promise<void>;
  suggestions: string[];
  isLoading: boolean;
}

export default function AgentChat({ role, chatHistory, onSendMessage, suggestions, isLoading }: AgentChatProps) {
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-dismiss error message after 3.5 seconds
  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => {
        setErrorMessage(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  // Auto-scroll on new messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isLoading]);

  // Handle Speech Recognition (Web Speech API)
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputText(transcript);
        setIsListening(false);
      };

      rec.onerror = (e: any) => {
        console.error("Speech Recognition Error:", e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setErrorMessage("Speech recognition is not supported in this browser. Please type your query!");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  // Speak response out loud if Voice is enabled (TTS)
  const speakResponse = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel(); // cancel current speech
      // Clean up markdown formatting for cleaner speech synthesis
      const cleanText = text
        .replace(/\*\*|__/g, '')
        .replace(/\*|_/g, '')
        .replace(/###/g, '')
        .replace(/##/g, '')
        .trim();
      
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    }
  };

  // Listen to the last assistant message
  useEffect(() => {
    if (voiceEnabled && chatHistory.length > 0) {
      const lastMessage = chatHistory[chatHistory.length - 1];
      if (lastMessage.sender === 'assistant') {
        speakResponse(lastMessage.text);
      }
    }
  }, [chatHistory, voiceEnabled]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeSelectedImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSend = async () => {
    if (!inputText.trim() && !selectedImage) return;
    const txt = inputText;
    const img = selectedImage || undefined;
    
    setInputText('');
    removeSelectedImage();
    
    await onSendMessage(txt, img);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Color mapping based on active agent role
  const getRoleTheme = () => {
    switch (role) {
      case 'fan':
        return {
          title: 'Lumina Fan Concierge',
          subtitle: 'Your multi-lingual matchday helper',
          badgeBg: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
          accentColor: 'violet',
          bgColor: 'bg-violet-600 hover:bg-violet-500',
          inputRing: 'focus-within:ring-violet-500/50',
          bubbleBg: 'bg-violet-950/40 text-violet-100 border-violet-800/40'
        };
      case 'operator':
        return {
          title: 'Lumina Operational Analyst',
          subtitle: 'Decision-support & dispatch engine',
          badgeBg: 'bg-blue-500/10 text-blue-300 border-blue-500/20',
          accentColor: 'blue',
          bgColor: 'bg-blue-600 hover:bg-blue-500',
          inputRing: 'focus-within:ring-blue-500/50',
          bubbleBg: 'bg-blue-950/40 text-blue-100 border-blue-800/40'
        };
      case 'accessibility':
        return {
          title: 'AI Accessibility Companion',
          subtitle: 'Step-free wayfinding & barrier audio guides',
          badgeBg: 'bg-pink-500/10 text-pink-300 border-pink-500/20',
          accentColor: 'pink',
          bgColor: 'bg-pink-600 hover:bg-pink-500',
          inputRing: 'focus-within:ring-pink-500/50',
          bubbleBg: 'bg-pink-950/40 text-pink-100 border-pink-800/40'
        };
      case 'sustainability':
        return {
          title: 'Lumina Eco Intelligence',
          subtitle: 'Sustainability compliance optimizer',
          badgeBg: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
          accentColor: 'emerald',
          bgColor: 'bg-emerald-600 hover:bg-emerald-500',
          inputRing: 'focus-within:ring-emerald-500/50',
          bubbleBg: 'bg-emerald-950/40 text-emerald-100 border-emerald-800/40'
        };
      case 'safety':
        return {
          title: 'Lumina Safety Dispatch',
          subtitle: 'Real-time incident response & dispatch',
          badgeBg: 'bg-red-500/10 text-red-300 border-red-500/20',
          accentColor: 'red',
          bgColor: 'bg-red-600 hover:bg-red-500',
          inputRing: 'focus-within:ring-red-500/50',
          bubbleBg: 'bg-red-950/40 text-red-100 border-red-800/40'
        };
    }
  };

  const theme = getRoleTheme();

  return (
    <div id="agent-chat-container" className="flex flex-col h-full bg-slate-900/40 border border-slate-800/60 rounded-2xl overflow-hidden backdrop-blur-sm">
      
      {/* Agent Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/80 bg-slate-950/60">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className={`w-3.5 h-3.5 rounded-full absolute -bottom-0.5 -right-0.5 bg-emerald-500 border-2 border-slate-950`} />
            <div className={`w-10 h-10 rounded-xl bg-slate-900 border border-slate-700/60 flex items-center justify-center font-bold text-lg text-slate-200`}>
              {role === 'fan' ? '⚽' : role === 'operator' ? '📊' : role === 'accessibility' ? '♿' : role === 'sustainability' ? '🌿' : '🚨'}
            </div>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-100">{theme.title}</span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase tracking-wider font-mono ${theme.badgeBg}`}>
                AGENTIC NODE
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-sans">{theme.subtitle}</span>
          </div>
        </div>

        {/* Action controls for voice / TTS */}
        <div className="flex items-center gap-2">
          <button
            id="tts-toggle-btn"
            onClick={() => {
              setVoiceEnabled(!voiceEnabled);
              if (!voiceEnabled) {
                speakResponse("Auditory readout enabled.");
              } else {
                window.speechSynthesis.cancel();
              }
            }}
            className={`p-2 rounded-lg border transition-all ${
              voiceEnabled 
                ? 'bg-violet-950/50 border-violet-500/50 text-violet-300' 
                : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
            }`}
            title="Read out loud (Text-To-Speech)"
          >
            {voiceEnabled ? <Volume2 className="w-4 h-4 animate-bounce" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Chat Messages */}
      <div id="chat-messages-scroller" className="flex-1 overflow-y-auto p-6 space-y-6">
        {chatHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center max-w-sm mx-auto space-y-4 py-12">
            <div className={`w-16 h-16 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-3xl shadow-xl shadow-slate-950/40`}>
              {role === 'fan' ? '👋' : role === 'operator' ? '📋' : role === 'accessibility' ? '♿' : role === 'sustainability' ? '🌍' : '⚠️'}
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-slate-200">How can I assist you?</h4>
              <p className="text-xs text-slate-500 leading-relaxed">
                {role === 'fan' && "Ask me about gate directions, parking lot shuttles, or concessional queue lengths."}
                {role === 'operator' && "Inquire about active alerts, steward repositioning strategies, or ticket scanner failures."}
                {role === 'accessibility' && "Upload a photo of an obstacle or ask for step-free routes avoiding Elevator #3."}
                {role === 'sustainability' && "Check smart bin volumes, solar load ratios, or FIFA eco compliance recommendations."}
                {role === 'safety' && "Request immediate safety bulletins, line hold triggers, or dispatcher instructions."}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {chatHistory.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  id={`chat-msg-${msg.id}`}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-3 max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                    
                    {/* Icon/Avatar */}
                    <div className={`w-8 h-8 rounded-lg border flex items-center justify-center text-sm flex-shrink-0 mt-1 shadow ${
                      isUser 
                        ? 'bg-slate-950 border-slate-800 text-slate-300' 
                        : 'bg-slate-900 border-slate-800 text-slate-200'
                    }`}>
                      {isUser ? '👤' : (role === 'fan' ? '⚽' : role === 'operator' ? '📊' : role === 'accessibility' ? '♿' : role === 'sustainability' ? '🌿' : '🚨')}
                    </div>

                    {/* Message Card */}
                    <div className="space-y-2">
                      <div className={`rounded-2xl border px-4 py-3 shadow-lg ${
                        isUser 
                          ? 'bg-gradient-to-br from-slate-900 to-slate-950 border-slate-800/80 text-slate-100' 
                          : 'bg-slate-950/60 border-slate-800/40 text-slate-100'
                      }`}>
                        
                        {/* Text Content */}
                        <div className="text-sm leading-relaxed whitespace-pre-wrap font-sans text-slate-200">
                          {msg.text}
                        </div>

                        {/* Attached Image inside Bubble */}
                        {msg.imageUrl && (
                          <div className="mt-3 overflow-hidden rounded-lg border border-slate-800 max-w-[240px]">
                            <img 
                              src={msg.imageUrl} 
                              alt="Uploaded visual barrier" 
                              className="w-full object-cover aspect-video"
                              referrerPolicy="no-referrer"
                            />
                            <div className="bg-slate-900/80 px-2 py-1 flex items-center gap-1 text-[9px] text-pink-400 font-mono border-t border-slate-800">
                              <Accessibility className="w-3 h-3" />
                              <span>ACCESSIBILITY UPLOAD DETECTED</span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Message Footer */}
                      <div className={`flex items-center gap-2 text-[10px] font-mono text-slate-500 ${isUser ? 'justify-end' : 'justify-start'}`}>
                        <span>{msg.timestamp}</span>
                        {!isUser && '•'}
                        {!isUser && (
                          <button 
                            onClick={() => speakResponse(msg.text)} 
                            className="hover:text-slate-300 transition-colors flex items-center gap-0.5"
                          >
                            <Volume2 className="w-3 h-3" />
                            <span>Listen</span>
                          </button>
                        )}
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Loader inside chat when fetching */}
        {isLoading && (
          <div id="chat-generating-indicator" className="flex justify-start">
            <div className="flex gap-3 items-center text-slate-500 text-xs font-mono bg-slate-950/30 px-3 py-2.5 rounded-xl border border-slate-800/50">
              <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
              <span>Analyzing telemetry database & prompting AI Agent...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Recommended Quick Actions / Suggestions */}
      {suggestions.length > 0 && (
        <div id="quick-suggestions-scroller" className="px-6 py-2 border-t border-slate-800/40 flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-none">
          <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest mr-1">
            QUICK RUN:
          </span>
          {suggestions.map((sug, idx) => (
            <button
              key={idx}
              id={`quick-sug-btn-${idx}`}
              onClick={() => {
                setInputText(sug);
                // Trigger auto-send after a microsecond for smoother play
                setTimeout(() => {
                  onSendMessage(sug);
                }, 100);
              }}
              className="bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-300 border border-slate-800 rounded-full px-3 py-1 transition-colors"
            >
              {sug}
            </button>
          ))}
        </div>
      )}

      {/* Input Tray */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/60 flex flex-col gap-3">
        
        {/* Error Message banner */}
        <AnimatePresence>
          {errorMessage && (
            <motion.div
              id="chat-error-banner"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2 text-xs text-red-300 flex items-center gap-2 overflow-hidden"
            >
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span className="flex-1">{errorMessage}</span>
              <button onClick={() => setErrorMessage(null)} className="text-red-400 hover:text-red-200">
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Uploaded Image Preview */}
        {imagePreview && (
          <div className="relative self-start flex items-center gap-3 bg-slate-900 border border-slate-800 p-2 rounded-xl">
            <img 
              src={imagePreview} 
              alt="Preview" 
              className="w-12 h-12 object-cover rounded-lg border border-slate-700"
              referrerPolicy="no-referrer"
            />
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-200">Barrier Attachment</span>
              <span className="text-[10px] font-mono text-pink-400 flex items-center gap-1">
                <Accessibility className="w-3 h-3 animate-pulse" /> Multimodal processing
              </span>
            </div>
            <button
              onClick={removeSelectedImage}
              className="p-1 rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Input Bar */}
        <div className={`flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 p-1.5 transition-all ${theme.inputRing} focus-within:border-slate-700 focus-within:ring-2`}>
          
          {/* File Upload Trigger */}
          <button
            id="image-upload-btn"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition-colors"
            title="Attach a barrier image for accessibility detection"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />

          {/* Text Input */}
          <textarea
            id="chat-textarea-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder={
              role === 'accessibility' 
                ? "Upload barriers or ask: 'Step-free route Section 112'" 
                : "Ask anything... (supports voice & instant translations)"
            }
            rows={1}
            className="flex-1 max-h-24 bg-transparent outline-none text-sm text-slate-200 resize-none py-1.5 px-2 placeholder-slate-500"
          />

          {/* Voice Input (Speech-to-Text) */}
          <button
            id="voice-input-btn"
            onClick={toggleListening}
            className={`p-2 rounded-lg transition-all ${
              isListening 
                ? 'bg-red-500/20 text-red-500 border border-red-500/30' 
                : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800'
            }`}
            title="Speak (Voice assistant)"
          >
            {isListening ? <Mic className="w-5 h-5 animate-pulse" /> : <MicOff className="w-5 h-5" />}
          </button>

          {/* Send Action */}
          <button
            id="send-chat-btn"
            onClick={handleSend}
            disabled={!inputText.trim() && !selectedImage}
            className={`p-2.5 rounded-lg text-white shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed ${theme.bgColor}`}
          >
            <Send className="w-4 h-4" />
          </button>

        </div>
      </div>

    </div>
  );
}
