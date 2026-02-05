import { type FC, useEffect, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Loader2, PauseCircle, PlayCircle } from 'lucide-react';

interface Schedule {
    id: string;
    inputMint: string;
    outputMint: string;
    amountPerCycle: string;
    frequencySeconds: number;
    totalCycles: number;
    cyclesExecuted: number;
    isActive: boolean;
    createdAt: string;
    history: any[];
}

export const Dashboard: FC = () => {
    const { publicKey } = useWallet();
    const [schedules, setSchedules] = useState<Schedule[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!publicKey) return;

        const fetchSchedules = async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/dca?publicKey=${publicKey.toBase58()}`);
                const contentType = res.headers.get("content-type");

                if (!res.ok) {
                    const text = await res.text();
                    console.error(`Failed to fetch schedules: ${res.status}. Response: ${text.slice(0, 100)}`);
                    return;
                }

                if (!contentType?.includes("application/json")) {
                    const text = await res.text();
                    console.error(`Expected JSON but got ${contentType}. Response: ${text.slice(0, 100)}`);
                    return;
                }

                const data = await res.json();
                if (data.success) {
                    setSchedules(data.dcas);
                }
            } catch (error) {
                console.error("Error fetching schedules:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchSchedules();
        const interval = setInterval(fetchSchedules, 10000); // Poll every 10s
        return () => clearInterval(interval);
    }, [publicKey]);

    const toggleSchedule = async (id: string, currentStatus: boolean) => {
        try {
            await fetch(`/api/dca/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isActive: !currentStatus })
            });
            // Optimistic update
            setSchedules(prev => prev.map(s => s.id === id ? { ...s, isActive: !currentStatus } : s));
        } catch (error) {
            console.error("Error updating schedule:", error);
        }
    };

    if (!publicKey) return <div className="text-center text-gray-500 mt-10">Connect Wallet to view Dashboard</div>;

    return (
        <div className="w-full max-w-4xl mx-auto p-4 space-y-6">
            <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
                My Dashboard
            </h2>

            {loading && schedules.length === 0 && (
                <div className="flex justify-center"><Loader2 className="animate-spin" /></div>
            )}

            <div className="grid gap-4">
                {schedules.map(schedule => (
                    <div key={schedule.id} className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-purple-500/50 transition">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-bold text-white">{schedule.inputMint.slice(0, 4)}...</span>
                                    <span className="text-gray-400">→</span>
                                    <span className="text-lg font-bold text-purple-400">{schedule.outputMint.slice(0, 4)}...</span>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">ID: {schedule.id}</p>
                            </div>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => toggleSchedule(schedule.id, schedule.isActive)}
                                    className={`p-2 rounded-lg ${schedule.isActive ? 'bg-yellow-900/20 text-yellow-500' : 'bg-green-900/20 text-green-500'}`}
                                >
                                    {schedule.isActive ? <PauseCircle /> : <PlayCircle />}
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 text-sm mb-4">
                            <div className="bg-gray-900 p-3 rounded-lg">
                                <p className="text-gray-500 mb-1">Progress</p>
                                <p className="font-mono">{schedule.cyclesExecuted} / {schedule.totalCycles}</p>
                            </div>
                            <div className="bg-gray-900 p-3 rounded-lg">
                                <p className="text-gray-500 mb-1">Amount</p>
                                <p className="font-mono">{schedule.amountPerCycle}</p>
                            </div>
                            <div className="bg-gray-900 p-3 rounded-lg">
                                <p className="text-gray-500 mb-1">Status</p>
                                <p className={`font-bold ${schedule.isActive ? 'text-green-400' : 'text-gray-500'}`}>
                                    {schedule.isActive ? 'ACTIVE' : 'PAUSED'}
                                </p>
                            </div>
                        </div>

                        {schedule.history.length > 0 && (
                            <div className="mt-4 border-t border-gray-700 pt-4">
                                <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Recent Activity</h4>
                                <div className="space-y-2">
                                    {schedule.history.slice(0, 3).map((h: any) => (
                                        <div key={h.id} className="flex justify-between text-xs bg-gray-900/50 p-2 rounded">
                                            <span className={h.status === 'SUCCESS' ? 'text-green-400' : 'text-red-400'}>
                                                {h.status}
                                            </span>
                                            <span className="font-mono text-gray-500">
                                                {new Date(h.timestamp).toLocaleString()}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}
