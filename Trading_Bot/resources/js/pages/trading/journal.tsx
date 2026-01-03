import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import TradingLayout from '@/layouts/trading-layout';
import { Head } from '@inertiajs/react';
import {
    ArrowDownIcon,
    ArrowUpIcon,
    BookOpenIcon,
    DollarSignIcon,
    PlusIcon,
    SearchIcon,
    TrendingUpIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

interface JournalEntry {
    id: number;
    date: string;
    title: string;
    content: string;
    mood?: 'positive' | 'neutral' | 'negative';
    tags?: string[];
}

interface LedgerEntry {
    id: number;
    date: string;
    description: string;
    category: 'bank' | 'stocks' | 'broker';
    debit: number;
    credit: number;
}

interface LedgerBalance {
    bank: number;
    stocks: number;
    broker: number;
}

interface Props {
    // Props for when we connect to backend
    // holdings?: Holding[];
    // portfolioSummary?: { total_value: number; total_cost: number };
}

export default function Journal() {
    const [activeTab, setActiveTab] = useState<'journal' | 'ledger'>('journal');
    const [searchQuery, setSearchQuery] = useState('');
    const [showAddForm, setShowAddForm] = useState(false);
    const [showAddLedger, setShowAddLedger] = useState(false);
    const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
    const [ledgerBalance, setLedgerBalance] = useState<LedgerBalance>({
        bank: 0,
        stocks: 0,
        broker: 0,
    });
    const [loading, setLoading] = useState(false);
    const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
    const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
    const [sortBy, setSortBy] = useState<'date' | 'mood'>('date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
    const [filterMood, setFilterMood] = useState<string>('all');
    const [newEntry, setNewEntry] = useState({
        title: '',
        content: '',
        mood: 'neutral' as 'positive' | 'neutral' | 'negative',
    });
    const [newLedgerEntry, setNewLedgerEntry] = useState({
        description: '',
        category: 'bank' as 'bank' | 'stocks' | 'broker',
        debit: 0,
        credit: 0,
        date: new Date().toISOString().split('T')[0],
    });

    // Load journal entries on mount
    useEffect(() => {
        if (activeTab === 'journal') {
            fetchJournalEntries();
        }
    }, [activeTab]);

    // Load ledger data from backend
    useEffect(() => {
        if (activeTab === 'ledger') {
            fetchLedgerData();
        }
    }, [activeTab]);

    const fetchJournalEntries = async () => {
        setLoading(true);
        try {
            const response = await fetch('/trading/journal');
            const data = await response.json();
            if (data.success) {
                setJournalEntries(data.entries || []);
            }
        } catch (error) {
            console.error('Error fetching journal entries:', error);
            // Use mock data as fallback
            setJournalEntries(mockEntries);
        } finally {
            setLoading(false);
        }
    };

    const fetchLedgerData = async () => {
        setLoading(true);
        try {
            // Fetch entries
            const entriesResponse = await fetch('/trading/ledger');
            const entriesData = await entriesResponse.json();
            setLedgerEntries(entriesData.data || []);

            // Fetch balances
            const balancesResponse = await fetch('/trading/ledger/balances');
            const balancesData = await balancesResponse.json();
            setLedgerBalance({
                bank: balancesData.bank || 0,
                stocks: balancesData.stocks || 0,
                broker: balancesData.broker || 0,
            });
        } catch (error) {
            console.error('Error fetching ledger data:', error);
        } finally {
            setLoading(false);
        }
    };

    // Mock data - replace with actual backend data
    const mockEntries: JournalEntry[] = [
        {
            id: 1,
            date: '2025-12-25',
            title: 'NABIL Trade Analysis',
            content:
                'Bought 10 shares at Rs. 483. The banking sector is showing strong momentum. Need to watch resistance at Rs. 520.',
            mood: 'positive',
            tags: ['NABIL', 'Banking', 'Long Position'],
        },
        {
            id: 2,
            date: '2025-12-24',
            title: 'Portfolio Review',
            content:
                'Overall portfolio down 5.78%. GBIME is the weakest performer. Considering stop-loss at current levels.',
            mood: 'negative',
            tags: ['Portfolio', 'Review', 'Risk Management'],
        },
    ];

    // Sort and filter entries
    const sortedAndFilteredEntries = journalEntries
        .filter((entry) => {
            const matchesSearch =
                entry.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                entry.content.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesMood =
                filterMood === 'all' || entry.mood === filterMood;
            return matchesSearch && matchesMood;
        })
        .sort((a, b) => {
            if (sortBy === 'date') {
                const dateA = new Date(a.date).getTime();
                const dateB = new Date(b.date).getTime();
                return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
            } else {
                const moodOrder = { positive: 3, neutral: 2, negative: 1 };
                const moodA = moodOrder[a.mood || 'neutral'];
                const moodB = moodOrder[b.mood || 'neutral'];
                return sortOrder === 'asc' ? moodA - moodB : moodB - moodA;
            }
        });

    const handleAddEntry = async () => {
        setLoading(true);
        try {
            const response = await fetch('/trading/journal', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    title: newEntry.title,
                    content: newEntry.content,
                    mood: newEntry.mood,
                    date: new Date().toISOString().split('T')[0],
                }),
            });

            if (response.ok) {
                setShowAddForm(false);
                setNewEntry({ title: '', content: '', mood: 'neutral' });
                fetchJournalEntries();
            } else {
                alert('Failed to add entry');
            }
        } catch (error) {
            console.error('Error adding entry:', error);
            alert('Failed to add entry');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateEntry = async () => {
        if (!editingEntry) return;
        setLoading(true);
        try {
            const response = await fetch(
                `/trading/journal/${editingEntry.id}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN':
                            document
                                .querySelector('meta[name="csrf-token"]')
                                ?.getAttribute('content') || '',
                    },
                    body: JSON.stringify(newEntry),
                },
            );

            if (response.ok) {
                setEditingEntry(null);
                setShowAddForm(false);
                setNewEntry({ title: '', content: '', mood: 'neutral' });
                fetchJournalEntries();
            } else {
                alert('Failed to update entry');
            }
        } catch (error) {
            console.error('Error updating entry:', error);
            alert('Failed to update entry');
        } finally {
            setLoading(false);
        }
    };

    const handleEditEntry = (entry: JournalEntry) => {
        setEditingEntry(entry);
        setNewEntry({
            title: entry.title,
            content: entry.content,
            mood: entry.mood || 'neutral',
        });
        setShowAddForm(true);
    };

    const handleDeleteEntry = async (id: number) => {
        if (!confirm('Are you sure you want to delete this entry?')) return;
        setLoading(true);
        try {
            const response = await fetch(`/trading/journal/${id}`, {
                method: 'DELETE',
                headers: {
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
            });

            if (response.ok) {
                fetchJournalEntries();
            } else {
                alert('Failed to delete entry');
            }
        } catch (error) {
            console.error('Error deleting entry:', error);
            alert('Failed to delete entry');
        } finally {
            setLoading(false);
        }
    };

    const handleAddLedgerEntry = async () => {
        setLoading(true);
        try {
            const response = await fetch('/trading/ledger', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN':
                        document
                            .querySelector('meta[name="csrf-token"]')
                            ?.getAttribute('content') || '',
                },
                body: JSON.stringify({
                    description: newLedgerEntry.description,
                    category: newLedgerEntry.category,
                    debit: newLedgerEntry.debit,
                    credit: newLedgerEntry.credit,
                    date: newLedgerEntry.date,
                }),
            });

            if (response.ok) {
                setShowAddLedger(false);
                setNewLedgerEntry({
                    description: '',
                    category: 'bank',
                    debit: 0,
                    credit: 0,
                    date: new Date().toISOString().split('T')[0],
                });
                fetchLedgerData(); // Reload data
            } else {
                const error = await response.json();
                alert(error.message || 'Failed to add entry');
            }
        } catch (error) {
            console.error('Error adding ledger entry:', error);
            alert('Failed to add entry');
        } finally {
            setLoading(false);
        }
    };

    const getMoodColor = (mood?: string) => {
        switch (mood) {
            case 'positive':
                return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-200';
            case 'negative':
                return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-200';
            default:
                return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200';
        }
    };

    const getCategoryColor = (category: string) => {
        switch (category) {
            case 'bank':
                return 'bg-blue-50 dark:bg-blue-900 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-700';
            case 'stocks':
                return 'bg-green-50 dark:bg-green-900 text-green-800 dark:text-green-200 border-green-200 dark:border-green-700';
            case 'broker':
                return 'bg-purple-50 dark:bg-purple-900 text-purple-800 dark:text-purple-200 border-purple-200 dark:border-purple-700';
            default:
                return 'bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200';
        }
    };

    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'bank':
                return '🏦';
            case 'stocks':
                return '📈';
            case 'broker':
                return '💼';
            default:
                return '📋';
        }
    };

    const getCategoryBadgeColor = (category: string) => {
        switch (category) {
            case 'bank':
                return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
            case 'stocks':
                return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
            case 'broker':
                return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
            default:
                return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
        }
    };

    return (
        <TradingLayout title="Trading Journal">
            <Head title="Trading Journal" />

            <div className="p-6">
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                        Trading Journal & Ledger
                    </h1>
                    <p className="mt-2 text-gray-600 dark:text-gray-400">
                        Document your trades and track your money flow
                    </p>
                </div>

                {/* Tab Navigation */}
                <div className="mb-6 flex gap-2 border-b border-gray-200 dark:border-gray-700">
                    <button
                        onClick={() => setActiveTab('journal')}
                        className={`px-4 py-2 font-medium transition-colors ${
                            activeTab === 'journal'
                                ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
                                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                        }`}
                    >
                        <BookOpenIcon className="mr-2 inline h-4 w-4" />
                        Trading Notes
                    </button>
                    <button
                        onClick={() => setActiveTab('ledger')}
                        className={`px-4 py-2 font-medium transition-colors ${
                            activeTab === 'ledger'
                                ? 'border-b-2 border-blue-500 text-blue-600 dark:text-blue-400'
                                : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                        }`}
                    >
                        <DollarSignIcon className="mr-2 inline h-4 w-4" />
                        Money Ledger
                    </button>
                </div>

                {/* JOURNAL TAB */}
                {activeTab === 'journal' && (
                    <>
                        {/* Add Entry Form */}
                        {showAddForm ? (
                            <Card className="mb-6">
                                <CardHeader>
                                    <CardTitle>
                                        {editingEntry
                                            ? 'Edit Journal Entry'
                                            : 'New Journal Entry'}
                                    </CardTitle>
                                    <CardDescription>
                                        {editingEntry
                                            ? 'Update your trading notes'
                                            : 'Record your trading thoughts and observations'}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        <div>
                                            <Label htmlFor="title">Title</Label>
                                            <Input
                                                id="title"
                                                value={newEntry.title}
                                                onChange={(e) =>
                                                    setNewEntry({
                                                        ...newEntry,
                                                        title: e.target.value,
                                                    })
                                                }
                                                placeholder="e.g., NABIL Trade Analysis"
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="content">
                                                Notes
                                            </Label>
                                            <Textarea
                                                id="content"
                                                value={newEntry.content}
                                                onChange={(e) =>
                                                    setNewEntry({
                                                        ...newEntry,
                                                        content: e.target.value,
                                                    })
                                                }
                                                placeholder="Write your analysis, learnings, or observations..."
                                                rows={6}
                                            />
                                        </div>
                                        <div>
                                            <Label htmlFor="mood">Mood</Label>
                                            <select
                                                id="mood"
                                                value={newEntry.mood}
                                                onChange={(e) =>
                                                    setNewEntry({
                                                        ...newEntry,
                                                        mood: e.target.value as
                                                            | 'positive'
                                                            | 'neutral'
                                                            | 'negative',
                                                    })
                                                }
                                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                                            >
                                                <option value="positive">
                                                    😊 Positive
                                                </option>
                                                <option value="neutral">
                                                    😐 Neutral
                                                </option>
                                                <option value="negative">
                                                    😞 Negative
                                                </option>
                                            </select>
                                        </div>
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    setShowAddForm(false);
                                                    setEditingEntry(null);
                                                    setNewEntry({
                                                        title: '',
                                                        content: '',
                                                        mood: 'neutral',
                                                    });
                                                }}
                                                disabled={loading}
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                onClick={
                                                    editingEntry
                                                        ? handleUpdateEntry
                                                        : handleAddEntry
                                                }
                                                disabled={
                                                    loading ||
                                                    !newEntry.title ||
                                                    !newEntry.content
                                                }
                                            >
                                                {loading
                                                    ? 'Saving...'
                                                    : editingEntry
                                                      ? 'Update Entry'
                                                      : 'Save Entry'}
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card className="mb-6">
                                <CardContent className="pt-6">
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <div className="flex flex-1 gap-3">
                                                <div className="relative max-w-md flex-1">
                                                    <SearchIcon className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                                    <Input
                                                        type="text"
                                                        placeholder="Search entries..."
                                                        value={searchQuery}
                                                        onChange={(e) =>
                                                            setSearchQuery(
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="pl-10"
                                                    />
                                                </div>
                                                <select
                                                    value={filterMood}
                                                    onChange={(e) =>
                                                        setFilterMood(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                                                >
                                                    <option value="all">
                                                        All Moods
                                                    </option>
                                                    <option value="positive">
                                                        😊 Positive
                                                    </option>
                                                    <option value="neutral">
                                                        😐 Neutral
                                                    </option>
                                                    <option value="negative">
                                                        😞 Negative
                                                    </option>
                                                </select>
                                                <select
                                                    value={sortBy}
                                                    onChange={(e) =>
                                                        setSortBy(
                                                            e.target.value as
                                                                | 'date'
                                                                | 'mood',
                                                        )
                                                    }
                                                    className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                                                >
                                                    <option value="date">
                                                        Sort by Date
                                                    </option>
                                                    <option value="mood">
                                                        Sort by Mood
                                                    </option>
                                                </select>
                                                <Button
                                                    variant="outline"
                                                    size="icon"
                                                    onClick={() =>
                                                        setSortOrder(
                                                            sortOrder === 'asc'
                                                                ? 'desc'
                                                                : 'asc',
                                                        )
                                                    }
                                                    title={
                                                        sortOrder === 'asc'
                                                            ? 'Ascending'
                                                            : 'Descending'
                                                    }
                                                >
                                                    {sortOrder === 'asc'
                                                        ? '↑'
                                                        : '↓'}
                                                </Button>
                                            </div>
                                            <Button
                                                onClick={() =>
                                                    setShowAddForm(true)
                                                }
                                            >
                                                <PlusIcon className="mr-2 h-4 w-4" />
                                                New Entry
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Journal Entries */}
                        <div className="space-y-4">
                            {loading ? (
                                <Card>
                                    <CardContent className="py-12 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">
                                            Loading entries...
                                        </p>
                                    </CardContent>
                                </Card>
                            ) : sortedAndFilteredEntries.length === 0 ? (
                                <Card>
                                    <CardContent className="py-12 text-center">
                                        <BookOpenIcon className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                                        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                                            No journal entries yet
                                        </h3>
                                        <p className="mb-4 text-gray-600 dark:text-gray-400">
                                            Start documenting your trading
                                            journey
                                        </p>
                                        <Button
                                            onClick={() => setShowAddForm(true)}
                                        >
                                            <PlusIcon className="mr-2 h-4 w-4" />
                                            Create First Entry
                                        </Button>
                                    </CardContent>
                                </Card>
                            ) : (
                                sortedAndFilteredEntries.map((entry) => (
                                    <Card key={entry.id}>
                                        <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <CardTitle className="text-xl">
                                                        {entry.title}
                                                    </CardTitle>
                                                    <CardDescription>
                                                        {new Date(
                                                            entry.date,
                                                        ).toLocaleDateString(
                                                            'en-US',
                                                            {
                                                                weekday: 'long',
                                                                year: 'numeric',
                                                                month: 'long',
                                                                day: 'numeric',
                                                            },
                                                        )}
                                                    </CardDescription>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    {entry.mood && (
                                                        <div
                                                            className={`rounded-full border px-3 py-1 text-xs font-semibold ${getMoodColor(entry.mood)}`}
                                                        >
                                                            {entry.mood ===
                                                                'positive' &&
                                                                '😊 Positive'}
                                                            {entry.mood ===
                                                                'neutral' &&
                                                                '😐 Neutral'}
                                                            {entry.mood ===
                                                                'negative' &&
                                                                '😞 Negative'}
                                                        </div>
                                                    )}
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleEditEntry(
                                                                entry,
                                                            )
                                                        }
                                                    >
                                                        Edit
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() =>
                                                            handleDeleteEntry(
                                                                entry.id,
                                                            )
                                                        }
                                                        className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                                                    >
                                                        Delete
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                                                {entry.content}
                                            </p>
                                            {entry.tags &&
                                                entry.tags.length > 0 && (
                                                    <div className="mt-4 flex flex-wrap gap-2">
                                                        {entry.tags.map(
                                                            (tag) => (
                                                                <span
                                                                    key={tag}
                                                                    className="rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                                                                >
                                                                    {tag}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                )}
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </div>
                    </>
                )}

                {/* LEDGER TAB */}
                {activeTab === 'ledger' && (
                    <>
                        {/* Info Banner */}
                        <Card className="mb-6 border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
                            <CardContent className="pt-6">
                                <div className="flex items-start gap-3">
                                    <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-900">
                                        <span className="text-xl">💡</span>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-amber-900 dark:text-amber-100">
                                            Manual Ledger (Temporary)
                                        </h3>
                                        <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
                                            This ledger currently uses mock
                                            data. In the next phase, it will
                                            automatically sync with your
                                            Portfolio Holdings to show real-time
                                            stock values and auto-record
                                            transactions after each trade
                                            execution.
                                        </p>
                                        <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                                            <strong>Note:</strong> Stocks Value
                                            here represents cash spent on
                                            purchases. For actual market value,
                                            check the{' '}
                                            <a
                                                href="/trading/portfolio"
                                                className="underline hover:text-amber-900 dark:hover:text-amber-100"
                                            >
                                                Portfolio page
                                            </a>
                                            .
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Balance Cards */}
                        <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                            <Card className="border-blue-200 dark:border-blue-800">
                                <CardContent className="pt-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Bank Balance
                                            </p>
                                            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                                                Rs.{' '}
                                                {ledgerBalance.bank.toLocaleString()}
                                            </p>
                                        </div>
                                        <div className="rounded-lg bg-blue-100 p-3 dark:bg-blue-900">
                                            <DollarSignIcon className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                            <Card className="border-green-200 dark:border-green-800">
                                <CardContent className="pt-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Stocks Cost Basis
                                            </p>
                                            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                                                Rs.{' '}
                                                {ledgerBalance.stocks.toLocaleString()}
                                            </p>
                                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                                Cash spent on purchases
                                            </p>
                                        </div>
                                        <div className="rounded-lg bg-green-100 p-3 dark:bg-green-900">
                                            <TrendingUpIcon className="h-6 w-6 text-green-600 dark:text-green-400" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                            <Card className="border-purple-200 dark:border-purple-800">
                                <CardContent className="pt-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Broker Balance
                                            </p>
                                            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
                                                Rs.{' '}
                                                {ledgerBalance.broker.toLocaleString()}
                                            </p>
                                        </div>
                                        <div className="rounded-lg bg-purple-100 p-3 dark:bg-purple-900">
                                            <DollarSignIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Add Ledger Entry Form */}
                        {showAddLedger ? (
                            <Card className="mb-6">
                                <CardContent className="pt-6">
                                    <div className="space-y-3">
                                        {/* Row 1: Date, Category, Type, Amount */}
                                        <div className="grid grid-cols-12 gap-3">
                                            <div className="col-span-3">
                                                <Input
                                                    type="date"
                                                    value={newLedgerEntry.date}
                                                    onChange={(e) =>
                                                        setNewLedgerEntry({
                                                            ...newLedgerEntry,
                                                            date: e.target
                                                                .value,
                                                        })
                                                    }
                                                />
                                            </div>
                                            <div className="col-span-3">
                                                <select
                                                    value={
                                                        newLedgerEntry.category
                                                    }
                                                    onChange={(e) =>
                                                        setNewLedgerEntry({
                                                            ...newLedgerEntry,
                                                            category: e.target
                                                                .value as
                                                                | 'bank'
                                                                | 'stocks'
                                                                | 'broker',
                                                        })
                                                    }
                                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                                >
                                                    <option value="bank">
                                                        🏦 Bank
                                                    </option>
                                                    <option value="stocks">
                                                        📈 Stocks
                                                    </option>
                                                    <option value="broker">
                                                        💼 Broker
                                                    </option>
                                                </select>
                                            </div>
                                            <div className="col-span-3">
                                                <select
                                                    value={
                                                        newLedgerEntry.debit > 0
                                                            ? 'debit'
                                                            : 'credit'
                                                    }
                                                    onChange={(e) => {
                                                        const isDebit =
                                                            e.target.value ===
                                                            'debit';
                                                        const currentAmount =
                                                            newLedgerEntry.debit >
                                                            0
                                                                ? newLedgerEntry.debit
                                                                : newLedgerEntry.credit;
                                                        setNewLedgerEntry({
                                                            ...newLedgerEntry,
                                                            debit: isDebit
                                                                ? currentAmount
                                                                : 0,
                                                            credit: isDebit
                                                                ? 0
                                                                : currentAmount,
                                                        });
                                                    }}
                                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                                >
                                                    <option value="debit">
                                                        💰 In
                                                    </option>
                                                    <option value="credit">
                                                        💸 Out
                                                    </option>
                                                </select>
                                            </div>
                                            <div className="col-span-3">
                                                <Input
                                                    type="number"
                                                    placeholder="Amount"
                                                    value={
                                                        newLedgerEntry.debit > 0
                                                            ? newLedgerEntry.debit
                                                            : newLedgerEntry.credit
                                                    }
                                                    onChange={(e) => {
                                                        const value =
                                                            parseFloat(
                                                                e.target.value,
                                                            ) || 0;
                                                        if (
                                                            newLedgerEntry.debit >
                                                                0 ||
                                                            newLedgerEntry.credit ===
                                                                0
                                                        ) {
                                                            setNewLedgerEntry({
                                                                ...newLedgerEntry,
                                                                debit: value,
                                                                credit: 0,
                                                            });
                                                        } else {
                                                            setNewLedgerEntry({
                                                                ...newLedgerEntry,
                                                                credit: value,
                                                                debit: 0,
                                                            });
                                                        }
                                                    }}
                                                    min="0"
                                                    step="0.01"
                                                />
                                            </div>
                                        </div>

                                        {/* Row 2: Description and Actions */}
                                        <div className="flex gap-3">
                                            <Input
                                                placeholder="Description (e.g., Bought 10 NABIL @ Rs. 483)"
                                                value={
                                                    newLedgerEntry.description
                                                }
                                                onChange={(e) =>
                                                    setNewLedgerEntry({
                                                        ...newLedgerEntry,
                                                        description:
                                                            e.target.value,
                                                    })
                                                }
                                                className="flex-1"
                                            />
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    setShowAddLedger(false);
                                                    setNewLedgerEntry({
                                                        description: '',
                                                        category: 'bank',
                                                        debit: 0,
                                                        credit: 0,
                                                        date: new Date()
                                                            .toISOString()
                                                            .split('T')[0],
                                                    });
                                                }}
                                                disabled={loading}
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                onClick={handleAddLedgerEntry}
                                                disabled={
                                                    loading ||
                                                    !newLedgerEntry.description ||
                                                    (newLedgerEntry.debit ===
                                                        0 &&
                                                        newLedgerEntry.credit ===
                                                            0)
                                                }
                                            >
                                                {loading ? 'Adding...' : 'Add'}
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ) : (
                            <Card className="mb-6">
                                <CardContent className="pt-6">
                                    <Button
                                        onClick={() => setShowAddLedger(true)}
                                        className="w-full sm:w-auto"
                                    >
                                        <PlusIcon className="mr-2 h-4 w-4" />
                                        Add Transaction
                                    </Button>
                                </CardContent>
                            </Card>
                        )}

                        {/* Ledger Table */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Transaction History</CardTitle>
                                <CardDescription>
                                    All money movements across bank, stocks, and
                                    broker
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {loading ? (
                                    <div className="py-12 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">
                                            Loading...
                                        </p>
                                    </div>
                                ) : ledgerEntries.length === 0 ? (
                                    <div className="py-12 text-center">
                                        <DollarSignIcon className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                                        <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                                            No transactions yet
                                        </h3>
                                        <p className="mb-4 text-gray-600 dark:text-gray-400">
                                            Start tracking your money flow
                                        </p>
                                        <Button
                                            onClick={() =>
                                                setShowAddLedger(true)
                                            }
                                        >
                                            <PlusIcon className="mr-2 h-4 w-4" />
                                            Add First Transaction
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-sm">
                                            <thead>
                                                <tr className="border-b border-gray-200 dark:border-gray-700">
                                                    <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">
                                                        Date
                                                    </th>
                                                    <th className="px-4 py-3 text-left font-semibold text-gray-700 dark:text-gray-300">
                                                        Description
                                                    </th>
                                                    <th className="px-4 py-3 text-center font-semibold text-gray-700 dark:text-gray-300">
                                                        Category
                                                    </th>
                                                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                                                        Debit (In)
                                                    </th>
                                                    <th className="px-4 py-3 text-right font-semibold text-gray-700 dark:text-gray-300">
                                                        Credit (Out)
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {ledgerEntries.map((entry) => (
                                                    <tr
                                                        key={entry.id}
                                                        className={`border-b border-gray-100 transition-colors hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900 ${getCategoryColor(entry.category)}`}
                                                    >
                                                        <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                                                            {new Date(
                                                                entry.date,
                                                            ).toLocaleDateString(
                                                                'en-US',
                                                                {
                                                                    month: 'short',
                                                                    day: 'numeric',
                                                                    year: 'numeric',
                                                                },
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <p className="font-medium text-gray-900 dark:text-gray-100">
                                                                {
                                                                    entry.description
                                                                }
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3 text-center">
                                                            <span
                                                                className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${getCategoryBadgeColor(entry.category)}`}
                                                            >
                                                                {getCategoryIcon(
                                                                    entry.category,
                                                                )}{' '}
                                                                {entry.category
                                                                    .charAt(0)
                                                                    .toUpperCase() +
                                                                    entry.category.slice(
                                                                        1,
                                                                    )}
                                                            </span>
                                                        </td>
                                                        <td className="px-4 py-3 text-right">
                                                            {entry.debit > 0 ? (
                                                                <span className="flex items-center justify-end text-green-600 dark:text-green-400">
                                                                    <ArrowDownIcon className="mr-1 h-4 w-4" />
                                                                    Rs.{' '}
                                                                    {entry.debit.toLocaleString()}
                                                                </span>
                                                            ) : (
                                                                <span className="text-gray-400">
                                                                    —
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 text-right">
                                                            {entry.credit >
                                                            0 ? (
                                                                <span className="flex items-center justify-end text-red-600 dark:text-red-400">
                                                                    <ArrowUpIcon className="mr-1 h-4 w-4" />
                                                                    Rs.{' '}
                                                                    {entry.credit.toLocaleString()}
                                                                </span>
                                                            ) : (
                                                                <span className="text-gray-400">
                                                                    —
                                                                </span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </>
                )}
            </div>
        </TradingLayout>
    );
}
