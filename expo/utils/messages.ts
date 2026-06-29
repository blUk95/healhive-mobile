import { Quote } from "@/types";

export { Quote };

export const MOTIVATIONAL_MESSAGES: Quote[] = [
  {
    quote: "Every step forward is progress. Take your recovery one day at a time.",
    author: "Recovery Wisdom"
  },
  {
    quote: "Healing is not linear. Be patient with yourself as your body recovers.",
    author: "Medical Insight"
  },
  {
    quote: "Your body is working hard to heal. Rest is not laziness, it is medicine.",
    author: "Recovery Guide"
  },
  {
    quote: "Small improvements each day lead to big results over time.",
    author: "Healing Journey"
  },
  {
    quote: "Listen to your body. It knows what it needs to heal.",
    author: "Wellness Wisdom"
  },
  {
    quote: "Recovery is not just about healing your body, but nurturing your spirit too.",
    author: "Holistic Health"
  },
  {
    quote: "You are stronger than you think. Your body is proof of your resilience.",
    author: "Inner Strength"
  },
  {
    quote: "Each day of rest is an investment in your future health.",
    author: "Recovery Mindset"
  },
  {
    quote: "Celebrate the small victories. They add up to something beautiful.",
    author: "Progress Tracker"
  },
  {
    quote: "Your recovery is your own. Go at the pace that fits you, and check in with your care team when you're unsure.",
    author: "Personal Growth"
  },
  {
    quote: "Recovery teaches us patience, strength, and the value of self-care.",
    author: "Life Lessons"
  },
  {
    quote: "Today's rest is tomorrow's strength. Honor your body's need to heal.",
    author: "Healing Wisdom"
  },
  {
    quote: "You are not just recovering, you are becoming stronger than before.",
    author: "Transformation"
  },
  {
    quote: "Every sunrise brings new healing energy. Embrace today's possibilities.",
    author: "Daily Renewal"
  },
  {
    quote: "Your courage to heal inspires others. You are making a difference.",
    author: "Inspiration"
  }
];

// Pre-defined message arrays to avoid creating new objects
const EARLY_MESSAGES: Quote[] = [
  {
    quote: "You're in the early stretch. Rest still counts as doing something useful for your body.",
    author: "Early Recovery"
  },
  {
    quote: "The first week is about gentle healing. Be kind to yourself.",
    author: "Fresh Start"
  },
  {
    quote: "Your body is still working even when you can't feel it. Small steps are still progress.",
    author: "Initial Healing"
  }
];

const FIRST_MONTH_MESSAGES: Quote[] = [
  {
    quote: "You are building momentum in your recovery. Each day brings new strength.",
    author: "Growing Stronger"
  },
  {
    quote: "The foundation of your healing is getting stronger every day.",
    author: "Building Recovery"
  },
  {
    quote: "You are past the hardest part. Keep moving forward with confidence.",
    author: "Progress Made"
  }
];

const EXTENDED_MESSAGES: Quote[] = [
  {
    quote: "Look how far you have come! Your dedication to healing is inspiring.",
    author: "Long Journey"
  },
  {
    quote: "You are in the rhythm of recovery now. Trust your body's wisdom.",
    author: "Steady Progress"
  },
  {
    quote: "Every day you choose healing, you choose a better tomorrow.",
    author: "Commitment"
  }
];

export const getMotivationalMessage = (daysSinceSurgery: number): Quote => {
  try {
    // Use random selection from FINAL_QUOTES for daily check-ins
    const randomIndex = Math.floor(Math.random() * FINAL_QUOTES.length);
    return FINAL_QUOTES[randomIndex];
  } catch (error) {
    console.error('Error in getMotivationalMessage:', error);
    return {
      quote: "Welcome to your recovery journey",
      author: "Recovery Tracker"
    };
  }
};

export const getRandomMotivationalMessage = (): Quote => {
  const allQuotes = [...MOTIVATIONAL_MESSAGES, ...EARLY_MESSAGES, ...FIRST_MONTH_MESSAGES, ...EXTENDED_MESSAGES];
  const randomIndex = Math.floor(Math.random() * allQuotes.length);
  return allQuotes[randomIndex];
};

