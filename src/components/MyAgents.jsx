import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useAgents } from '../store/useAgents';
import { ConversationalSetup } from './ConversationalSetup';
import NegotiationScreen from './NegotiationScreen';
import AgentSearch from './AgentSearch';

// Generate a unique passport ID for agents
const generatePassportId = (role) => {
  const rolePrefix = {
    buyer: 'BUY',
    seller: 'SEL',
    setter: 'SET'
  }[role] || 'AGT';
  
  const randomNum = Math.floor(Math.random() * 900000) + 100000;
  const timestamp = Date.now().toString().slice(-6);
  return `${rolePrefix}-${randomNum}-${timestamp}`;
};

// Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error in MyAgents:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6">
          <h2 className="text-2xl font-bold text-white mb-4">Error Loading Agents</h2>
          <p className="text-gray-300 mb-4">Something went wrong while loading your agents.</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Reload Page
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

function MyAgentsComponent() {
  const { agents, updateAgent } = useAgents();
  const [showChat, setShowChat] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [selectedSeller, setSelectedSeller] = useState(null);
  const [showNegotiation, setShowNegotiation] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: 'buyer',
    visibility: 'private',
    photo: null
  });
  const [files, setFiles] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [searchParams, setSearchParams] = useState(null);
  const [searchResults, setSearchResults] = useState([]);
  const chatPanelRef = useRef(null);

  // Scroll to chat panel when it opens
  useEffect(() => {
    if (showChat && chatPanelRef.current) {
      chatPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [showChat]);
  
  const handleStartChat = (agent) => {
    setSelectedAgent(agent);
    setShowChat(true);
  };
  
  const handleSellerSelection = (seller) => {
    setSelectedSeller(seller);
    setShowNegotiation(true);
  };

  const handleSearchStart = async (params) => {
    setSearchParams(params);
    setShowSearch(true);
    
    // Marketplace data with low HBAR prices (1-5 HBAR)
    const marketplaceResults = [
      {
        id: '1',
        name: 'ArtistPro',
        price: 2.5,
        match: 95,
        item: params.item,
        responseTime: '2 hours',
        walletAddress: '0.0.123456'
      },
      {
        id: '2',
        name: 'TechStore',
        price: 3.0,
        match: 88,
        item: params.item,
        responseTime: '1 hour',
        walletAddress: '0.0.789012'
      },
      {
        id: '3',
        name: 'CreativeHub',
        price: 1.8,
        match: 92,
        item: params.item,
        responseTime: '3 hours',
        walletAddress: '0.0.345678'
      }
    ];
    
    // Simulate API delay
    setTimeout(() => {
      setSearchResults(marketplaceResults);
    }, 1500);
  };
  
  const handleCloseChat = useCallback(() => {
    setShowChat(false);
    setSelectedAgent(null);
    setSelectedSeller(null);
    setShowNegotiation(false);
    setShowSearch(false);
    setSearchParams(null);
    setSearchResults([]);
  }, []);

  const handleEdit = (agent) => {
    setEditingAgent(agent);
    // Set form data with current agent information
    setFormData({
      name: agent.name || '',
      email: agent.email || '',
      role: agent.role || 'buyer',
      visibility: agent.visibility || 'private',
      photo: agent.photo || null
    });
    // Initialize files if agent has assets
    if (agent.assets?.length > 0) {
      setFiles(agent.assets.map(asset => ({
        id: asset.id || Date.now().toString(),
        name: asset.name,
        size: asset.size,
        price: asset.price || 0,
        file: asset.file || null
      })));
    } else {
      setFiles([]);
    }
    setIsEditing(true);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const newFiles = Array.from(e.target.files).map(file => ({
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      price: 0,
      file: file
    }));
    setFiles(prev => [...prev, ...newFiles]);
  };

  const handleFilePriceChange = (fileId, newPrice) => {
    setFiles(prev => prev.map(file => 
      file.id === fileId ? { ...file, price: Number(newPrice) } : file
    ));
  };

  const handleRemoveFile = (fileId) => {
    setFiles(prev => prev.filter(file => file.id !== fileId));
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({
          ...prev,
          photo: reader.result
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    const agentData = {
      ...formData,
      id: editingAgent?.id || Date.now().toString(),
      passportId: editingAgent?.passportId || generatePassportId(formData.role),
      assets: files,
      createdAt: editingAgent?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (editingAgent) {
      updateAgent(editingAgent.id, agentData);
    } else {
      // For new agents, you might want to add them to the store
      console.log('New agent data:', agentData);
    }

    // Reset form
    setFormData({
      name: '',
      email: '',
      role: 'buyer',
      visibility: 'private',
      photo: null
    });
    setFiles([]);
    setIsEditing(false);
    setEditingAgent(null);
  };

  const filteredAgents = agents.filter(agent => agent.role === 'buyer');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-white">My Agents</h1>
        <button
          onClick={() => setIsEditing(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Create Agent
        </button>
      </div>

      {/* Edit/Create Agent Modal */}
      {isEditing && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-white mb-4">
              {editingAgent ? 'Edit Agent' : 'Create New Agent'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Agent Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Role
                </label>
                <select
                  name="role"
                  value={formData.role}
                  onChange={handleInputChange}
                  className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white"
                >
                  <option value="buyer">Buyer</option>
                  <option value="seller">Seller</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Visibility
                </label>
                <select
                  name="visibility"
                  value={formData.visibility}
                  onChange={handleInputChange}
                  className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white"
                >
                  <option value="public">Public</option>
                  <option value="private">Private</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Profile Photo
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white"
                />
                {formData.photo && (
                  <div className="mt-2">
                    <img 
                      src={formData.photo} 
                      alt="Profile preview" 
                      className="w-20 h-20 rounded-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Assets/Files
                </label>
                <input
                  type="file"
                  multiple
                  onChange={handleFileChange}
                  className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white"
                />
                
                {files.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-medium text-gray-300">Uploaded Files:</h4>
                    {files.map(file => (
                      <div key={file.id} className="flex items-center justify-between bg-gray-700 p-2 rounded">
                        <span className="text-sm text-gray-300">{file.name}</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            placeholder="Price (HBAR)"
                            value={file.price || ''}
                            onChange={(e) => handleFilePriceChange(file.id, e.target.value)}
                            className="w-24 bg-gray-600 border border-gray-500 rounded px-2 py-1 text-sm text-white"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(file.id)}
                            className="text-red-400 hover:text-red-300"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setIsEditing(false);
                    setEditingAgent(null);
                  }}
                  className="px-4 py-2 text-sm text-gray-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Agents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAgents.map(agent => (
          <div key={agent.id} className="bg-gray-800 rounded-lg p-6 border border-gray-700 hover:border-gray-600 transition-colors">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                  {agent.name?.[0]?.toUpperCase() || 'A'}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">{agent.name}</h3>
                  <p className="text-sm text-gray-400">{agent.role}</p>
                </div>
              </div>
              <span className={`px-2 py-1 text-xs rounded-full ${
                agent.visibility === 'public' 
                  ? 'bg-green-500/20 text-green-400' 
                  : 'bg-gray-500/20 text-gray-400'
              }`}>
                {agent.visibility}
              </span>
            </div>
            
            <div className="space-y-2 text-sm text-gray-300 mb-4">
              <p><strong>Email:</strong> {agent.email}</p>
              <p><strong>Passport ID:</strong> {agent.passportId}</p>
              <p><strong>Assets:</strong> {agent.assets?.length || 0}</p>
            </div>

            <div className="flex gap-2">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleEdit(agent);
                }} 
                className="px-3 py-1.5 text-xs rounded-md bg-yellow-600 hover:bg-yellow-700 text-white transition-colors"
              >
                Edit
              </button>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleStartChat(agent);
                }} 
                className="px-3 py-1.5 text-xs rounded-md bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
              >
                Chat
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredAgents.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400 mb-4">No buyer agents found. Create your first agent to get started.</p>
          <button
            onClick={() => setIsEditing(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Create Agent
          </button>
        </div>
      )}

      {/* Chat Panel */}
      {showChat && selectedAgent && (
        <div ref={chatPanelRef} className="mt-4 px-[6%]">
          <div className="mx-auto w-full bg-gray-800 border border-gray-700 rounded-lg shadow-lg flex flex-col overflow-hidden max-h-[70vh]">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center">
              <h3 className="text-base font-medium text-white truncate">Chat with {selectedAgent.name}</h3>
              <button
                onClick={handleCloseChat}
                className="text-gray-400 hover:text-white text-xl focus:outline-none"
                aria-label="Close chat"
              >
                &times;
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {showSearch ? (
                <div className="p-4">
                  <AgentSearch
                    item={searchParams?.item || 'item'}
                    budget={searchParams?.budget || 10}
                    preferences={searchParams?.preferences || 'No preferences'}
                    onComplete={handleSellerSelection}
                  />
                </div>
              ) : (
                <div className="p-4">
                  <ConversationalSetup
                    onSearchStart={handleSearchStart}
                    searchResults={searchResults}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Negotiation Screen */}
      {showNegotiation && selectedSeller && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-800 rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <NegotiationScreen
              sellerInfo={selectedSeller}
              onClose={() => {
                setShowNegotiation(false);
                setSelectedSeller(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}

export default MyAgentsComponent;
