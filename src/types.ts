/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type HabitCategory = 'Health' | 'Productivity' | 'Mindfulness' | 'Personal' | 'Other';

export interface Habit {
  id: string;
  name: string;
  category: HabitCategory;
  frequency: 'daily' | 'weekly';
  createdAt: number;
  color: string;
}

export interface HabitLog {
  habitId: string;
  date: string; // ISO date string YYYY-MM-DD
  completed: boolean;
}

export interface HabitWithStats extends Habit {
  streak: number;
  completionRate: number;
  history: Record<string, boolean>;
}