// Recovery stage types
type RecoveryStage = 
  | "rest_and_reassurance"
  | "early_movement"
  | "routine_forming"
  | "plateaus_and_mindset"
  | "reflection_and_pride";

type EntryType = 'surgery' | 'injury';

// Helper: short embeddable duration for surgery-focused copy ("It's been X since surgery")
function getTimeSinceSurgery(daysSinceSurgery: number, entryType: EntryType = 'surgery'): string {
  if (daysSinceSurgery < 0) {
    const days = Math.abs(daysSinceSurgery);
    if (entryType === 'injury') {
      return days === 1 ? "1 day until your injury" : `${days} days until your injury`;
    }
    return days === 1 ? "1 day until your surgery" : `${days} days until your surgery`;
  }
  if (daysSinceSurgery === 0) return "today";
  if (daysSinceSurgery === 1) return "yesterday";
  if (daysSinceSurgery < 7) return `${daysSinceSurgery} days`;
  if (daysSinceSurgery < 30) {
    const weeks = Math.floor(daysSinceSurgery / 7);
    return weeks === 1 ? "1 week" : `${weeks} weeks`;
  }
  if (daysSinceSurgery < 365) {
    const months = Math.max(1, Math.round(daysSinceSurgery / 30));
    return months === 1 ? `about ${months} month` : `about ${months} months`;
  }
  const years = Math.floor(daysSinceSurgery / 365);
  return years === 1 ? "1 year" : `${years} years`;
}

// Helper: self-contained duration for injury-focused copy ("It's been X.")
function getRecoveryStartedPhrase(daysSinceSurgery: number): string {
  if (daysSinceSurgery === 0) return "your recovery started today";
  if (daysSinceSurgery === 1) return "1 day since your recovery started";
  if (daysSinceSurgery < 7) return `${daysSinceSurgery} days since your recovery started`;
  if (daysSinceSurgery < 30) {
    const weeks = Math.floor(daysSinceSurgery / 7);
    return weeks === 1 ? "1 week since your recovery started" : `${weeks} weeks since your recovery started`;
  }
  if (daysSinceSurgery < 365) {
    const months = Math.max(1, Math.round(daysSinceSurgery / 30));
    const monthLabel = months > 1 ? 'months' : 'month';
    return `about ${months} ${monthLabel} since injury`;
  }
  const years = Math.floor(daysSinceSurgery / 365);
  return years === 1 ? "1 year since your recovery started" : `${years} years since your recovery started`;
}

function getFocusTimePhrase(daysSinceSurgery: number, entryType: EntryType): string {
  if (daysSinceSurgery < 0) return getTimeSinceSurgery(daysSinceSurgery, entryType);
  if (entryType === 'injury') return getRecoveryStartedPhrase(daysSinceSurgery);
  return getTimeSinceSurgery(daysSinceSurgery, entryType);
}

// Helper function to determine recovery stage
function getRecoveryStage(daysSinceSurgery: number): RecoveryStage {
  if (daysSinceSurgery <= 3) return "rest_and_reassurance";
  if (daysSinceSurgery <= 14) return "early_movement";
  if (daysSinceSurgery <= 30) return "routine_forming";
  if (daysSinceSurgery <= 90) return "plateaus_and_mindset";
  return "reflection_and_pride";
}

