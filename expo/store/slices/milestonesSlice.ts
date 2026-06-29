import { logger } from '@/utils/logger';
import type { Milestone } from '@/types';

export const createMilestonesSlice = (set: any, get: any) => ({
  setMilestones: (milestones: Milestone[]) => set({ milestones }),

  addMilestone: (milestone: Milestone) => 
    set((state: any) => ({
      milestones: [...state.milestones, milestone]
    })),

  updateMilestone: (id: string, updates: Partial<Milestone>) => 
    set((state: any) => ({
      milestones: state.milestones.map((m: Milestone) => 
        m.id === id ? { ...m, ...updates } : m
      )
    })),

  removeMilestone: (id: string) => 
    set((state: any) => ({
      milestones: state.milestones.filter((m: Milestone) => m.id !== id)
    })),

  completeMilestoneWithDate: (id: string, dateAchieved: string | null) => {
    try {
      const isoNow = new Date().toISOString();
      set((state: any) => ({
        milestones: state.milestones.map((m: Milestone) =>
          m.id === id
            ? {
                ...m,
                completed: true,
                completedAt: isoNow,
                completedDate: isoNow,
                dateAchieved: dateAchieved === null ? null : dateAchieved,
              }
            : m
        ),
      }));
    } catch (error) {
      logger.error('Error completing milestone with date', error as any);
    }
  },

  toggleMilestone: (id: string) => {
    try {
      set((state: any) => ({
        milestones: state.milestones.map((m: Milestone) =>
          m.id === id
            ? {
                ...m,
                completed: !m.completed,
                completedDate: !m.completed ? new Date().toISOString() : undefined,
                completedAt: !m.completed ? new Date().toISOString() : undefined,
                dateAchieved: null,
              }
            : m
        ),
      }));
    } catch (error) {
      logger.error('Error toggling milestone', error as any);
    }
  },
});


