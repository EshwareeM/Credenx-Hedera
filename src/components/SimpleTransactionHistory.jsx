import React, { useState, useEffect } from 'react';

interface Transaction {
  id: string;
  amount: number;
  from: string;
  to: string;
  timestamp: string;
  status: 'completed' | 'pending' | 'failed';
  transactionId?: string;
  itemName?: string;
}

const SimpleTransactionHistory: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load transactions from localStorage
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
        amount: receipt.amount,
        from: receipt.buyerName,
        to: receipt.sellerName,
        timestamp: receipt.timestamp,
        status: 'completed' as const,
        transactionId: receipt.transactionId,
        itemName: receipt.item,
      }));
      
      // Sort by timestamp (newest first)
      receiptTransactions.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      
      setTransactions(receiptTransactions);
      setLoading(false);
    };

    setTimeout(loadTransactions, 500);
  }, []);

  if (loading) {
    return (
      <div className="p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-700 rounded mb-2"></div>
          <div className="h-4 bg-gray-700 rounded mb-2"></div>
          <div className="h-4 bg-gray-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="p-4 text-center text-gray-400">
        No transactions found
      </div>
    );
  }

  return (
    <div className="p-4">
      <h3 className="text-lg font-semibold text-white mb-4">Recent Transactions</h3>
      <div className="space-y-3">
        {transactions.slice(0, 5).map((transaction) => (
          <div key={transaction.id} className="bg-gray-800 rounded-lg p-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-medium text-white">{transaction.itemName || 'Transaction'}</div>
                <div className="text-sm text-gray-400">
                  {transaction.from} → {transaction.to}
                </div>
                <div className="text-xs text-gray-500">
                  {new Date(transaction.timestamp).toLocaleDateString()}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold text-green-400">{transaction.amount} HBAR</div>
                <div className="text-xs text-green-400">Completed</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SimpleTransactionHistory;
