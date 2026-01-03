/**
 * TMS Credential Manager
 *
 * Handles secure client-side storage of TMS credentials
 * using AES-256 encryption with user-specific keys
 */

import CryptoJS from 'crypto-js';

const STORAGE_KEY = 'tms_credentials';
const ACCOUNTS_KEY = 'tms_accounts'; // NEW: Store multiple accounts
const USERNAME_KEY = 'tms_username';
const SESSION_KEY = 'tms_session_id';

export interface TMSCredentials {
    username: string;
    password: string;
    timestamp: number;
}

export interface TMSAccount {
    id: string; // Unique ID for each account
    account_name: string;
    tms_username: string;
    tms_password: string; // Encrypted
    created_at: number;
    updated_at: number;
}

/**
 * Derive encryption key from user's email and app session
 * This ensures each user has a unique encryption key
 */
function deriveEncryptionKey(userEmail: string): string {
    // Use PBKDF2 to derive a strong key from user email
    const salt = 'tms-nepse-trading-bot-2025';
    const key = CryptoJS.PBKDF2(userEmail, salt, {
        keySize: 256 / 32,
        iterations: 1000,
    });
    return key.toString();
}

/**
 * Encrypt credentials for storage
 */
function encryptCredentials(
    credentials: TMSCredentials,
    encryptionKey: string,
): string {
    const data = JSON.stringify(credentials);
    return CryptoJS.AES.encrypt(data, encryptionKey).toString();
}

/**
 * Decrypt credentials from storage
 */
function decryptCredentials(
    encrypted: string,
    encryptionKey: string,
): TMSCredentials | null {
    try {
        const bytes = CryptoJS.AES.decrypt(encrypted, encryptionKey);
        const decrypted = bytes.toString(CryptoJS.enc.Utf8);

        if (!decrypted) {
            return null;
        }

        return JSON.parse(decrypted) as TMSCredentials;
    } catch (error) {
        console.error('Failed to decrypt credentials:', error);
        return null;
    }
}

/**
 * Save TMS credentials to browser storage (encrypted)
 * Only if user enables "Remember Me"
 */
export function saveCredentials(
    username: string,
    password: string,
    userEmail: string,
    remember: boolean = false,
): void {
    if (!remember) {
        // Just save username for convenience
        localStorage.setItem(USERNAME_KEY, username);
        return;
    }

    try {
        const credentials: TMSCredentials = {
            username,
            password,
            timestamp: Date.now(),
        };

        const encryptionKey = deriveEncryptionKey(userEmail);
        const encrypted = encryptCredentials(credentials, encryptionKey);

        localStorage.setItem(STORAGE_KEY, encrypted);
        localStorage.setItem(USERNAME_KEY, username);

        console.log('✅ Credentials saved (encrypted)');
    } catch (error) {
        console.error('Failed to save credentials:', error);
    }
}

/**
 * Load saved TMS credentials from browser storage
 */
export function loadCredentials(userEmail: string): TMSCredentials | null {
    try {
        const encrypted = localStorage.getItem(STORAGE_KEY);

        if (!encrypted) {
            // Check if we at least have username
            const username = localStorage.getItem(USERNAME_KEY);
            if (username) {
                return {
                    username,
                    password: '',
                    timestamp: 0,
                };
            }
            return null;
        }

        const encryptionKey = deriveEncryptionKey(userEmail);
        const credentials = decryptCredentials(encrypted, encryptionKey);

        if (!credentials) {
            // Invalid or corrupted data, clear it
            clearCredentials();
            return null;
        }

        // Check if credentials are not too old (7 days)
        const MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days
        if (Date.now() - credentials.timestamp > MAX_AGE) {
            console.warn('⚠️ Saved credentials expired, clearing...');
            clearCredentials();
            return null;
        }

        console.log('✅ Credentials loaded from storage');
        return credentials;
    } catch (error) {
        console.error('Failed to load credentials:', error);
        return null;
    }
}

/**
 * Clear all stored credentials
 */
