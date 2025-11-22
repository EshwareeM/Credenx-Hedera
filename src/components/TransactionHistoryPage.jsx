import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface Transaction {
  id: string;
  type: 'payment' | 'receipt';
  amount: number;
  token?: string;
  from: string;
  to: string;
  timestamp: string;
  status: 'completed' | 'pending' | 'failed';
  transactionId?: string;
  itemId?: string;
  itemName?: string;
}

const TransactionHistoryPage: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'completed' | 'pending' | 'failed'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Load transactions from localStorage and mock data
    const loadTransactions = () => {
      const storedReceipts: { [key: string]: any } = {};
      
      // Get all stored receipts from localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('receipt_')) {
          try {
            const receipt = JSON.parse(localStorage.getItem(key) || '{}');
            storedReceipts[key] = receipt;
          } catch (e) {
            console.error('Failed to parse receipt:', key);
          }
        }
      }

      // Convert receipts to transaction format
      const receiptTransactions: Transaction[] = Object.values(storedReceipts).map(receipt => ({
        id: receipt.transactionId,
        type: 'payment' as const,
        amount: receipt.amount,
        from: receipt.buyerName,
        to: receipt.sellerName,
        timestamp: receipt.timestamp,
        status: 'completed' as const,
        transactionId: receipt.transactionId,
        itemName: receipt.item,
      }));

      // Add some mock transactions for demonstration
      const mockTransactions: Transaction[] = [
        {
          id: 'mock-1',
          type: 'payment',
          amount: 5.5,
          from: 'Your Agent',
          to: 'CreativePro',
          timestamp: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
          status: 'completed',
          transactionId: '0.0.123456@1672531200',
          itemName: 'Digital Artwork',
        },
        {
          id: 'mock-2',
          type: 'payment',
          amount: 3.2,
          from: 'Your Agent',
          to: 'TechMaster',
          timestamp: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
          status: 'completed',
          transactionId: '0.0.789012@1672444800',
          itemName: 'Web Development',
        },
        {
          id: 'mock-3',
          type: 'payment',
          amount: 8.0,
          from: 'Your Agent',
          to: 'DataWizard',
          timestamp: new Date(Date.now() - 259200000).toISOString(), // 3 days ago
          status: 'pending',
          transactionId: '0.0.345678@1672358400',
          itemName: 'Data Analysis',
        },
      ];

      const allTransactions = [...receiptTransactions, ...mockTransactions];
      
      // Sort by timestamp (newest first)
      allTransactions.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      setTransactions(allTransactions);
      setLoading(false);
    };

    setTimeout(loadTransactions, 1000);
  }, []);

  const filteredTransactions = transactions.filter(transaction => {
    const matchesFilter = filter === 'all' || transaction.status === filter;
    const matchesSearch = searchTerm === '' || 
                          transaction.itemName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          transaction.from.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          transaction.to.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          transaction.transactionId?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const getStatusColor = (status: Transaction['status']) => {
    switch (status) {
      case 'completed':
        return 'text-green-400 bg-green-400/20';
      case 'pending':
        return 'text-yellow-400 bg-yellow-400/20';
      case 'failed':
        return 'text-red-400 bg-red-400/20';
      default:
        return 'text-gray-400 bg-gray-400/20';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      return 'Just now';
    }
  };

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
        <h1 className="text-3xl font-bold text-white">Transaction History</h1>
        <div className="flex items-center gap-4">
          <input
            type="text"
            placeholder="Search transactions..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Transactions</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredTransactions.map((transaction, index) => (
          <motion.div
            key={transaction.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-gray-800 border border-gray-700 rounded-lg p-6 hover:border-blue-500 transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                  transaction.type === 'payment' ? 'bg-blue-500/20' : 'bg-green-500/20'
                }`}>
                  {transaction.type === 'payment' ? (
                    <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  ) : (
                    <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  )}
                </div>
                
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-white">{transaction.itemName || 'Transaction'}</h3>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(transaction.status)}`}>
                      {transaction.status}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-4 text-sm text-gray-400">
                    <span>{transaction.from} → {transaction.to}</span>
                    <span>•</span>
                    <span>{formatTimestamp(transaction.timestamp)}</span>
                  </div>
                  
                  {transaction.transactionId && (
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-gray-500">TX ID:</span>
                      <a
                        href={`https://hashscan.io/testnet/transaction/${transaction.transactionId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-400 hover:text-blue-300"
                      >
                        {transaction.transactionId}
                      </a>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-2xl font-bold text-green-400">
                  {transaction.amount} {transaction.token || 'HBAR'}
                </div>
                <div className="text-xs text-gray-500 capitalize">
                  {transaction.type}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filteredTransactions.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-400 mb-4">No transactions found.</p>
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

      <div className="mt-8 text-center">
        <p className="text-sm text-gray-500">
          Showing {filteredTransactions.length} of {transactions.length} transactions
        </p>
      </div>
    </div>
  );
};

export default TransactionHistoryPage;