// Message bank for each recovery stage
const RECOVERY_SUMMARIES: Record<RecoveryStage, (name: string, daysSinceSurgery: number, entryType: EntryType) => string[]> = {
  rest_and_reassurance: (name: string, daysSinceSurgery: number, entryType: EntryType) => {
    const timeSince = getFocusTimePhrase(daysSinceSurgery, entryType);
    const isFuture = daysSinceSurgery < 0;
    const isToday = daysSinceSurgery === 0;
    const isInjury = entryType === 'injury';
    const nameClause = name ? `, ${name}` : '';

    if (isFuture) {
      if (isInjury) {
        return [
          `Your recovery timeline is coming up${nameClause}.\n\nUse this time to rest, prepare, and be kind to yourself. The hard work starts soon.`,
          `${timeSince} to go.\n\nIt's okay to feel nervous. That's completely normal. You're doing the right thing by preparing.`,
          `Getting ready takes courage${nameClause}.\n\nRest well, ask questions, and trust the process ahead.`,
          `Your injury date is approaching.\n\nTake things one day at a time and don't underestimate how much rest matters right now.`,
          `You're almost there${nameClause}.\n\nThe days before recovery starts can feel long. Be gentle with yourself.`,
        ];
      }
      return [
        `Your surgery is coming up${nameClause}.\n\nUse this time to rest, prepare, and be kind to yourself. The hard work starts soon.`,
        `${timeSince} to go.\n\nIt's okay to feel nervous. That's completely normal. You're doing the right thing by preparing.`,
        `Getting ready for surgery takes courage${nameClause}.\n\nRest well, ask questions, and trust the process ahead.`,
        `Surgery is approaching.\n\nTake things one day at a time and don't underestimate how much rest matters right now.`,
        `You're almost there${nameClause}.\n\nThe days before surgery can feel long. Be gentle with yourself.`,
      ];
    }

    const openingLine = isToday
      ? isInjury ? `Recovery starts today${nameClause}.` : `Surgery day${nameClause}.`
      : isInjury ? `It's been ${timeSince}${nameClause}.` : `It's been ${timeSince} since your surgery${nameClause}.`;

    return [
      `${openingLine}\n\nToday is about rest. Your body has started healing, even if it doesn't feel like it yet. You've done the hardest part.`,
      `${openingLine}\n\nSoreness, fatigue, and uncertainty are completely normal right now. Take things slowly. Healing isn't a race.`,
      `The first few days are the hardest${nameClause}.\n\nBe patient with your body. Sleep when you can, eat what you can, and let the people around you help.`,
      `These early days are about rest and reassurance.\n\nYour body is working hard beneath the surface, even when you can't see the progress.`,
      `Welcome to recovery${nameClause}.\n\nThis phase is about being gentle with yourself. You're exactly where you need to be.`,
    ];
  },

  early_movement: (name: string, daysSinceSurgery: number, entryType: EntryType) => {
    const timeSince = getFocusTimePhrase(daysSinceSurgery, entryType);
    const isInjury = entryType === 'injury';
    const nameClause = name ? `, ${name}` : '';

    return [
      `${isInjury ? `It's been ${timeSince}.` : `It's been ${timeSince} since surgery${nameClause}.`}\n\nThe aches might still be there, but you've already made real progress. Every small step counts.`,
      `This part of recovery is about gentle movement and finding a rhythm.\n\nEven getting out of bed or stretching counts. Don't dismiss the small wins.`,
      `Your body is adapting${nameClause}.\n\nListen to it. Rest when it asks. Move when it lets you. That balance is exactly right.`,
      `The discomfort you're feeling is normal.\n\nIt means your body is doing what it's supposed to. Each day you get through is a real win.`,
      `You're finding your way through the early phase.\n\nProgress isn't always visible, but it's happening. Keep going.`,
    ];
  },

  routine_forming: (name: string, daysSinceSurgery: number, entryType: EntryType) => {
    const timeSince = getFocusTimePhrase(daysSinceSurgery, entryType);
    const isInjury = entryType === 'injury';
    const nameClause = name ? `, ${name}` : '';

    return [
      `${isInjury ? `It's been ${timeSince}.` : `It's been ${timeSince} since surgery${nameClause}.`}\n\nProgress can feel slow right now, but healing isn't linear. You're doing better than you think.`,
      `You're starting to rebuild a routine.\n\nSome days will feel better than others. That's completely okay. You're on the right track.`,
      `Your body is doing things you can't see yet${nameClause}.\n\nKeep moving gently. Keep showing up. That consistency is what recovery is built on.`,
      `You're settling into a new normal.\n\nThe routine is forming. That's a real sign of progress, even on the hard days.`,
      `This phase is about consistency.\n\nNot big leaps, just showing up each day. You're building habits that will serve you long after recovery is done.`,
    ];
  },

  plateaus_and_mindset: (name: string, daysSinceSurgery: number, entryType: EntryType) => {
    const timeSince = getFocusTimePhrase(daysSinceSurgery, entryType);
    const isInjury = entryType === 'injury';
    const nameClause = name ? `, ${name}` : '';

    return [
      `${isInjury ? `It's been ${timeSince}.` : `It's been ${timeSince} since surgery${nameClause}.`}\n\nPlateaus are part of recovery. They don't mean you're stuck. They mean you're building lasting strength.`,
      `Progress might feel invisible right now.\n\nIt isn't. Be proud of how far you've come, even when it's hard to see.`,
      `This is where mental resilience matters most${nameClause}.\n\nThe physical work is ongoing, but so is the mindset. Keep going.`,
      `Plateaus are frustrating. That's just honest.\n\nBut they're also temporary. Your body is still healing, even when it doesn't feel like it.`,
      `You're in the middle of recovery${nameClause}.\n\nThis is the hard part. Patience and persistence now will make all the difference.`,
    ];
  },

  reflection_and_pride: (name: string, daysSinceSurgery: number, entryType: EntryType) => {
    const timeSince = getFocusTimePhrase(daysSinceSurgery, entryType);
    const isInjury = entryType === 'injury';
    const nameClause = name ? `, ${name}` : '';

    return [
      `${isInjury ? `It's been ${timeSince}.` : `It's been ${timeSince} since surgery${nameClause}.`}\n\nThink back to those early days. Look how far you've come. That's all you.`,
      `You've stayed the course${nameClause}.\n\nRecovery takes time, and you've given it that. Take a moment to appreciate that.`,
      `Your dedication to healing is something to be proud of.\n\nNot everyone shows up for themselves the way you have. Keep building on this.`,
      `You're near the end of this chapter${nameClause}.\n\nThe strength you've built, physical and mental, will stay with you long after recovery is over.`,
      `You've come a long way.\n\nCelebrate that. Not just the milestones, but the ordinary days where you kept going anyway.`,
    ];
  },
};