export function clearCredentials(): void {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(USERNAME_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    console.log('✅ Credentials cleared');
}

/**
 * Get saved username only (for convenience)
 */
export function getSavedUsername(): string | null {
    return localStorage.getItem(USERNAME_KEY);
}

/**
 * Check if credentials are saved
 */
export function hasStoredCredentials(): boolean {
    return localStorage.getItem(STORAGE_KEY) !== null;
}

/**
 * Save TMS session ID (after successful login)
 */
export function saveSessionId(sessionId: string): void {
    sessionStorage.setItem(SESSION_KEY, sessionId);
}

/**
 * Get current TMS session ID
 */
export function getSessionId(): string | null {
    return sessionStorage.getItem(SESSION_KEY);
}

/**
 * Clear session ID (on logout)
 */
export function clearSession(): void {
    sessionStorage.removeItem(SESSION_KEY);
}

/**
 * Check if user has active session
 */
export function hasActiveSession(): boolean {
    return getSessionId() !== null;
}

/**
 * Update last activity timestamp (for auto-logout)
 */
export function updateLastActivity(): void {
    localStorage.setItem('last_activity', Date.now().toString());
}

/**
 * Check if session has timed out
 */
export function isSessionExpired(): boolean {
    const lastActivity = localStorage.getItem('last_activity');

    if (!lastActivity) {
        return false;
    }

    const SESSION_TIMEOUT = 2 * 60 * 60 * 1000; // 2 hours
    return Date.now() - parseInt(lastActivity) > SESSION_TIMEOUT;
}

/**
 * Detect if browser is in private/incognito mode
 */
export async function isPrivateMode(): Promise<boolean> {
    try {
        const test = '__storage_test__';
        localStorage.setItem(test, '1');
        localStorage.removeItem(test);
        return false;
    } catch {
        return true;
    }
}

/**
 * ========================================
 * MULTIPLE ACCOUNTS MANAGEMENT (Client-Side)
 * ========================================
 */

/**
 * Get all saved TMS accounts from localStorage
 */
export function getAllAccounts(userEmail: string): TMSAccount[] {
    try {
        const encrypted = localStorage.getItem(ACCOUNTS_KEY);
        if (!encrypted) {
            return [];
        }

        const encryptionKey = deriveEncryptionKey(userEmail);
        const bytes = CryptoJS.AES.decrypt(encrypted, encryptionKey);
        const decrypted = bytes.toString(CryptoJS.enc.Utf8);

        if (!decrypted) {
            return [];
        }

        return JSON.parse(decrypted) as TMSAccount[];
    } catch (error) {
        console.error('Failed to load accounts:', error);
        return [];
    }
}

/**
 * Save a TMS account (add or update)
 */
export function saveAccount(
    userEmail: string,
    accountData: {
        id?: string;
        account_name: string;
        tms_username: string;
        tms_password: string;
    },
): TMSAccount {
    const accounts = getAllAccounts(userEmail);
    const now = Date.now();

    const account: TMSAccount = {
        id:
            accountData.id ||
            `acc_${now}_${Math.random().toString(36).substr(2, 9)}`,
        account_name: accountData.account_name,
        tms_username: accountData.tms_username,
        tms_password: accountData.tms_password,
        created_at: now,
        updated_at: now,
    };

    // Update existing or add new
    const existingIndex = accounts.findIndex((a) => a.id === account.id);
    if (existingIndex >= 0) {
        account.created_at = accounts[existingIndex].created_at;
        accounts[existingIndex] = account;
    } else {
        accounts.push(account);
    }

    // Encrypt and save
    const encryptionKey = deriveEncryptionKey(userEmail);
    const encrypted = CryptoJS.AES.encrypt(
        JSON.stringify(accounts),
        encryptionKey,
    ).toString();

    localStorage.setItem(ACCOUNTS_KEY, encrypted);
    console.log('✅ Account saved:', account.account_name);

    return account;
}

/**
 * Delete a TMS account
 */
export function deleteAccount(userEmail: string, accountId: string): boolean {
    try {
        const accounts = getAllAccounts(userEmail);
        const filtered = accounts.filter((a) => a.id !== accountId);

        if (filtered.length === accounts.length) {
            return false; // Account not found
        }

        // Encrypt and save
        const encryptionKey = deriveEncryptionKey(userEmail);
        const encrypted = CryptoJS.AES.encrypt(
            JSON.stringify(filtered),
            encryptionKey,
        ).toString();

        localStorage.setItem(ACCOUNTS_KEY, encrypted);
        console.log('✅ Account deleted');

        return true;
    } catch (error) {
        console.error('Failed to delete account:', error);
        return false;
    }
}

/**
 * Get a specific account by ID
 */
export function getAccountById(
    userEmail: string,
    accountId: string,
): TMSAccount | null {
    const accounts = getAllAccounts(userEmail);
    return accounts.find((a) => a.id === accountId) || null;
}

/**
 * Clear all saved accounts
 */
export function clearAllAccounts(): void {
    localStorage.removeItem(ACCOUNTS_KEY);
    console.log('✅ All accounts cleared');
}

/**
 * Export credentials manager for debugging
 */
export const CredentialManager = {
    save: saveCredentials,
    load: loadCredentials,
    clear: clearCredentials,
    getSavedUsername,
    hasStored: hasStoredCredentials,

    // Multiple accounts management
    accounts: {
        getAll: getAllAccounts,
        save: saveAccount,
        delete: deleteAccount,
        getById: getAccountById,
        clearAll: clearAllAccounts,
    },

    session: {
        save: saveSessionId,
        get: getSessionId,
        clear: clearSession,
        hasActive: hasActiveSession,
    },
    activity: {
        update: updateLastActivity,
        isExpired: isSessionExpired,
    },
    isPrivateMode,
};

export default CredentialManager;
