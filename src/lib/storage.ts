import { Habit, HabitLog } from '../types';

const HABITS_KEY = 'habitflow_habits';
const LOGS_KEY = 'habitflow_logs';

export const getHabits = (): Habit[] => {
  const stored = localStorage.getItem(HABITS_KEY);
  return stored ? JSON.parse(stored) : [];
};

export const saveHabits = (habits: Habit[]) => {
  localStorage.setItem(HABITS_KEY, JSON.stringify(habits));
};

export const getLogs = (): HabitLog[] => {
  const stored = localStorage.getItem(LOGS_KEY);
  return stored ? JSON.parse(stored) : [];
};

export const saveLogs = (logs: HabitLog[]) => {
  localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
};

export const toggleHabitLog = (habitId: string, date: string) => {
  const logs = getLogs();
  const existingIndex = logs.findIndex(l => l.habitId === habitId && l.date === date);
  
  if (existingIndex > -1) {
    logs[existingIndex].completed = !logs[existingIndex].completed;
  } else {
    logs.push({ habitId, date, completed: true });
  }
  
  saveLogs(logs);
  return logs;
};