// Recovery stage icon mapping
const RECOVERY_ICONS = {
  rest_and_reassurance: {
    icon: 'Sprout',
    color: '#4CAF50',
    accessibilityLabel: 'Rest and Reassurance, Early recovery phase'
  },
  early_movement: {
    icon: 'Footprints',
    color: '#2196F3',
    accessibilityLabel: 'Gentle Movement, Starting to move phase'
  },
  routine_forming: {
    icon: 'Calendar',
    color: '#FF9800',
    accessibilityLabel: 'Building Routine, Establishing habits phase'
  },
  plateaus_and_mindset: {
    icon: 'Brain',
    color: '#9C27B0',
    accessibilityLabel: 'Mindset and Plateaus, Mental strength phase'
  },
  reflection_and_pride: {
    icon: 'Trophy',
    color: '#FFD700',
    accessibilityLabel: 'Reflection and Pride, Achievement phase'
  }
};

// Personalized summary function
function getPersonalisedSummary(
  name: string,
  daysSinceSurgery: number | null,
  entryType: EntryType = 'surgery'
): { message: string; icon: string; color: string; accessibilityLabel: string } {
  // Fallback for missing surgery date
  if (daysSinceSurgery === null) {
    return {
      message: "Welcome! Let's begin your recovery journey.",
      icon: 'Heart',
      color: '#E91E63',
      accessibilityLabel: 'Welcome to recovery journey'
    };
  }

  const stage = getRecoveryStage(Math.max(0, daysSinceSurgery));
  const messages = RECOVERY_SUMMARIES[stage](name || '', daysSinceSurgery, entryType);
  const iconInfo = RECOVERY_ICONS[stage];
  
  // Return a random message from the appropriate stage with icon info
  return {
    message: messages[Math.floor(Math.random() * messages.length)],
    icon: iconInfo.icon,
    color: iconInfo.color,
    accessibilityLabel: iconInfo.accessibilityLabel
  };
}

