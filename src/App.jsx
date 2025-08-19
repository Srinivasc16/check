import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Clock, ExternalLink, Loader2, Filter } from 'lucide-react';

const ContestCalendar = () => {
    const [contestData, setContestData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedPlatforms, setSelectedPlatforms] = useState(new Set());
    const [viewMode, setViewMode] = useState('calendar'); // 'calendar' or 'list'

    // Fetch contest data from multiple sources
    useEffect(() => {
        const fetchContests = async () => {
            try {
                setLoading(true);

                // Fetch from Kontests.net API (more reliable)
                const response = await fetch('https://kontests.net/api/v1/all');
                const contests = await response.json();

                if (Array.isArray(contests)) {
                    // Transform data to match our expected format
                    const transformedData = {
                        'CodeChef': contests.filter(c => c.site === 'CodeChef'),
                        'Codeforces': contests.filter(c => c.site === 'CodeForces'),
                        'AtCoder': contests.filter(c => c.site === 'AtCoder'),
                        'LeetCode': contests.filter(c => c.site === 'LeetCode'),
                        'HackerRank': contests.filter(c => c.site === 'HackerRank'),
                        'HackerEarth': contests.filter(c => c.site === 'HackerEarth'),
                        'TopCoder': contests.filter(c => c.site === 'TopCoder'),
                        'Toph': contests.filter(c => c.site === 'Toph')
                    };

                    setContestData(transformedData);
                } else {
                    setError('Invalid data format received');
                }
            } catch (err) {
                // Fallback to original API if Kontests.net fails
                try {
                    console.log('Kontests.net failed, trying fallback API...');
                    const fallbackResponse = await fetch('https://contest-hive.vercel.app/api/all');
                    const fallbackData = await fallbackResponse.json();

                    if (fallbackData.ok) {
                        setContestData(fallbackData.data);
                    } else {
                        setError('Failed to fetch contest data from all sources');
                    }
                } catch (fallbackErr) {
                    setError('Error fetching contest data: ' + err.message);
                }
            } finally {
                setLoading(false);
            }
        };

        fetchContests();
    }, []);

    // Platform colors - CodeChef prioritized, updated for Kontests.net
    const platformColors = {
        'CodeChef': 'bg-orange-500 text-white border-orange-600',
        'CodeForces': 'bg-red-500 text-white border-red-600',
        'Codeforces': 'bg-red-500 text-white border-red-600',
        'AtCoder': 'bg-blue-500 text-white border-blue-600',
        'LeetCode': 'bg-yellow-500 text-black border-yellow-600',
        'HackerEarth': 'bg-green-500 text-white border-green-600',
        'HackerRank': 'bg-purple-500 text-white border-purple-600',
        'TopCoder': 'bg-indigo-500 text-white border-indigo-600',
        'Toph': 'bg-pink-500 text-white border-pink-600'
    };

    // Process contests data - only get contests from today onwards
    const processedContests = useMemo(() => {
        if (!contestData) return [];

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const allContests = [];

        Object.entries(contestData).forEach(([platform, contests]) => {
            contests.forEach(contest => {
                const startDate = new Date(contest.startTime);
                // Only include contests that start today or later
                if (startDate >= today) {
                    allContests.push({
                        ...contest,
                        startDate: startDate,
                        endDate: new Date(contest.endTime),
                        platformKey: contest.platform
                    });
                }
            });
        });

        return allContests.sort((a, b) => a.startDate - b.startDate);
    }, [contestData]);

    // Get filtered contests based on selected platforms
    const filteredContests = useMemo(() => {
        if (selectedPlatforms.size === 0) return processedContests;
        return processedContests.filter(contest =>
            selectedPlatforms.has(contest.platformKey)
        );
    }, [processedContests, selectedPlatforms]);

    // Get unique platforms - CodeChef prioritized
    const availablePlatforms = useMemo(() => {
        const platforms = [...new Set(processedContests.map(contest => contest.platformKey))];
        // Sort platforms with CodeChef first, then alphabetically
        return platforms.sort((a, b) => {
            if (a === 'CodeChef') return -1;
            if (b === 'CodeChef') return 1;
            if (a === 'CodeForces' || a === 'Codeforces') return -1;
            if (b === 'CodeForces' || b === 'Codeforces') return 1;
            return a.localeCompare(b);
        });
    }, [processedContests]);

    // Get contests for a specific date
    const getContestsForDate = (date) => {
        const dateStr = date.toDateString();
        return filteredContests.filter(contest =>
            contest.startDate.toDateString() === dateStr
        );
    };

    // Group contests by date for list view
    const contestsByDate = useMemo(() => {
        const grouped = {};
        filteredContests.forEach(contest => {
            const dateKey = contest.startDate.toDateString();
            if (!grouped[dateKey]) {
                grouped[dateKey] = [];
            }
            grouped[dateKey].push(contest);
        });
        return grouped;
    }, [filteredContests]);

    // Calendar generation
    const generateCalendar = () => {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        const days = [];

        // Empty cells for days before the first day of month
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(null);
        }

        // Days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            days.push(new Date(year, month, day));
        }

        return days;
    };

    const formatTime = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
    };

    const formatDuration = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    };

    const navigateMonth = (direction) => {
        setCurrentDate(prev => {
            const newDate = new Date(prev);
            newDate.setMonth(prev.getMonth() + direction);
            return newDate;
        });
    };

    const togglePlatform = (platform) => {
        setSelectedPlatforms(prev => {
            const newSet = new Set(prev);
            if (newSet.has(platform)) {
                newSet.delete(platform);
            } else {
                newSet.add(platform);
            }
            return newSet;
        });
    };

    const isContestLive = (contest) => {
        const now = new Date();
        return now >= contest.startDate && now <= contest.endDate;
    };

    const getContestStatus = (contest) => {
        const now = new Date();
        if (now < contest.startDate) return 'upcoming';
        if (now >= contest.startDate && now <= contest.endDate) return 'live';
        return 'ended';
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="flex items-center space-x-2">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                    <span className="text-lg text-gray-700">Loading contests...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gray-50">
                <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
                    <div className="text-red-800 font-medium mb-2">Error Loading Contests</div>
                    <div className="text-red-600">{error}</div>
                </div>
            </div>
        );
    }

    const calendarDays = generateCalendar();
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    return (
        <div className="min-h-screen bg-gray-50 p-4">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                            <Calendar className="w-8 h-8 text-blue-600" />
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">Contest Calendar</h1>
                                <p className="text-gray-600">Upcoming Competitive Programming Contests</p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-4">
                            <div className="flex bg-gray-100 rounded-lg p-1">
                                <button
                                    onClick={() => setViewMode('calendar')}
                                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                                        viewMode === 'calendar'
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    Calendar
                                </button>
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
                                        viewMode === 'list'
                                            ? 'bg-white text-gray-900 shadow-sm'
                                            : 'text-gray-600 hover:text-gray-900'
                                    }`}
                                >
                                    List
                                </button>
                            </div>
                            <div className="text-sm text-gray-500">
                                {filteredContests.length} upcoming contests
                            </div>
                        </div>
                    </div>

                    {/* Platform Filters */}
                    <div className="flex flex-wrap items-center gap-2">
                        <Filter className="w-4 h-4 text-gray-500" />
                        <span className="text-sm text-gray-600 mr-2">Filter by platform:</span>
                        {availablePlatforms.map(platform => (
                            <button
                                key={platform}
                                onClick={() => togglePlatform(platform)}
                                className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                                    selectedPlatforms.has(platform)
                                        ? platformColors[platform] || 'bg-gray-500 text-white border-gray-600'
                                        : 'bg-white text-gray-600 border-gray-300 hover:border-gray-400'
                                }`}
                            >
                                {platform}
                            </button>
                        ))}
                        {selectedPlatforms.size > 0 && (
                            <button
                                onClick={() => setSelectedPlatforms(new Set())}
                                className="px-3 py-1 text-xs text-gray-500 hover:text-gray-700"
                            >
                                Clear all
                            </button>
                        )}
                    </div>
                </div>

                {/* Main Content */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Calendar View or List View */}
                    <div className="lg:col-span-2">
                        {viewMode === 'calendar' ? (
                            <div className="bg-white rounded-lg shadow-sm">
                                <div className="flex items-center justify-between p-4 border-b">
                                    <button
                                        onClick={() => navigateMonth(-1)}
                                        className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <ChevronLeft className="w-5 h-5" />
                                        <span>Previous</span>
                                    </button>

                                    <h2 className="text-xl font-semibold text-gray-900">
                                        {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                                    </h2>

                                    <button
                                        onClick={() => navigateMonth(1)}
                                        className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <span>Next</span>
                                        <ChevronRight className="w-5 h-5" />
                                    </button>
                                </div>

                                <div className="p-4">
                                    {/* Day headers */}
                                    <div className="grid grid-cols-7 gap-1 mb-2">
                                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                                            <div key={day} className="p-2 text-center font-medium text-gray-500 text-sm">
                                                {day}
                                            </div>
                                        ))}
                                    </div>

                                    {/* Calendar days */}
                                    <div className="grid grid-cols-7 gap-1">
                                        {calendarDays.map((date, index) => {
                                            if (!date) {
                                                return <div key={index} className="h-32 p-1"></div>;
                                            }

                                            const dayContests = getContestsForDate(date);
                                            const isToday = date.toDateString() === new Date().toDateString();

                                            return (
                                                <div key={index} className={`h-32 p-1 border border-gray-200 rounded-lg ${
                                                    isToday ? 'bg-blue-50 border-blue-200' : 'bg-gray-50'
                                                }`}>
                                                    <div className={`text-sm font-medium mb-1 ${
                                                        isToday ? 'text-blue-700' : 'text-gray-700'
                                                    }`}>
                                                        {date.getDate()}
                                                    </div>

                                                    <div className="space-y-1 overflow-hidden">
                                                        {dayContests.slice(0, 3).map((contest, contestIndex) => (
                                                            <div
                                                                key={contestIndex}
                                                                className={`text-xs p-1 rounded border ${
                                                                    platformColors[contest.platformKey] || 'bg-gray-500 text-white border-gray-600'
                                                                }`}
                                                                title={`${contest.title} - ${formatTime(contest.startTime)} (${formatDuration(contest.duration)})`}
                                                            >
                                                                <div className="truncate font-medium">{contest.title}</div>
                                                                <div className="flex items-center space-x-1 opacity-90">
                                                                    <Clock className="w-3 h-3" />
                                                                    <span>{formatTime(contest.startTime)}</span>
                                                                </div>
                                                            </div>
                                                        ))}

                                                        {dayContests.length > 3 && (
                                                            <div className="text-xs text-gray-500 text-center">
                                                                +{dayContests.length - 3} more
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* List View */
                            <div className="space-y-6">
                                {Object.entries(contestsByDate).map(([dateKey, contests]) => {
                                    const date = new Date(dateKey);
                                    const isToday = date.toDateString() === new Date().toDateString();
                                    const isTomorrow = date.toDateString() === new Date(Date.now() + 86400000).toDateString();

                                    let dateLabel = date.toLocaleDateString('en-US', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    });

                                    if (isToday) dateLabel = `Today, ${dateLabel}`;
                                    else if (isTomorrow) dateLabel = `Tomorrow, ${dateLabel}`;

                                    return (
                                        <div key={dateKey} className="bg-white rounded-lg shadow-sm">
                                            <div className={`p-4 border-b ${isToday ? 'bg-blue-50' : ''}`}>
                                                <h3 className={`font-semibold ${isToday ? 'text-blue-900' : 'text-gray-900'}`}>
                                                    {dateLabel}
                                                </h3>
                                                <p className="text-sm text-gray-600">{contests.length} contest{contests.length > 1 ? 's' : ''}</p>
                                            </div>
                                            <div className="p-4 space-y-3">
                                                {contests.map((contest, index) => {
                                                    const status = getContestStatus(contest);
                                                    return (
                                                        <div key={index} className={`p-4 border rounded-lg ${
                                                            status === 'live' ? 'border-green-300 bg-green-50' : 'border-gray-200'
                                                        }`}>
                                                            <div className="flex items-start justify-between">
                                                                <div className="flex-1">
                                                                    <div className="flex items-center space-x-3 mb-2">
                                                                        <span className={`px-2 py-1 text-xs font-medium rounded ${
                                                                            platformColors[contest.platformKey] || 'bg-gray-500 text-white'
                                                                        }`}>
                                                                            {contest.platform}
                                                                        </span>
                                                                        {status === 'live' && (
                                                                            <span className="px-2 py-1 text-xs font-medium bg-green-600 text-white rounded">
                                                                                LIVE
                                                                            </span>
                                                                        )}
                                                                        <h4 className="font-medium text-gray-900">{contest.title}</h4>
                                                                    </div>
                                                                    <div className="flex items-center space-x-4 text-sm text-gray-600">
                                                                        <div className="flex items-center space-x-1">
                                                                            <Clock className="w-4 h-4" />
                                                                            <span>{formatTime(contest.startTime)} - {formatTime(contest.endTime)}</span>
                                                                        </div>
                                                                        <span>Duration: {formatDuration(contest.duration)}</span>
                                                                    </div>
                                                                </div>
                                                                <a
                                                                    href={contest.url}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="flex items-center space-x-2 px-4 py-2 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors"
                                                                >
                                                                    <span>View Contest</span>
                                                                    <ExternalLink className="w-4 h-4" />
                                                                </a>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Sidebar - Quick Overview */}
                    <div className="space-y-6">
                        {/* Today's Contests */}
                        <div className="bg-white rounded-lg shadow-sm">
                            <div className="p-4 border-b">
                                <h3 className="font-semibold text-gray-900">Today's Contests</h3>
                            </div>
                            <div className="p-4">
                                {(() => {
                                    const todayContests = getContestsForDate(new Date());
                                    if (todayContests.length === 0) {
                                        return <p className="text-gray-500 text-sm">No contests today</p>;
                                    }
                                    return (
                                        <div className="space-y-2">
                                            {todayContests.map((contest, index) => (
                                                <div key={index} className="p-3 border border-gray-200 rounded-lg">
                                                    <div className="flex items-center space-x-2 mb-1">
                                                        <span className={`px-2 py-1 text-xs font-medium rounded ${
                                                            platformColors[contest.platformKey] || 'bg-gray-500 text-white'
                                                        }`}>
                                                            {contest.platform}
                                                        </span>
                                                        {isContestLive(contest) && (
                                                            <span className="px-2 py-1 text-xs font-medium bg-green-600 text-white rounded">
                                                                LIVE
                                                            </span>
                                                        )}
                                                    </div>
                                                    <h4 className="text-sm font-medium text-gray-900 mb-1">{contest.title}</h4>
                                                    <p className="text-xs text-gray-600">
                                                        {formatTime(contest.startTime)} - {formatTime(contest.endTime)}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    );
                                })()}
                            </div>
                        </div>

                        {/* Platform Statistics */}
                        <div className="bg-white rounded-lg shadow-sm">
                            <div className="p-4 border-b">
                                <h3 className="font-semibold text-gray-900">Platform Statistics</h3>
                            </div>
                            <div className="p-4">
                                <div className="space-y-2">
                                    {availablePlatforms.map(platform => {
                                        const count = filteredContests.filter(c => c.platformKey === platform).length;
                                        return (
                                            <div key={platform} className="flex items-center justify-between">
                                                <div className="flex items-center space-x-2">
                                                    <span className={`w-3 h-3 rounded-full ${
                                                        platformColors[platform]?.includes('bg-')
                                                            ? platformColors[platform].split(' ')[0]
                                                            : 'bg-gray-500'
                                                    }`}></span>
                                                    <span className="text-sm text-gray-700">{platform}</span>
                                                </div>
                                                <span className="text-sm font-medium text-gray-900">{count}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ContestCalendar;