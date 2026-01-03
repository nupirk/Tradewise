import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import CredentialManager from '@/services/credentialManager';
import { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle,
    Eye,
    EyeOff,
    Lock,
    LogIn,
    Shield,
    User,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface TMSLoginProps {
    onLoginSuccess?: (sessionId: string) => void;
    onLoginError?: (error: string) => void;
}

export default function TMSLogin({
    onLoginSuccess,
    onLoginError,
}: TMSLoginProps) {
    const { auth } = usePage<SharedData>().props;
    const user = auth.user;

    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [hasSession, setHasSession] = useState(false);

    // Load saved credentials on mount
    useEffect(() => {
        loadSavedCredentials();
        checkExistingSession();
    }, []);

    const loadSavedCredentials = () => {
        try {
            const savedCreds = CredentialManager.load(user.email);

            if (savedCreds) {
                setUsername(savedCreds.username);
                setPassword(savedCreds.password);
                setRememberMe(true);
                console.log('✅ Auto-filled credentials from browser storage');
            } else {
                // Just load username if available
                const savedUsername = CredentialManager.getSavedUsername();
                if (savedUsername) {
                    setUsername(savedUsername);
                }
            }
        } catch (error) {
            console.error('Failed to load credentials:', error);
        }
    };

    const checkExistingSession = () => {
        // Check if credentials are saved
        const credentials = CredentialManager.load(user.email);
        if (credentials && credentials.password) {
            setHasSession(true);
            setSuccess('Saved TMS credentials found');
            setUsername(credentials.username);
            setPassword(credentials.password);
            setRememberMe(true);
        }
    };

    const handleLogin = async () => {
        setError('');
        setSuccess('');
        setIsLoading(true);

        try {
            // Validate inputs
            if (!username.trim()) {
                throw new Error('Please enter your TMS username');
            }
            if (!password.trim()) {
                throw new Error('Please enter your TMS password');
            }

            // Save credentials (encrypted) - NO FastAPI call yet
            CredentialManager.save(
                username.trim(),
                password.trim(),
                user.email,
                rememberMe,
            );

            // Mark as having credentials
            setHasSession(true);
            setSuccess(
                '✅ TMS credentials saved! You can now start a bot session.',
            );

            // Clear password from memory if not remembering
            if (!rememberMe) {
                setPassword('');
            }

            // Callback
            if (onLoginSuccess) {
                onLoginSuccess('credentials_saved'); // Not a real session ID yet
            }
        } catch (err: any) {
            const errorMessage =
                err.message || 'Failed to save credentials. Please try again.';

            setError(errorMessage);

            if (onLoginError) {
                onLoginError(errorMessage);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogout = () => {
        // Clear session but keep credentials if remembered
        CredentialManager.session.clear();
        setHasSession(false);
        setSuccess('');
        setError('');

        if (!rememberMe) {
            setPassword('');
        }
    };

    const handleClearSaved = () => {
        CredentialManager.clear();
        setUsername('');
        setPassword('');
        setRememberMe(false);
        setSuccess('Saved credentials cleared');
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !isLoading && !hasSession) {
            handleLogin();
        }
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="flex items-center">
                            <Lock className="mr-2 h-5 w-5" />
                            TMS Login
                        </CardTitle>
                        <CardDescription>
                            Enter your TMS credentials to start trading
                        </CardDescription>
                    </div>
                    {hasSession && (
                        <Badge variant="default" className="ml-2">
                            <CheckCircle className="mr-1 h-3 w-3" />
                            Connected
                        </Badge>
                    )}
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Security Notice */}
                <Alert>
                    <Shield className="h-4 w-4" />
                    <AlertTitle>Client-Side Storage</AlertTitle>
                    <AlertDescription className="text-xs">
                        Your credentials are encrypted and stored{' '}
                        <strong>only in your browser</strong>. They are never
                        sent to our servers.
                    </AlertDescription>
                </Alert>

                {/* Success Message */}
                {success && (
                    <Alert variant="default">
                        <CheckCircle className="h-4 w-4" />
                        <AlertTitle>Success</AlertTitle>
                        <AlertDescription>{success}</AlertDescription>
                    </Alert>
                )}

                {/* Error Message */}
                {error && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {!hasSession ? (
                    <>
                        {/* Username Input */}
                        <div className="space-y-2">
                            <Label htmlFor="tms-username">TMS Username</Label>
                            <div className="relative">
                                <User className="absolute top-3 left-3 h-4 w-4 text-gray-400" />
                                <Input
                                    id="tms-username"
                                    type="text"
                                    placeholder="Enter your TMS username"
                                    value={username}
                                    onChange={(e) =>
                                        setUsername(e.target.value)
                                    }
                                    onKeyPress={handleKeyPress}
                                    className="pl-10"
                                    disabled={isLoading}
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="space-y-2">
                            <Label htmlFor="tms-password">TMS Password</Label>
                            <div className="relative">
                                <Lock className="absolute top-3 left-3 h-4 w-4 text-gray-400" />
                                <Input
                                    id="tms-password"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Enter your TMS password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    onKeyPress={handleKeyPress}
                                    className="pr-10 pl-10"
                                    disabled={isLoading}
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Remember Me */}
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="remember-me"
                                checked={rememberMe}
                                onCheckedChange={(checked) =>
                                    setRememberMe(!!checked)
                                }
                                disabled={isLoading}
                            />
                            <Label
                                htmlFor="remember-me"
                                className="cursor-pointer text-sm font-normal"
                            >
                                Remember credentials (encrypted in browser)
                            </Label>
                        </div>

                        {/* Warning for Remember Me */}
                        {rememberMe && (
                            <Alert
                                variant="default"
                                className="border-yellow-300 bg-yellow-50 dark:bg-yellow-900/20"
                            >
                                <AlertCircle className="h-4 w-4 text-yellow-600" />
                                <AlertTitle className="text-yellow-800 dark:text-yellow-200">
                                    Security Notice
                                </AlertTitle>
                                <AlertDescription className="text-xs text-yellow-700 dark:text-yellow-300">
                                    Credentials will be AES-256 encrypted and
                                    stored in your browser only. Clear your
                                    browser data or use the "Clear Saved" button
                                    to remove them.
                                </AlertDescription>
                            </Alert>
                        )}

                        {/* Login Button */}
                        <div className="flex gap-2">
                            <Button
                                onClick={handleLogin}
                                disabled={isLoading}
                                className="flex-1"
                            >
                                {isLoading ? (
                                    <>
                                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                        Logging in...
                                    </>
                                ) : (
                                    <>
                                        <LogIn className="mr-2 h-4 w-4" />
                                        Login to TMS
                                    </>
                                )}
                            </Button>

                            {CredentialManager.hasStored() && (
                                <Button
                                    onClick={handleClearSaved}
                                    variant="outline"
                                    disabled={isLoading}
                                >
                                    Clear Saved
                                </Button>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="space-y-4">
                        <div className="rounded-lg bg-green-50 p-4 dark:bg-green-900/20">
                            <div className="flex items-center">
                                <CheckCircle className="mr-2 h-5 w-5 text-green-600" />
                                <div>
                                    <p className="font-semibold text-green-900 dark:text-green-100">
                                        TMS Session Active
                                    </p>
                                    <p className="text-sm text-green-700 dark:text-green-300">
                                        Logged in as:{' '}
                                        <strong>{username}</strong>
                                    </p>
                                </div>
                            </div>
                        </div>

                        <Button
                            onClick={handleLogout}
                            variant="outline"
                            className="w-full"
                        >
                            Logout from TMS
                        </Button>
                    </div>
                )}

                {/* Info */}
                <div className="text-xs text-gray-500 dark:text-gray-400">
                    <p>
                        🔒 Your credentials are encrypted with AES-256 and
                        stored locally in your browser only.
                    </p>
                    <p className="mt-1">
                        ⚠️ Never share your TMS credentials with anyone.
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
