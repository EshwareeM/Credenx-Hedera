import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { useAgents } from '../store/useAgents';

interface ConversationalSetupProps {
  onSearchStart?: (params: { item: string; budget: number; preferences: string }) => void;
  searchResults?: any[];
  selectedSeller?: any;
}

const ConversationalSetup: React.FC<ConversationalSetupProps> = ({ 
  onSearchStart, 
  searchResults = [],
  selectedSeller 
}) => {
  const [messages, setMessages] = useState<Array<{
    id: string;
    sender: 'user' | 'ai';
    text: string;
    timestamp: Date;
  }>>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [searchParams, setSearchParams] = useState<{
    item: string;
    budget: number;
    preferences: string;
  } | null>(null);
  const [showResults, setShowResults] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { agents } = useAgents();

  // Welcome message on mount
  useEffect(() => {
    const welcomeMessage = {
      id: 'welcome',
      sender: 'ai' as const,
      text: "Hello! I'm your AI assistant. I can help you find the perfect agent for your needs. What are you looking for today?",
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  }, []);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Generate AI response based on user input
  const generateAIResponse = async (userMessage: string): Promise<string> => {
    const lowerMessage = userMessage.toLowerCase();

    // Check if user is looking for something specific
    if (lowerMessage.includes('looking for') || lowerMessage.includes('need') || lowerMessage.includes('want')) {
      return "I can help you find the perfect agent! Could you tell me:\n1. What item or service you need?\n2. What's your budget (in HBAR)?\n3. Any specific preferences?";
    }

    // Check if user mentions budget
    if (lowerMessage.includes('budget') || lowerMessage.includes('hbar') || /\d+\s*hbar/i.test(userMessage)) {
      const budgetMatch = userMessage.match(/(\d+)\s*hbar/i);
      const budget = budgetMatch ? parseInt(budgetMatch[1]) : null;
      
      if (budget) {
        if (!searchParams) {
          setSearchParams({ item: '', budget, preferences: '' });
        } else {
          setSearchParams(prev => prev ? { ...prev, budget } : { item: '', budget, preferences: '' });
        }
        return `Great! I've noted your budget of ${budget} HBAR. What item or service are you looking for?`;
      }
    }

    // Check if user mentions an item
    if (lowerMessage.includes('digital art') || lowerMessage.includes('artwork') || lowerMessage.includes('design')) {
      const item = 'Digital Artwork';
      if (searchParams?.budget) {
        setSearchParams(prev => prev ? { ...prev, item } : { item, budget: 10, preferences: '' });
        return `Perfect! I can help you find ${item}. Do you have any specific preferences for the style or format?`;
      } else {
        setSearchParams({ item, budget: 10, preferences: '' });
        return `Great choice! For ${item}, what's your budget in HBAR?`;
      }
    }

    if (lowerMessage.includes('web') || lowerMessage.includes('development') || lowerMessage.includes('website')) {
      const item = 'Web Development';
      if (searchParams?.budget) {
        setSearchParams(prev => prev ? { ...prev, item } : { item, budget: 10, preferences: '' });
        return `Excellent! I can help you find developers for ${item}. Any specific technologies or preferences?`;
      } else {
        setSearchParams({ item, budget: 10, preferences: '' });
        return `Great! For ${item}, what's your budget in HBAR?`;
      }
    }

    // Check if user provides preferences
    if (searchParams?.item && searchParams?.budget) {
      if (lowerMessage.includes('preference') || lowerMessage.includes('style') || lowerMessage.includes('specific')) {
        setSearchParams(prev => prev ? { ...prev, preferences: userMessage } : { item: '', budget: 10, preferences: '' });
        return "Perfect! I have all the information I need. Let me search for the best agents for you...";
      }
    }

    // Check if we have enough info to start search
    if (searchParams?.item && searchParams?.budget) {
      setSearchParams(prev => prev ? { ...prev, preferences: userMessage } : { item: '', budget: 10, preferences: '' });
      return "Great! I have enough information to start searching. Let me find the perfect agents for you...";
    }

    // Default response
    return "I'm here to help! Tell me what you're looking for, and I'll find the perfect agent for you. You can mention the item/service, your budget in HBAR, and any preferences.";
  };

  // Handle sending messages
  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    const userMessage = {
      id: Date.now().toString(),
      sender: 'user' as const,
      text: inputValue,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsTyping(true);

    // Generate AI response
    setTimeout(async () => {
      try {
        const aiResponse = await generateAIResponse(inputValue);
        
        const aiMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'ai' as const,
          text: aiResponse,
          timestamp: new Date(),
        };

        setMessages(prev => [...prev, aiMessage]);

        // Check if we have enough info to start search
        if (searchParams?.item && searchParams?.budget) {
          setTimeout(() => {
            if (onSearchStart) {
              onSearchStart(searchParams);
              setShowResults(true);
            }
          }, 1000);
        }
      } catch (error) {
        console.error('Error generating AI response:', error);
        toast.error('Failed to get AI response');
      } finally {
        setIsTyping(false);
      }
    }, 1000);
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <motion.div
            key={message.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] px-4 py-2 rounded-lg ${
                message.sender === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-800 text-gray-300 border border-gray-700'
              }`}
            >
              <p className="text-sm whitespace-pre-line">{message.text}</p>
              <p className="text-xs opacity-70 mt-1">
                {message.timestamp.toLocaleTimeString()}
              </p>
            </div>
          </motion.div>
        ))}

        {isTyping && (
          <motion.div
            className="flex justify-start"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <div className="bg-gray-800 px-4 py-2 rounded-lg border border-gray-700">
              <div className="flex space-x-1">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    className="w-2 h-2 bg-gray-400 rounded-full"
                    animate={{ y: ['0%', '50%', '0%'] }}
                    transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Search Results */}
      {showResults && searchResults.length > 0 && (
        <motion.div
          className="border-t border-gray-700 p-4"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
        >
          <h4 className="text-sm font-medium text-gray-300 mb-3">Search Results:</h4>
          <div className="space-y-2">
            {searchResults.map((result, index) => (
              <div
                key={result.id}
                className="bg-gray-800 border border-gray-700 rounded-lg p-3 hover:border-blue-500 transition-colors cursor-pointer"
                onClick={() => {
                  // Handle agent selection
                  toast.success(`Selected ${result.name}`);
                }}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h5 className="font-medium text-white">{result.name}</h5>
                    <p className="text-sm text-gray-400">{result.item}</p>
                    <p className="text-xs text-gray-500">Response time: {result.responseTime}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-green-400">{result.price} HBAR</div>
                    <div className="text-xs text-gray-500">{result.match}% match</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Input Area */}
      <div className="border-t border-gray-700 p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            className="flex-1 px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
            disabled={isTyping}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputValue.trim() || isTyping}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};

export { ConversationalSetup };
