/**
 * Smart activity navigation utilities
 * Maps each activity to an explicit in-app tool (if any)
 */

import { ACTIVITIES, ActivityTool } from '@/constants/activities';

export interface ActivityAction {
  actionText: string;
  target: string;
  actionType: 'navigate';
}

const TOOL_ACTIONS: Record<ActivityTool, { actionText: string; route: string }> = {
  journal:    { actionText: 'Start journaling',       route: '/journal' },
  mood:       { actionText: 'Log how you feel',       route: '/mood' },
  meditation: { actionText: 'Open meditation',        route: '/meditation' },
  breathing:  { actionText: 'Try breathing exercise', route: '/breathing' },
};

/**
 * Looks up the in-app navigation action for an activity, if one is assigned.
 * @param activityText The activity text to look up
 * @returns ActivityAction if the activity has a tool, null otherwise
 */
export const getActivityAction = (activityText: string): ActivityAction | null => {
  const activity = ACTIVITIES.find((a) => a.text === activityText);

  if (!activity || !activity.tool) {
    return null;
  }

  const action = TOOL_ACTIONS[activity.tool];
  return {
    actionText: action.actionText,
    target: action.route,
    actionType: 'navigate',
  };
};

/**
 * Checks if an activity has navigation capabilities
 * @param activityText The activity text to check
 * @returns boolean indicating if navigation is available
 */
export const hasActivityNavigation = (activityText: string): boolean => {
  return getActivityAction(activityText) !== null;
};
