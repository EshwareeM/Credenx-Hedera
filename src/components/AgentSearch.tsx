import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface AgentSearchProps {
  item: string;
  budget: number;
  preferences: string;
  onComplete: (seller: any) => void;
}

const AgentSearch: React.FC<AgentSearchProps> = ({ item, budget, preferences, onComplete }) => {
  const [isSearching, setIsSearching] = useState(false);
  const [searchProgress, setSearchProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);

  const searchSteps = [
    'Analyzing marketplace requirements...',
    'Scanning agent database...',
    'Matching skills and preferences...',
    'Verifying agent availability...',
    'Compiling best matches...'
  ];

  useEffect(() => {
    if (isSearching) {
      let stepIndex = 0;
      const progressInterval = setInterval(() => {
        if (stepIndex < searchSteps.length) {
          setCurrentStep(searchSteps[stepIndex]);
          setSearchProgress(((stepIndex + 1) / searchSteps.length) * 100);
          stepIndex++;
        } else {
          clearInterval(progressInterval);
          // Generate mock results after search completes
          setTimeout(() => {
            const mockResults = [
              {
                id: '1',
                name: 'CreativePro',
                avatar: '🎨',
                rating: 4.8,
                completedJobs: 127,
                responseTime: '2 hours',
                price: Math.min(budget * 0.8, 8),
                match: 95,
                specialties: ['Digital Art', 'Design', 'Illustration'],
                description: 'Expert digital artist with 5+ years experience in creating stunning visuals'
              },
              {
                id: '2', 
                name: 'TechMaster',
                avatar: '💻',
                rating: 4.9,
                completedJobs: 203,
                responseTime: '1 hour',
                price: Math.min(budget * 0.9, 9),
                match: 88,
                specialties: ['Web Development', 'React', 'Node.js'],
                description: 'Full-stack developer specializing in modern web technologies'
              },
              {
                id: '3',
                name: 'ContentKing',
                avatar: '✍️',
                rating: 4.7,
                completedJobs: 89,
                responseTime: '3 hours',
                price: Math.min(budget * 0.7, 7),
                match: 82,
                specialties: ['Content Writing', 'SEO', 'Copywriting'],
                description: 'Professional writer with expertise in creating engaging content'
              }
            ];
            setResults(mockResults);
            setShowResults(true);
            setIsSearching(false);
          }, 500);
        }
      }, 800);

      return () => clearInterval(progressInterval);
    }
  }, [isSearching, budget]);

  useEffect(() => {
    // Start search automatically when component mounts
    setIsSearching(true);
  }, []);

  const handleSelectAgent = (agent: any) => {
    onComplete(agent);
  };

  if (isSearching) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="relative w-16 h-16 mb-6">
          <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
        
        <div className="text-center mb-4">
          <h3 className="text-lg font-medium text-white mb-2">Finding Perfect Matches</h3>
          <p className="text-sm text-gray-400">{currentStep}</p>
        </div>

        <div className="w-full max-w-xs">
          <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-blue-500"
              initial={{ width: 0 }}
              animate={{ width: `${searchProgress}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center">{Math.round(searchProgress)}%</p>
        </div>
      </div>
    );
  }

  if (showResults) {
    return (
      <div className="space-y-4">
        <div className="text-center mb-6">
          <h3 className="text-lg font-medium text-white mb-2">Found {results.length} Perfect Matches</h3>
          <p className="text-sm text-gray-400">Top agents for your {item} requirements</p>
        </div>

        <div className="space-y-3">
          {results.map((agent, index) => (
            <motion.div
              key={agent.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="bg-gray-800 border border-gray-700 rounded-lg p-4 hover:border-blue-500 transition-colors cursor-pointer"
              onClick={() => handleSelectAgent(agent)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 bg-gray-700 rounded-lg flex items-center justify-center text-2xl">
                    {agent.avatar}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-white">{agent.name}</h4>
                      <div className="flex items-center gap-1">
                        <span className="text-yellow-400 text-sm">⭐</span>
                        <span className="text-sm text-gray-300">{agent.rating}</span>
                      </div>
                    </div>
                    
                    <p className="text-sm text-gray-400 mb-2">{agent.description}</p>
                    
                    <div className="flex flex-wrap gap-2 mb-3">
                      {agent.specialties.map((spec: string, specIndex: number) => (
                        <span 
                          key={specIndex}
                          className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-full"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>

                    <div className="grid grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-gray-500">Jobs:</span>
                        <span className="text-gray-300 ml-1">{agent.completedJobs}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Response:</span>
                        <span className="text-gray-300 ml-1">{agent.responseTime}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Price:</span>
                        <span className="text-green-400 ml-1">{agent.price} HBAR</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="text-2xl font-bold text-green-400 mb-1">{agent.match}%</div>
                  <div className="text-xs text-gray-400">Match</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center pt-4">
          <button
            onClick={() => onComplete(null)}
            className="text-sm text-gray-400 hover:text-gray-300 transition-colors"
          >
            Cancel Search
          </button>
        </div>
      </div>
    );
  }

  return null;
};

export default AgentSearch;
