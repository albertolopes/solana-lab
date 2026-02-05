import { type FC, useState, useEffect, useRef } from 'react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { ArrowDown, Loader2, ChevronDown, ExternalLink } from 'lucide-react';
import { NETWORK } from '../utils/constants';

interface Token {
    id: string;
    symbol: string;
    mint: string;
    decimals: number;
    logoURI?: string;
}

const TokenSelector: FC<{
    label: string;
    tokens: Token[];
    selectedMint: string;
    onSelect: (mint: string) => void;
    loading?: boolean;
    disabled?: boolean;
}> = ({ label, tokens, selectedMint, onSelect, loading, disabled }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const selectedToken = tokens.find(t => t.mint === selectedMint);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="space-y-2 relative" ref={containerRef}>
            <label className="text-sm text-gray-400 font-medium flex justify-between items-center">
                {label}
                {loading && <Loader2 className="w-3 h-3 animate-spin text-purple-400" />}
            </label>
            <button
                type="button"
                onClick={() => !disabled && setIsOpen(!isOpen)}
                disabled={disabled}
                className={`w-full bg-gray-900/50 hover:bg-gray-900 border border-gray-700 hover:border-purple-500/50 rounded-xl p-3 flex items-center justify-between transition-all group ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
                <div className="flex items-center gap-3">
                    {selectedToken ? (
                        <>
                            {selectedToken.logoURI ? (
                                <img src={selectedToken.logoURI} alt={selectedToken.symbol} className="w-6 h-6 rounded-full" />
                            ) : (
                                <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-[10px] font-bold">
                                    {selectedToken.symbol.slice(0, 2)}
                                </div>
                            )}
                            <span className="font-bold text-gray-200">{selectedToken.symbol}</span>
                        </>
                    ) : (
                        <span className="text-gray-500 text-sm">Select Token</span>
                    )}
                </div>
                <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''} group-hover:text-purple-400`} />
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl z-50 max-h-60 overflow-y-auto no-scrollbar backdrop-blur-xl">
                    {tokens.length > 0 ? (
                        <div className="p-1">
                            {tokens.map(token => (
                                <div
                                    key={token.mint}
                                    onClick={() => {
                                        onSelect(token.mint);
                                        setIsOpen(false);
                                    }}
                                    className={`flex items-center gap-3 p-3 hover:bg-gray-800 rounded-lg cursor-pointer transition-colors ${selectedMint === token.mint ? 'bg-gray-800/50' : ''}`}
                                >
                                    {token.logoURI ? (
                                        <img src={token.logoURI} alt={token.symbol} className="w-6 h-6 rounded-full" />
                                    ) : (
                                        <div className="w-6 h-6 rounded-full bg-gray-700 flex items-center justify-center text-[10px]">
                                            {token.symbol.slice(0, 2)}
                                        </div>
                                    )}
                                    <div className="flex flex-col">
                                        <span className="font-bold text-sm text-gray-200">{token.symbol}</span>
                                        <span className="text-[10px] text-gray-500 truncate max-w-[150px]">{token.mint.slice(0, 4)}...{token.mint.slice(-4)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-4 text-center text-xs text-gray-500">No tokens found</div>
                    )}
                </div>
            )}
        </div>
    );
};

export const DcaForm: FC = () => {
    const { publicKey, sendTransaction } = useWallet();
    const { connection } = useConnection();

    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const [balanceLoading, setBalanceLoading] = useState(false);
    const [botWallet, setBotWallet] = useState<string | null>(null);

    // Tokens from DB
    const [dbTokens, setDbTokens] = useState<Token[]>([]);

    // Form State
    const [inputMint, setInputMint] = useState('');
    const [outputMint, setOutputMint] = useState('');
    const [amount, setAmount] = useState('0.1');
    const [frequency, setFrequency] = useState('60');
    const [cycles, setCycles] = useState('5');

    // Available tokens with balance
    const [availableTokens, setAvailableTokens] = useState<Token[]>([]);

    // Fetch Supported Tokens
    useEffect(() => {
        const fetchTokens = async () => {
            try {
                const res = await fetch('/api/tokens');
                const data = await res.json();
                if (Array.isArray(data)) {
                    setDbTokens(data);
                    // Set defaults if active
                    if (data.length > 1) {
                        const usdc = data.find(t => t.symbol === 'USDC');
                        const sol = data.find(t => t.symbol === 'SOL');

                        // Try to default: SOL -> USDC
                        if (sol && usdc) {
                            if (!inputMint) setInputMint(sol.mint);
                            if (!outputMint) setOutputMint(usdc.mint);
                        } else {
                            if (!inputMint) setInputMint(data[0].mint);
                            if (!outputMint) setOutputMint(data[1]?.mint || data[0].mint);
                        }
                    }
                }
            } catch (error) {
                console.error("Failed to fetch tokens", error);
            }
        };
        fetchTokens();

        // Fetch Bot Wallet
        fetch('/api/config/bot-wallet')
            .then(async res => {
                const contentType = res.headers.get("content-type");
                if (!res.ok || !contentType?.includes("application/json")) {
                    const text = await res.text();
                    throw new Error(`Bot wallet fetch failed: ${res.status} ${res.statusText}. Response: ${text.slice(0, 100)}`);
                }
                return res.json();
            })
            .then(data => {
                if (data.publicKey) setBotWallet(data.publicKey);
            })
            .catch(err => {
                console.error("Error fetching bot wallet:", err);
                // Don't crash the whole app, just log it.
            });
    }, []);

    // Check Balances
    useEffect(() => {
        if (!publicKey || dbTokens.length === 0) {
            setAvailableTokens([]);
            return;
        }

        const fetchBalances = async () => {
            setBalanceLoading(true);
            try {
                // Fetch SOL balance
                const solBalance = await connection.getBalance(publicKey);
                const hasSol = solBalance > 0;

                // Fetch SPL Tokens
                const { value: accounts } = await connection.getParsedTokenAccountsByOwner(publicKey, {
                    programId: TOKEN_PROGRAM_ID
                });

                const tokensWithBalance = new Set<string>();
                // SOL Mint
                if (hasSol) tokensWithBalance.add('So11111111111111111111111111111111111111112');

                accounts.forEach(acc => {
                    const info = acc.account.data.parsed.info;
                    if (info.tokenAmount.uiAmount > 0) {
                        tokensWithBalance.add(info.mint);
                    }
                });

                const filtered = dbTokens.filter(t => tokensWithBalance.has(t.mint));
                setAvailableTokens(filtered);

            } catch (err) {
                console.error("Error fetching balances:", err);
            } finally {
                setBalanceLoading(false);
            }
        };

        fetchBalances();
    }, [publicKey, connection, dbTokens]);

    const handleCreateDca = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!publicKey || !botWallet) {
            setStatus("Error: Wallet not connected or Bot System offline.");
            return;
        }

        setIsLoading(true);
        setStatus('Initializing...');

        try {
            const inputToken = dbTokens.find(t => t.mint === inputMint);
            if (!inputToken) throw new Error("Input token not found");

            const amountSmallest = Math.round(parseFloat(amount) * Math.pow(10, inputToken.decimals));
            const totalCost = BigInt(amountSmallest) * BigInt(cycles);

            // 1. Create Deposit Transaction
            setStatus('Please confirm deposit transaction...');

            const transaction = new Transaction();
            const { blockhash } = await connection.getLatestBlockhash();
            transaction.recentBlockhash = blockhash;
            transaction.feePayer = publicKey;

            if (inputToken.symbol === 'SOL') {
                transaction.add(
                    SystemProgram.transfer({
                        fromPubkey: publicKey,
                        toPubkey: new PublicKey(botWallet),
                        lamports: totalCost // Total amount for all cycles
                    })
                );
            } else {
                throw new Error("Only SOL input currently supported for Custodial Deposit MVP. Please select SOL.");
            }

            const signature = await sendTransaction(transaction, connection);

            setStatus('Deposit Sent! Creating Strategy...');

            const response = await fetch('/api/dca', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userPublicKey: publicKey.toBase58(),
                    inputMint,
                    outputMint,
                    amount: amountSmallest.toString(),
                    frequency,
                    cycles,
                    depositTxSignature: signature
                })
            });

            const contentType = response.headers.get("content-type");
            if (!response.ok) {
                if (contentType?.includes("application/json")) {
                    const data = await response.json();
                    throw new Error(data.error || 'Failed to save schedule');
                } else {
                    const text = await response.text();
                    throw new Error(`Server error (${response.status}): ${text.slice(0, 100)}`);
                }
            }

            const data = await response.json();
            setStatus(`Success! Schedule Saved. ID: ${data.scheduleId}`);
        } catch (error: any) {
            console.error(error);
            setStatus(`Error: ${error.message}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full max-w-md mx-auto relative group">
            {/* Glow Effect */}
            <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-600/30 to-purple-600/30 rounded-3xl blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>

            <div className="relative bg-gray-900/90 backdrop-blur-xl rounded-2xl p-6 shadow-2xl border border-gray-800">
                <h2 className="text-2xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500 flex items-center gap-2">
                    Setup DCA
                    {status && status.startsWith('Success') && <span className="text-xs bg-green-500/20 text-green-400 px-2 py-1 rounded ml-auto">Active</span>}
                </h2>

                <form onSubmit={handleCreateDca} className="space-y-6">
                    {/* Spending Section */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-1 space-y-2">
                            <label className="text-sm text-gray-400 font-medium">Selling Amount</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                className="w-full bg-gray-900/50 border border-gray-700 rounded-xl p-3 focus:ring-2 focus:ring-purple-500 outline-none transition text-lg font-mono placeholder-gray-600"
                                placeholder="0.00"
                            />
                        </div>
                        <div className="w-[140px]">
                            <TokenSelector
                                label="Token"
                                tokens={availableTokens.length > 0 ? availableTokens : dbTokens}
                                selectedMint={inputMint}
                                onSelect={setInputMint}
                                loading={balanceLoading}
                                disabled={availableTokens.length === 0}
                            />
                        </div>
                    </div>

                    {/* Devnet Help Section */}
                    {availableTokens.length === 0 && publicKey && NETWORK === 'devnet' && (
                        <div className="bg-blue-900/20 p-4 rounded-xl border border-blue-500/30 text-sm space-y-3">
                            <div className="flex items-start gap-3">
                                <div className="p-2 bg-blue-500/10 rounded-lg">
                                    <ExternalLink className="w-4 h-4 text-blue-400" />
                                </div>
                                <div className="space-y-1">
                                    <p className="font-bold text-blue-200">Waiting for funds?</p>
                                    <p className="text-gray-400 text-xs">
                                        Devnet requires fake SOL to run key functions.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={async () => {
                                        if (!publicKey) return;
                                        try {
                                            setStatus('Requesting Airdrop...');
                                            await connection.requestAirdrop(publicKey, 1000000000);
                                            setStatus('Airdrop Success! Refreshing...');
                                            setTimeout(() => window.location.reload(), 2000);
                                        } catch (e: any) {
                                            if (e.message.includes('429')) {
                                                setStatus('Rate Limited (429). Try faucet.solana.com');
                                            } else {
                                                setStatus(`Failed: ${e.message}`);
                                            }
                                        }
                                    }}
                                    className="bg-blue-600/80 hover:bg-blue-600 text-white py-2 px-3 rounded-lg text-xs font-medium transition text-center"
                                >
                                    Quick Airdrop
                                </button>
                                <a
                                    href="https://faucet.solana.com/"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 py-2 px-3 rounded-lg text-xs font-medium transition text-center flex items-center justify-center gap-1"
                                >
                                    Solana Faucet <ExternalLink className="w-3 h-3" />
                                </a>
                            </div>
                        </div>
                    )}

                    <div className="flex justify-center -my-3 z-10 relative">
                        <div className="bg-gray-800 p-2 rounded-full border border-gray-700 shadow-xl">
                            <ArrowDown className="w-5 h-5 text-gray-400" />
                        </div>
                    </div>

                    {/* Buying Section */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-1 space-y-2">
                            <label className="text-sm text-gray-400 font-medium">Buying Asset</label>
                            <div className="w-full bg-gray-900/30 border border-gray-700/50 rounded-xl p-3 text-gray-500 text-sm flex items-center h-[50px] italic">
                                Automatically calculated
                            </div>
                        </div>
                        <div className="w-[140px]">
                            <TokenSelector
                                label="Receive"
                                tokens={dbTokens}
                                selectedMint={outputMint}
                                onSelect={setOutputMint}
                            />
                        </div>
                    </div>

                    {/* Settings */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm text-gray-400 font-medium">Frequency (sec)</label>
                            <input
                                type="number"
                                value={frequency}
                                onChange={(e) => setFrequency(e.target.value)}
                                className="w-full bg-gray-900/50 border border-gray-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-500 font-mono text-sm"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm text-gray-400 font-medium">Total Cycles</label>
                            <input
                                type="number"
                                value={cycles}
                                onChange={(e) => setCycles(e.target.value)}
                                className="w-full bg-gray-900/50 border border-gray-700 rounded-xl p-3 outline-none focus:ring-2 focus:ring-purple-500 font-mono text-sm"
                            />
                        </div>
                    </div>



                    <button
                        type="submit"
                        disabled={!publicKey || isLoading || !botWallet}
                        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-purple-900/20 transition-all flex justify-center items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                        {isLoading ? <Loader2 className="animate-spin" /> : 'Create DCA Schedule'}
                    </button>

                    {status && (
                        <div className={`p-4 rounded-xl text-sm break-all font-medium animate-in fade-in slide-in-from-top-2 ${status.startsWith('Error') || status.startsWith('Failed') ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'}`}>
                            {status}
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}
