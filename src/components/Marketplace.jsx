import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface MarketplaceProps {
  onAgentSelect?: (agent: any) => void;
}

const Marketplace: React.FC<MarketplaceProps> = ({ onAgentSelect }) => {
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Mock marketplace data
    const mockAgents = [
      {
        id: '1',
        name: 'CreativePro',
        avatar: '🎨',
        role: 'seller',
        rating: 4.8,
        completedJobs: 127,
        responseTime: '2 hours',
        price: 8,
        specialties: ['Digital Art', 'Design', 'Illustration'],
        description: 'Expert digital artist with 5+ years experience',
        status: 'available'
      },
      {
        id: '2',
        name: 'TechMaster',
        avatar: '💻',
        role: 'seller',
        rating: 4.9,
        completedJobs: 203,
        responseTime: '1 hour',
        price: 12,
        specialties: ['Web Development', 'React', 'Node.js'],
        description: 'Full-stack developer specializing in modern web technologies',
        status: 'available'
      },
      {
        id: '3',
        name: 'ContentKing',
        avatar: '✍️',
        role: 'seller',
        rating: 4.7,
        completedJobs: 89,
        responseTime: '3 hours',
        price: 6,
        specialties: ['Content Writing', 'SEO', 'Copywriting'],
        description: 'Professional writer with expertise in creating engaging content',
        status: 'busy'
      },
      {
        id: '4',
        name: 'DataWizard',
        avatar: '📊',
        role: 'seller',
        rating: 4.9,
        completedJobs: 156,
        responseTime: '4 hours',
        price: 15,
        specialties: ['Data Analysis', 'Machine Learning', 'Python'],
        description: 'Data scientist with expertise in ML and analytics',
        status: 'available'
      }
    ];

    setTimeout(() => {
      setAgents(mockAgents);
      setLoading(false);
    }, 1000);
  }, []);

  const filteredAgents = agents.filter(agent => {
    const matchesFilter = filter === 'all' || agent.status === filter;
    const matchesSearch = agent.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          agent.specialties.some((spec: string) => 
                            spec.toLowerCase().includes(searchTerm.toLowerCase())
                          );
    return matchesFilter && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-white">Agent Marketplace</h1>
        <div className="flex items-center gap-4">
          <input
            type="text"
            placeholder="Search agents..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Agents</option>
            <option value="available">Available</option>
            <option value="busy">Busy</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAgents.map((agent, index) => (
          <motion.div
            key={agent.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:border-blue-500 transition-all hover:shadow-lg hover:shadow-blue-500/20"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-700 rounded-lg flex items-center justify-center text-2xl">
                  {agent.avatar}
                </div>
                <div>
                  <h3 className="font-semibold text-white">{agent.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-yellow-400 text-sm">⭐</span>
                    <span className="text-sm text-gray-300">{agent.rating}</span>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      agent.status === 'available' 
                        ? 'bg-green-500/20 text-green-400' 
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}>
                      {agent.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-sm text-gray-400 mb-4">{agent.description}</p>

            <div className="flex flex-wrap gap-2 mb-4">
              {agent.specialties.map((spec: string, specIndex: number) => (
                <span 
                  key={specIndex}
                  className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded-full"
                >
                  {spec}
                </span>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
              <div>
                <span className="text-gray-500">Jobs:</span>
                <span className="text-gray-300 ml-1">{agent.completedJobs}</span>
              </div>
              <div>
                <span className="text-gray-500">Response:</span>
                <span className="text-gray-300 ml-1">{agent.responseTime}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-gray-700">
              <div>
                <span className="text-2xl font-bold text-green-400">{agent.price}</span>
                <span className="text-sm text-gray-400 ml-1">HBAR</span>
              </div>
              <button
                onClick={() => onAgentSelect?.(agent)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Hire Agent
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredAgents.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400 mb-4">No agents found matching your criteria.</p>
          <button
            onClick={() => {
              setFilter('all');
              setSearchTerm('');
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default Marketplace;
