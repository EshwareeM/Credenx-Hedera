import React, { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { transferHbar, transferToken, logPaymentSuccess, BUYER_ACCOUNT_ID, BUYER_PRIVATE_KEY, DEFAULT_SELLER_ACCOUNT_ID } from '../utils/hederaClient';
import { motion, AnimatePresence } from 'framer-motion';
import generateReceipt from '../utils/receiptGenerator';

// Agent data
const buyerAgent = {
  name: 'Your Agent',
  avatar: '👤',
  role: 'Buyer',
  color: 'from-blue-500 to-cyan-400',
};

const getSellerAgent = (sellerInfo) => ({
  name: sellerInfo?.name || 'Seller Agent',
  avatar: '🤖',
  role: 'Seller',
  color: 'from-purple-500 to-pink-500',
});

const NegotiationScreen = ({ sellerInfo, onClose, embedded = false }) => {
  const [messages, setMessages] = useState([]);
  const [currentOffer, setCurrentOffer] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [paymentInProgress, setPaymentInProgress] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [showAgreement, setShowAgreement] = useState(false);
  const [hcsTopicId, setHcsTopicId] = useState(null);
  
  // Get seller agent based on sellerInfo
  const sellerAgent = getSellerAgent(sellerInfo);

  // Initialize negotiation on mount
  useEffect(() => {
    startNegotiation();
  }, []);

  // Initialize HCS topic for logging
  useEffect(() => {
    (async () => {
      try {
        const topicId = await createHCSTopic();
        setHcsTopicId(topicId);
      } catch (e) {
        console.error('HCS topic init failed:', e);
      }
    })();
  }, []);

  const logHCS = useCallback(async (type, payload = {}) => {
    try {
      if (!hcsTopicId) return;
      await submitHCSMessage(hcsTopicId, {
        type,
        timestamp: new Date().toISOString(),
        payload
      });
    } catch (e) {
      console.error('HCS log error:', e);
    }
  }, [hcsTopicId]);

  // Start the negotiation with buyer's initial offer
  const startNegotiation = useCallback(() => {
    // Clear any existing messages first
    setMessages([]);
    
    // Initial offer is 80% of seller's price to leave room for negotiation
    const initialOffer = Math.floor(sellerInfo.price * 0.8);
    setCurrentOffer(initialOffer);
    
    // Show typing indicator for initial message
    setIsTyping(true);
    
    // Add buyer's initial offer after a short delay
    setTimeout(() => {
      const initialMessage = {
        id: 'initial-offer',
        sender: 'buyer',
        text: `Hi ${sellerAgent.name}, I'm interested in your item. Would you accept ${initialOffer} HBAR?`,
        timestamp: new Date(),
      };
      
      setMessages([initialMessage]);
      setIsTyping(false);
      logHCS('message_buyer_initial', { message: initialMessage.text, price: initialOffer, seller: sellerAgent.name });
      
      // Seller responds with counter offer after a delay
      setTimeout(() => handleSellerResponse(initialOffer), 1500);
    }, 1000);
  }, [sellerInfo.price, sellerAgent.name]);

  // Handle seller's response to buyer's offer
  const handleSellerResponse = useCallback((buyerOffer) => {
    // Clear any existing responses first
    setMessages(prev => prev.filter(msg => !msg.id.includes('seller-response') && !msg.id.includes('buyer-response')));
    
    // Simulate seller's counter-offer (10-20% above buyer's offer)
    const minCounter = Math.ceil(buyerOffer * 1.1); // 10% increase
    const maxCounter = Math.ceil(buyerOffer * 1.2); // 20% increase
    const sellerPrice = Math.min(
      Math.floor(Math.random() * (maxCounter - minCounter + 1)) + minCounter,
      sellerInfo.price // Don't go above original price
    );
    
    const sellerMessage = `I can do ${sellerPrice} HBAR.`;
    
    // Add seller's counter offer
    const sellerResponse = {
      id: 'seller-response',
      sender: 'seller',
      text: sellerMessage,
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev.filter(msg => !msg.id.includes('seller-response')), sellerResponse]);
    logHCS('message_seller_counter', { message: sellerMessage, price: sellerPrice, seller: sellerAgent.name });
    setCurrentOffer(sellerPrice);
    
    // Check if the counter offer is within budget (fixed at 10 HBAR)
    const budget = 10;
    if (sellerPrice <= budget) {
      // Buyer accepts the deal automatically
      setTimeout(() => {
        const acceptanceMessage = {
          id: 'buyer-response',
          sender: 'buyer',
          text: 'Deal Accepted!',
          timestamp: new Date(),
        };
        
        setMessages(prev => [...prev.filter(msg => !msg.id.includes('buyer-response')), acceptanceMessage]);
        logHCS('deal_accepted', { finalPrice: sellerPrice });
        // Trigger automatic agent-to-agent payment on Hedera Testnet
        handlePayment(sellerPrice);
      }, 1500);
    } else {
      // Buyer cancels the deal automatically
      setTimeout(() => {
        const cancellationMessage = {
          id: 'buyer-response',
          sender: 'buyer',
          text: 'Deal Cancelled',
          timestamp: new Date(),
        };
        
        setMessages(prev => [...prev.filter(msg => !msg.id.includes('buyer-response')), cancellationMessage]);
        logHCS('deal_cancelled', { offered: sellerPrice, budget: budget });
      }, 1500);
    }
  }, [sellerInfo.price]);

  // Handle payment processing with real HBAR transaction
  const handlePayment = useCallback(async (amount) => {
    const paymentKey = `payment_${sellerInfo.id}`;
    if (sessionStorage.getItem(paymentKey)) return;
    
    const paymentInProgressRef = { current: true };
    setPaymentInProgress(true);
    
    sessionStorage.setItem(paymentKey, 'true');
    toast.loading('Authorizing and sending payment on Hedera testnet...');
    try {
      // x402 authorization placeholder (auto-approve for demo). Real integration would request/pay via x402.
      logHCS('payment_authorization_requested', { amount });
      logHCS('payment_authorized', { mechanism: 'x402', amount });

      // Determine seller account (env or provided)
      const sellerAccount = sellerInfo?.walletAddress || DEFAULT_SELLER_ACCOUNT_ID;
      if (!BUYER_ACCOUNT_ID || !BUYER_PRIVATE_KEY || !sellerAccount) {
        throw new Error('Missing env credentials (buyer/seller) for testnet transfer');
      }

      // Execute transfer
      const tokenId = sellerInfo?.tokenId; // optional HTS token
      logHCS('payment_initiated', { from: BUYER_ACCOUNT_ID, to: sellerAccount, amount, tokenId: tokenId || 'HBAR' });
      const result = tokenId
        ? await transferToken(BUYER_ACCOUNT_ID, BUYER_PRIVATE_KEY, sellerAccount, tokenId, Number(amount))
        : await transferHbar(BUYER_ACCOUNT_ID, BUYER_PRIVATE_KEY, sellerAccount, Number(amount));
      if (!result.success) {
        throw new Error(result.error || 'Transfer failed');
      }

      // Build receipt data
      const rec = {
        transactionId: result.transactionId,
        buyerName: buyerAgent.name,
        sellerName: sellerAgent.name,
        item: sellerInfo?.item || 'Item',
        amount: Number(amount),
        timestamp: new Date().toISOString(),
        status: 'Deal Completed Successfully'
      };
      setReceipt(rec);
      localStorage.setItem(`receipt_${result.transactionId}`, JSON.stringify(rec));

      // Update chat and UI
      setMessages(prev => ([
        ...prev,
        {
          id: 'payment-complete',
          sender: 'system',
          text: `Payment of ${amount} ${tokenId ? `Token ${tokenId}` : 'HBAR'} completed. Transaction ID: ${result.transactionId}`,
          timestamp: new Date(),
        },
        {
          id: 'receipt-info',
          sender: 'system',
          text: `📋 Receipt stored locally with ID: ${result.transactionId}`,
          timestamp: new Date(),
        },
      ]));
      
      setPaymentComplete(true);
      toast.dismiss();
      toast.success(`Payment of ${amount} ${tokenId ? `Token ${tokenId}` : 'HBAR'} completed successfully!`);
      
      // Show agreement modal
      setShowAgreement(true);
      
      // Generate receipt
      try {
        const receiptBlob = generateReceipt(rec);
        const url = URL.createObjectURL(receiptBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `receipt_${result.transactionId}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (receiptError) {
        console.error('Receipt generation failed:', receiptError);
      }
    } catch (error) {
      console.error('Payment failed:', error);
      setMessages(prev => ([
        ...prev,
        {
          id: 'payment-error',
          sender: 'system',
          text: `❌ Payment failed: ${error.message}. Please try again.`,
          timestamp: new Date(),
        },
      ]));
      toast.error('Payment failed: ' + error.message);
    } finally {
      if (!paymentInProgressRef.current) return;
      sessionStorage.removeItem(paymentKey);
      setPaymentInProgress(false);
    }
  }, [sellerInfo]);

  // Component: Agent Profile
  const AgentProfile = ({ agent, align }) => {
    return (
      <div className={`flex ${align === 'left' ? 'flex-row' : 'flex-row-reverse'} items-center space-x-3`}>
        <div className={`w-16 h-16 rounded-2xl bg-gradient-to-r ${agent.color} flex items-center justify-center text-2xl`}>
          {agent.avatar}
        </div>
        <div className={align === 'left' ? 'text-left' : 'text-right'}>
          <h3 className="font-bold text-white">{agent.name}</h3>
          <span className="text-xs text-gray-400">{agent.role}</span>
        </div>
      </div>
    );
  };

  // Embedded view for smaller screens
  if (embedded) {
    return (
      <div className="w-full bg-gray-900/50 rounded-lg border border-gray-800">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-3 border-b border-gray-800">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-white">Negotiation</h2>
              <button onClick={onClose} className="text-gray-400 hover:text-white">✕</button>
            </div>
          </div>

          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender === 'buyer' ? 'justify-start' : 'justify-end'}`}
              >
                <div 
                  className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                    message.sender === 'buyer' 
                      ? 'bg-blue-600 text-white' 
                      : message.sender === 'seller'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-gray-300'
                  }`}
                >
                  {message.text}
                </div>
              </div>
            ))}
            
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-gray-700 px-3 py-2 rounded-lg">
                  <div className="flex space-x-1">
                    {[0,1,2].map((i) => (
                      <motion.div 
                        key={i} 
                        className="w-1.5 h-1.5 bg-gray-400 rounded-full" 
                        animate={{ y: ['0%','50%','0%'] }} 
                        transition={{ duration: 1.2, repeat: Infinity, delay: i*0.15 }} 
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Footer */}
            <div className="p-3 border-t border-gray-800 flex justify-end">
              <button onClick={startNegotiation} className="px-3 py-1.5 bg-gradient-to-r from-purple-600 to-pink-500 text-white text-xs rounded-md">Try Again</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
    <div className="fixed inset-0 bg-black bg-opacity-70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      {/* Main Negotiation Screen */}
      <div className="w-full max-w-4xl bg-gray-900 bg-opacity-70 backdrop-blur-xl rounded-2xl overflow-hidden border border-gray-700 shadow-2xl">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-gray-800">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
                Negotiation Room
              </h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Agent Profiles */}
          <div className="flex justify-between p-6 bg-gray-900 bg-opacity-50">
            <AgentProfile agent={buyerAgent} align="left" />
            <AgentProfile agent={sellerAgent} align="right" />
          </div>

          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((message) => (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${message.sender === 'buyer' ? 'justify-start' : 'justify-end'}`}
              >
                <div 
                  className={`max-w-[70%] px-4 py-3 rounded-2xl ${
                    message.sender === 'buyer' 
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white' 
                      : message.sender === 'seller'
                      ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white'
                      : 'bg-gray-700 text-gray-300 border border-gray-600'
                  }`}
                >
                  <p className="text-sm leading-relaxed">{message.text}</p>
                  <p className="text-xs opacity-70 mt-1">
                    {new Date(message.timestamp).toLocaleTimeString()}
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
                <div className="bg-gray-700 px-4 py-3 rounded-2xl">
                  <div className="flex space-x-1">
                    {[0,1,2].map((i) => (
                      <motion.div 
                        key={i} 
                        className="w-2 h-2 bg-purple-400 rounded-full" 
                        animate={{ y: ['0%','50%','0%'] }} 
                        transition={{ duration: 1.2, repeat: Infinity, delay: i*0.15 }} 
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="p-4 border-t border-gray-700 bg-gray-900/50">
            <div className="flex justify-end space-x-3">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white transition-colors"
              >
                Close
              </button>
              </div>
          </div>
        </div>
      </div>
    </div>)}

    {/* Full-page Agreement Card (after successful payment) */}
    {!embedded && (
    <AnimatePresence>
      {showAgreement && receipt && (
        <motion.div 
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div 
            className="w-full max-w-2xl bg-gray-900 border border-gray-700 rounded-2xl p-8 relative overflow-hidden"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', damping: 24, stiffness: 280 }}
          >
            {/* Futuristic lock animation */}
            <motion.div 
              className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-gradient-to-br from-emerald-500/10 to-cyan-500/10"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6 }}
            >
              <motion.div
                className="w-full h-full rounded-full border border-emerald-500/20"
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
              />
            </motion.div>

            <h3 className="text-2xl font-bold text-white mb-6">🎉 Deal Secured!</h3>
            <div className="space-y-4 text-gray-300">
              <p><strong>Transaction ID:</strong> {receipt.transactionId}</p>
              <p><strong>Item:</strong> {receipt.item}</p>
              <p><strong>Amount:</strong> {receipt.amount} HBAR</p>
              <p><strong>Time:</strong> {new Date(receipt.timestamp).toLocaleString()}</p>
              <p><strong>Status:</strong> {receipt.status}</p>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  try {
                    const receiptBlob = generateReceipt(receipt);
                    const url = URL.createObjectURL(receiptBlob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `receipt_${receipt.transactionId}.pdf`;
                    a.click();
                    URL.revokeObjectURL(url);
                  } catch (receiptError) {
                    console.error('Receipt generation failed:', receiptError);
                  }
                }}
                className="flex-1 py-3 rounded-lg bg-gradient-to-r from-emerald-600 to-cyan-600 text-white font-medium hover:from-emerald-700 hover:to-cyan-700"
              >
                Download Receipt
              </button>
              <a
                href={`https://hashscan.io/testnet/transaction/${receipt.transactionId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 rounded-lg border border-gray-700 text-gray-200 text-center hover:bg-gray-800"
              >
                View on HashScan
              </a>
              <button
                onClick={onClose}
                className="flex-1 py-3 rounded-lg border border-gray-700 text-gray-200 hover:bg-gray-800"
              >
                Go to Dashboard
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
    )}
    </>
  );
};

export default NegotiationScreen;
