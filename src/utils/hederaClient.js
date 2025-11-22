import { AccountId, PrivateKey, Client, TransferTransaction, Hbar, TokenAssociateTransaction, TokenId, TransactionReceipt } from '@hashgraph/sdk';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Testnet configuration
const client = Client.forTestnet();
client.setOperator(process.env.OPERATOR_ID || '0.0.123456', PrivateKey.fromString(process.env.OPERATOR_KEY || '302e020100300506032b6570040002200a4b3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e'));

// Environment variables with fallbacks for testing
export const BUYER_ACCOUNT_ID = process.env.VITE_BUYER_ACCOUNT_ID || '0.0.123456';
export const BUYER_PRIVATE_KEY = process.env.VITE_BUYER_PRIVATE_KEY || '302e020100300506032b6570040002200a4b3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e';
export const SELLER_ACCOUNT_ID = process.env.VITE_SELLER_ACCOUNT_ID || '0.0.789012';
export const SELLER_PRIVATE_KEY = process.env.VITE_SELLER_PRIVATE_KEY || '302e020100300506032b6570040002200a4b3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e3b3e';
export const DEFAULT_SELLER_ACCOUNT_ID = '0.0.789012';

// Helper function to validate account ID format
function validateAccountId(accountId) {
  try {
    AccountId.fromString(accountId);
    return true;
  } catch (error) {
    console.error('Invalid account ID format:', accountId);
    return false;
  }
}

// Helper function to validate private key format
function validatePrivateKey(privateKey) {
  try {
    PrivateKey.fromString(privateKey);
    return true;
  } catch (error) {
    console.error('Invalid private key format:', error.message);
    return false;
  }
}

