import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  Flame, 
  Calendar as CalendarIcon, 
  BarChart3, 
  Settings, 
  ChevronLeft, 
  ChevronRight,
  TrendingUp,
  Target,
  Trophy,
  MoreVertical,
  Trash2
} from 'lucide-react';
import { format, startOfToday, eachDayOfInterval, subDays, isSameDay, parseISO, startOfMonth, endOfMonth, isToday } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { Habit, HabitLog, HabitCategory, HabitWithStats } from './types';
import { getHabits, saveHabits, getLogs, toggleHabitLog, saveLogs } from './lib/storage';
import { cn } from './lib/utils';

// --- Components ---

const CategoryBadge = ({ category }: { category: HabitCategory }) => {
  const colors: Record<HabitCategory, string> = {
    Health: 'bg-emerald-100 text-emerald-700',
    Productivity: 'bg-blue-100 text-blue-700',
    Mindfulness: 'bg-purple-100 text-purple-700',
    Personal: 'bg-orange-100 text-orange-700',
    Other: 'bg-gray-100 text-gray-700',
  };

  return (
    <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider", colors[category])}>
      {category}
    </span>
  );
};

const HabitCard = ({ 
  habit, 
  onToggle, 
  onDelete,
  isCompleted 
}: { 
  habit: HabitWithStats; 
  onToggle: (id: string) => void; 
  onDelete: (id: string) => void;
  isCompleted: boolean;
}) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="group relative bg-white p-5 rounded-3xl border border-gray-100 card-shadow transition-all hover:border-gray-200"
    >
      <div className="flex items-center justify-between mb-4">
        <CategoryBadge category={habit.category} />
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-orange-500 font-bold text-sm">
            <Flame size={14} fill="currentColor" />
            {habit.streak}
          </div>
          <button 
            onClick={() => onDelete(habit.id)}
            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
      
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className={cn(
            "text-lg font-semibold transition-all",
            isCompleted ? "text-gray-400 line-through" : "text-gray-900"
          )}>
            {habit.name}
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {habit.completionRate}% completion rate
          </p>
        </div>
        
        <button 
          onClick={() => onToggle(habit.id)}
          className={cn(
            "flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300",
            isCompleted 
              ? "bg-emerald-500 text-white shadow-lg shadow-emerald-200" 
              : "bg-gray-50 text-gray-300 border-2 border-dashed border-gray-200 hover:border-emerald-300 hover:text-emerald-400"
          )}
        >
          {isCompleted ? <CheckCircle2 size={24} /> : <Circle size={24} />}
        </button>
      </div>

      <div className="mt-6 flex gap-1.5">
        {Array.from({ length: 7 }).map((_, i) => {
          const date = format(subDays(new Date(), 6 - i), 'yyyy-MM-dd');
          const done = habit.history[date];
          return (
            <div 
              key={i} 
              className={cn(
                "flex-1 h-1.5 rounded-full",
                done ? "bg-emerald-400" : "bg-gray-100"
              )} 
            />
          );
        })}
      </div>
    </motion.div>
  );
};