export { getPersonalisedSummary };

// Final quotes list for daily check-ins - these are the approved quotes from famous individuals
export const FINAL_QUOTES = [
  { quote: "Every day may not be good, but there is something good in every day.", author: "Alice Morse Earle" },
  { quote: "Patience is not passive; on the contrary, it is active; it is concentrated strength.", author: "Edward G. Bulwer-Lytton" },
  { quote: "Fall seven times, stand up eight.", author: "Japanese Proverb" },
  { quote: "Out of suffering have emerged the strongest souls; the most massive characters are seared with scars.", author: "Kahlil Gibran" },
  { quote: "Healing takes time, and asking for help is a courageous step.", author: "Mariska Hargitay" },
  { quote: "Healing is an art. It takes time, it takes practice. It takes love.", author: "Maza Dohta" },
  { quote: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
  { quote: "Small progress is still progress.", author: "Anonymous" },
  { quote: "You are the light that refused to surrender.", author: "John Mark Green" },
  { quote: "The best way out is always through.", author: "Robert Frost" },
  { quote: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe" },
  { quote: "The human spirit is stronger than anything that can happen to it.", author: "C.C. Scott" },
  { quote: "Strength does not come from physical capacity. It comes from an indomitable will.", author: "Mahatma Gandhi" },
  { quote: "You are allowed to be both a masterpiece and a work in progress simultaneously", author: "" },
  { quote: "Courage doesn't always roar. Sometimes courage is the quiet voice at the end of the day saying, 'I will try again tomorrow'.", author: "" },
  { quote: "You are doing the best you can with what you have, and that is enough.", author: "" },
  // Added quotes
  { quote: "The oak fought the wind and was broken, the willow bent when it must and survived.", author: "Robert Jordan" },
  { quote: "It’s not the strength of the body that counts, but the strength of the spirit.", author: "J.R.R. Tolkien" },
  { quote: "Hard times may have held you down, but they will not last forever. When all is said and done, you will be increased.", author: "Joel Osteen" },
  { quote: "Rock bottom became the solid foundation on which I rebuilt my life.", author: "J.K. Rowling" },
  { quote: "Scars are proof that you were stronger than whatever tried to hurt you.", author: "Anonymous" },
  { quote: "Time doesn’t heal everything, but it sure teaches you how to live again.", author: "Christina Lauren" },
  { quote: "Healing is not about going back to the way things were, it’s about creating something new.", author: "Anonymous" },
  { quote: "Sometimes the smallest step in the right direction ends up being the biggest step of your life.", author: "Naeem Callaway" },
  { quote: "You don’t have to heal overnight. Give yourself the grace to go slow.", author: "Anonymous" },
  { quote: "The wound is the place where the light enters you.", author: "Rumi" },
  { quote: "When you can’t control what’s happening, challenge yourself to control how you respond to it.", author: "Anonymous" },
  { quote: "Happiness is not the absence of problems, it’s the ability to deal with them.", author: "Steve Maraboli" },
  { quote: "A smooth sea never made a skilled sailor.", author: "Franklin D. Roosevelt" },
  { quote: "Strength grows in the moments when you think you can’t go on but you keep going anyway.", author: "Anonymous" },
  { quote: "Even the darkest night will end and the sun will rise.", author: "Victor Hugo" }
];

// Get a random quote specifically for daily check-ins (uses the approved quotes)
export const getDailyCheckInQuote = (): Quote => {
  const randomIndex = Math.floor(Math.random() * FINAL_QUOTES.length);
  return FINAL_QUOTES[randomIndex];
};

// Get a random quote from FINAL_QUOTES for onboarding completion
export const getRandomQuote = (): Quote => {
  const randomIndex = Math.floor(Math.random() * FINAL_QUOTES.length);
  return FINAL_QUOTES[randomIndex];
};