// Transfer HBAR between accounts
export async function transferHbar(fromAccountId, fromPrivateKey, toAccountId, amount) {
  try {
    console.log('Starting HBAR transfer:', { fromAccountId, toAccountId, amount });

    // Validate inputs
    if (!validateAccountId(fromAccountId) || !validateAccountId(toAccountId)) {
      throw new Error('Invalid account ID format');
    }
    if (!validatePrivateKey(fromPrivateKey)) {
      throw new Error('Invalid private key format');
    }
    if (amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    // Create client with sender as operator
    const senderPrivateKey = PrivateKey.fromString(fromPrivateKey);
    const senderAccountId = AccountId.fromString(fromAccountId);
    
    const transferClient = Client.forTestnet();
    transferClient.setOperator(senderAccountId, senderPrivateKey);

    // Create transfer transaction
    const transaction = await new TransferTransaction()
      .addHbarTransfer(senderAccountId, new Hbar(-amount)) // Send from sender
      .addHbarTransfer(AccountId.fromString(toAccountId), new Hbar(amount)) // To receiver
      .freezeWith(transferClient);

    // Sign and execute transaction
    const signTx = await transaction.sign(senderPrivateKey);
    const response = await signTx.execute(transferClient);
    const receipt = await response.getReceipt(transferClient);

    console.log('HBAR transfer successful:', receipt.status.toString());
    
    return {
      success: true,
      transactionId: response.transactionId.toString(),
      status: receipt.status.toString(),
      amount: amount
    };
  } catch (error) {
    console.error('HBAR transfer failed:', error);
    return {
      success: false,
      error: error.message || 'Transfer failed'
    };
  }
}

// Transfer fungible tokens between accounts
export async function transferToken(fromAccountId, fromPrivateKey, toAccountId, tokenId, amount) {
  try {
    console.log('Starting token transfer:', { fromAccountId, toAccountId, tokenId, amount });

    // Validate inputs
    if (!validateAccountId(fromAccountId) || !validateAccountId(toAccountId)) {
      throw new Error('Invalid account ID format');
    }
    if (!validatePrivateKey(fromPrivateKey)) {
      throw new Error('Invalid private key format');
    }
    if (amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    // Create client with sender as operator
    const senderPrivateKey = PrivateKey.fromString(fromPrivateKey);
    const senderAccountId = AccountId.fromString(fromAccountId);
    
    const transferClient = Client.forTestnet();
    transferClient.setOperator(senderAccountId, senderPrivateKey);

    // Check if receiver is associated with the token
    const tokenQuery = new TokenAssociateTransaction()
      .setAccountId(AccountId.fromString(toAccountId))
      .setTokenIds([TokenId.fromString(tokenId)])
      .freezeWith(transferClient);

    try {
      // Try to associate token if needed
      const associateTx = await tokenQuery.sign(PrivateKey.fromString(SELLER_PRIVATE_KEY));
      const associateResponse = await associateTx.execute(transferClient);
      await associateResponse.getReceipt(transferClient);
      console.log('Token association successful');
    } catch (associateError) {
      // Token might already be associated, continue with transfer
      console.log('Token association not needed or failed:', associateError.message);
    }

    // Create transfer transaction
    const transaction = await new TransferTransaction()
      .addTokenTransfer(TokenId.fromString(tokenId), senderAccountId, -amount) // Send from sender
      .addTokenTransfer(TokenId.fromString(tokenId), AccountId.fromString(toAccountId), amount) // To receiver
      .freezeWith(transferClient);

    // Sign and execute transaction
    const signTx = await transaction.sign(senderPrivateKey);
    const response = await signTx.execute(transferClient);
    const receipt = await response.getReceipt(transferClient);

    console.log('Token transfer successful:', receipt.status.toString());
    
    return {
      success: true,
      transactionId: response.transactionId.toString(),
      status: receipt.status.toString(),
      amount: amount,
      tokenId: tokenId
    };
  } catch (error) {
    console.error('Token transfer failed:', error);
    return {
      success: false,
      error: error.message || 'Token transfer failed'
    };
  }
}

// Log payment success to console (could be extended to HCS or database)
export async function logPaymentSuccess(paymentData) {
  try {
    console.log('Payment successful:', paymentData);
    
    // Here you could:
    // 1. Submit to HCS (Hedera Consensus Service)
    // 2. Store in database
    // 3. Send notifications
    // 4. Update analytics
    
    // For now, just log to console
    const logEntry = {
      timestamp: new Date().toISOString(),
      ...paymentData
    };
    
    console.log('Payment log entry:', JSON.stringify(logEntry, null, 2));
    
    return {
      success: true,
      logEntry
    };
  } catch (error) {
    console.error('Failed to log payment success:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Helper function to create HCS topic (for future use)
export async function createHCSTopic() {
  try {
    // This would create a new HCS topic for logging
    // For now, return a mock topic ID
    return '0.0.123456789';
  } catch (error) {
    console.error('Failed to create HCS topic:', error);
    throw error;
  }
}

// Helper function to submit message to HCS (for future use)
export async function submitHCSMessage(topicId, message) {
  try {
    // This would submit a message to HCS
    // For now, just log the message
    console.log('HCS message:', { topicId, message });
    return {
      success: true,
      sequenceNumber: Date.now()
    };
  } catch (error) {
    console.error('Failed to submit HCS message:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Get account balance
export async function getAccountBalance(accountId) {
  try {
    if (!validateAccountId(accountId)) {
      throw new Error('Invalid account ID format');
    }

    const accountInfo = await client.getAccountBalance(AccountId.fromString(accountId));
    return {
      success: true,
      hbars: accountInfo.hbars.toString(),
      tokens: accountInfo.tokens?.map(token => ({
        tokenId: token.tokenId.toString(),
        balance: token.balance.toString()
      })) || []
    };
  } catch (error) {
    console.error('Failed to get account balance:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Validate environment variables
export function validateEnvironment() {
  const required = [
    'VITE_BUYER_ACCOUNT_ID',
    'VITE_BUYER_PRIVATE_KEY',
    'VITE_SELLER_ACCOUNT_ID',
    'VITE_SELLER_PRIVATE_KEY'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.warn('Missing environment variables:', missing);
    console.warn('Using fallback values for testing');
    return false;
  }
  
  return true;
}

// Initialize and validate environment
validateEnvironment();