const AddHabitModal = ({ 
  isOpen, 
  onClose, 
  onAdd 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onAdd: (habit: Omit<Habit, 'id' | 'createdAt'>) => void;
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const categories: HabitCategory[] = ['Health', 'Productivity', 'Mindfulness', 'Personal', 'Other'];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-md rounded-[32px] p-8 shadow-2xl"
      >
        <h2 className="text-2xl font-bold text-gray-900 mb-6">New Habit</h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">What's the habit?</label>
            <input 
              autoFocus
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Read for 30 mins"
              className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-emerald-500 transition-all outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-sm font-medium transition-all",
                    category === cat 
                      ? "bg-emerald-500 text-white shadow-md shadow-emerald-100" 
                      : "bg-gray-50 text-gray-600 hover:bg-gray-100"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button 
              onClick={onClose}
              className="flex-1 px-6 py-4 rounded-2xl font-semibold text-gray-500 hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button 
              onClick={() => {
                if (name.trim()) {
                  onAdd({ name, category, frequency: 'daily', color: '#10B981' });
                  setName('');
                  onClose();
                }
              }}
              className="flex-1 px-6 py-4 bg-emerald-500 text-white rounded-2xl font-semibold hover:bg-emerald-600 shadow-lg shadow-emerald-100 transition-all"
            >
              Create
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [view, setView] = useState<'today' | 'stats'>('today');
  
  useEffect(() => {
    setHabits(getHabits());
    setLogs(getLogs());
  }, []);

  const handleAddHabit = (newHabit: Omit<Habit, 'id' | 'createdAt'>) => {
    const habit: Habit = {
      ...newHabit,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
    };
    const updated = [...habits, habit];
    setHabits(updated);
    saveHabits(updated);
  };

  const handleDeleteHabit = (id: string) => {
    const updated = habits.filter(h => h.id !== id);
    setHabits(updated);
    saveHabits(updated);
    const updatedLogs = logs.filter(l => l.habitId !== id);
    setLogs(updatedLogs);
    saveLogs(updatedLogs);
  };

  const handleToggle = (habitId: string) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const updatedLogs = toggleHabitLog(habitId, today);
    setLogs([...updatedLogs]);
  };

  const calculateStats = (habit: Habit): HabitWithStats => {
    const habitLogs = logs.filter(l => l.habitId === habit.id && l.completed);
    const history: Record<string, boolean> = {};
    habitLogs.forEach(l => history[l.date] = true);

    // Calculate streak
    let streak = 0;
    let checkDate = new Date();
    // If not completed today, check from yesterday
    const todayStr = format(checkDate, 'yyyy-MM-dd');
    if (!history[todayStr]) {
      checkDate = subDays(checkDate, 1);
    }

    while (true) {
      const dateStr = format(checkDate, 'yyyy-MM-dd');
      if (history[dateStr]) {
        streak++;
        checkDate = subDays(checkDate, 1);
      } else {
        break;
      }
    }

    // Completion rate (last 30 days)
    const last30Days = eachDayOfInterval({
      start: subDays(new Date(), 29),
      end: new Date()
    });
    const completedIn30 = last30Days.filter(d => history[format(d, 'yyyy-MM-dd')]).length;
    const rate = Math.round((completedIn30 / 30) * 100);

    return { ...habit, streak, completionRate: rate, history };
  };

  const habitsWithStats = habits.map(calculateStats);
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const completedToday = logs.filter(l => l.date === todayStr && l.completed).length;
  const totalHabits = habits.length;
  const progress = totalHabits > 0 ? Math.round((completedToday / totalHabits) * 100) : 0;

  // Chart data
  const chartData = eachDayOfInterval({
    start: subDays(new Date(), 6),
    end: new Date()
  }).map(date => {
    const dStr = format(date, 'yyyy-MM-dd');
    const count = logs.filter(l => l.date === dStr && l.completed).length;
    return {
      name: format(date, 'EEE'),
      count
    };
  });

  const categoryData = Object.entries(
    habits.reduce((acc, h) => {
      acc[h.category] = (acc[h.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  const COLORS = ['#10B981', '#3B82F6', '#8B5CF6', '#F59E0B', '#6B7280'];

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      {/* Header */}
      <header className="px-6 pt-12 pb-8 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 font-display tracking-tight">HabitFlow</h1>
            <p className="text-gray-500 font-medium mt-1">{format(new Date(), 'EEEE, MMMM do')}</p>
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-12 h-12 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-100 hover:bg-emerald-600 transition-all active:scale-95"
          >
            <Plus size={24} />
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-[32px] border border-gray-100 card-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-emerald-50 text-emerald-500 rounded-xl">
                <Target size={20} />
              </div>
              <span className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Today's Goal</span>
            </div>
            <div className="flex items-end justify-between">
              <div>
                <span className="text-4xl font-bold text-gray-900">{completedToday}</span>
                <span className="text-gray-400 font-medium"> / {totalHabits}</span>
              </div>
              <div className="text-right">
                <span className="text-emerald-500 font-bold">{progress}%</span>
                <div className="w-24 h-2 bg-gray-100 rounded-full mt-2 overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-[32px] border border-gray-100 card-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-orange-50 text-orange-500 rounded-xl">
                <Flame size={20} />
              </div>
              <span className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Best Streak</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-4xl font-bold text-gray-900">
                {Math.max(...habitsWithStats.map(h => h.streak), 0)}
              </span>
              <span className="text-gray-400 font-medium pb-1">Days</span>
            </div>
          </div>

          <div className="bg-white p-6 rounded-[32px] border border-gray-100 card-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-blue-50 text-blue-500 rounded-xl">
                <Trophy size={20} />
              </div>
              <span className="text-sm font-semibold text-gray-500 uppercase tracking-wider">Consistency</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="text-4xl font-bold text-gray-900">
                {totalHabits > 0 ? Math.round(habitsWithStats.reduce((acc, h) => acc + h.completionRate, 0) / totalHabits) : 0}%
              </span>
              <span className="text-gray-400 font-medium pb-1">Avg</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="px-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-6 mb-8 border-b border-gray-100">
          <button 
            onClick={() => setView('today')}
            className={cn(
              "pb-4 text-sm font-bold transition-all relative",
              view === 'today' ? "text-emerald-500" : "text-gray-400 hover:text-gray-600"
            )}
          >
            Today
            {view === 'today' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500 rounded-t-full" />
            )}
          </button>
          <button 
            onClick={() => setView('stats')}
            className={cn(
              "pb-4 text-sm font-bold transition-all relative",
              view === 'stats' ? "text-emerald-500" : "text-gray-400 hover:text-gray-600"
            )}
          >
            Insights
            {view === 'stats' && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500 rounded-t-full" />
            )}
          </button>
        </div>

        {view === 'today' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AnimatePresence mode="popLayout">
              {habitsWithStats.length > 0 ? (
                habitsWithStats.map(habit => (
                  <HabitCard 
                    key={habit.id} 
                    habit={habit} 
                    onToggle={handleToggle}
                    onDelete={handleDeleteHabit}
                    isCompleted={!!logs.find(l => l.habitId === habit.id && l.date === todayStr && l.completed)}
                  />
                ))
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="col-span-full py-20 text-center"
                >
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                    <Plus size={32} />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">No habits yet</h3>
                  <p className="text-gray-500 mt-1">Start your journey by adding your first habit.</p>
                  <button 
                    onClick={() => setIsModalOpen(true)}
                    className="mt-6 px-6 py-3 bg-emerald-500 text-white rounded-2xl font-semibold hover:bg-emerald-600 transition-all"
                  >
                    Add Habit
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 bg-white p-8 rounded-[40px] border border-gray-100 card-shadow">
                <h3 className="text-xl font-bold text-gray-900 mb-8">Weekly Activity</h3>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10B981" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                      <XAxis 
                        dataKey="name" 
                        axisLine={false} 
                        tickLine={false} 
                        tick={{ fill: '#9CA3AF', fontSize: 12, fontWeight: 500 }}
                        dy={10}
                      />
                      <YAxis hide />
                      <Tooltip 
                        contentStyle={{ 
                          borderRadius: '16px', 
                          border: 'none', 
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                          padding: '12px'
                        }}
                      />
                      <Area 
                        type="monotone" 
                        dataKey="count" 
                        stroke="#10B981" 
                        strokeWidth={4}
                        fillOpacity={1} 
                        fill="url(#colorCount)" 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-8 rounded-[40px] border border-gray-100 card-shadow">
                <h3 className="text-xl font-bold text-gray-900 mb-8">Categories</h3>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          borderRadius: '16px', 
                          border: 'none', 
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                          padding: '12px'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-4 justify-center mt-4">
                  {categoryData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className="text-xs font-medium text-gray-500">{entry.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {habitsWithStats.map(habit => (
                <div key={habit.id} className="bg-white p-6 rounded-[32px] border border-gray-100 card-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="font-bold text-gray-900">{habit.name}</h4>
                    <CategoryBadge category={habit.category} />
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex-1">
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-bold mb-1">Success Rate</p>
                      <p className="text-2xl font-bold text-gray-900">{habit.completionRate}%</p>
                    </div>
                    <div className="flex-1 border-l border-gray-100 pl-6">
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-bold mb-1">Current Streak</p>
                      <p className="text-2xl font-bold text-orange-500 flex items-center gap-2">
                        <Flame size={20} fill="currentColor" />
                        {habit.streak}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Nav (Mobile) */}
      <nav className="md:hidden fixed bottom-6 left-6 right-6 h-20 glass rounded-[32px] flex items-center justify-around px-4 z-40 border-white/40 shadow-xl shadow-black/5">
        <button 
          onClick={() => setView('today')}
          className={cn(
            "p-3 rounded-2xl transition-all",
            view === 'today' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-100" : "text-gray-400"
          )}
        >
          <CalendarIcon size={24} />
        </button>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="w-14 h-14 bg-gray-900 text-white rounded-full flex items-center justify-center shadow-lg -mt-12 border-4 border-[#F8F9FA]"
        >
          <Plus size={28} />
        </button>
        <button 
          onClick={() => setView('stats')}
          className={cn(
            "p-3 rounded-2xl transition-all",
            view === 'stats' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-100" : "text-gray-400"
          )}
        >
          <BarChart3 size={24} />
        </button>
      </nav>

      <AddHabitModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onAdd={handleAddHabit} 
      />
    </div>
  );
}
