export type ActivityTool = 'journal' | 'mood' | 'meditation' | 'breathing';

export interface Activity {
  text: string;
  tool?: ActivityTool;
}

export const ACTIVITIES: Activity[] = [
  { text: "Celebrate yourself! Write down 5 things you truly appreciate about who you are.", tool: "journal" },
  { text: "Craft a heartfelt birthday card. Show someone you truly appreciate them with your own creative touch." },
  { text: "Design your dream sandwich or meal. Get creative with your ultimate food fantasy!" },
  { text: "Dream big! List 5 amazing places you are itching to explore someday.", tool: "journal" },
  { text: "Ever blamed a fart on the dog? No judgment here, we have all been there! Spill the beans.", tool: "journal" },
  { text: "Find a motivating TED talk. Get inspired and learn something new from an amazing speaker." },
  { text: "If you could make up your own rules... What laws would you invent for the world and why?", tool: "journal" },
  { text: "Imagine and sketch your dream home. What would your perfect living space look like?" },
  { text: "Journal your recovery journey. Capture your feelings, celebrate milestones, and look forward to what is next.", tool: "journal" },
  { text: "Pause and appreciate. List 3 things you are genuinely thankful for today.", tool: "journal" },
  { text: "Plan a virtual get-together with friends. Stay connected and have some fun online." },
  { text: "Put together your ultimate feel-good playlist. Music is magic for lifting your spirits!" },
  { text: "Ready for a kitchen adventure? Try cooking something totally new and enjoy the discovery!" },
  { text: "Remember your loudest fart ever? Come on let us share a laugh about that hilariously honest moment!", tool: "journal" },
  { text: "Send a virtual hug. Who needs a little extra love from you right now?" },
  { text: "Take some time to just breathe. Meditate, clear your head, and hit the reset button.", tool: "meditation" },
  { text: "Thinking about growth? Name 3 ways you would genuinely like to improve yourself.", tool: "journal" },
  { text: "Try this calming breathing exercise. Imagine a green circle slowly turning grey as you breathe.", tool: "breathing" },
  { text: "Watch a beloved childhood movie. Get cozy and enjoy a wave of comforting nostalgia." },
  { text: "What are you feeling right now? Tune into your emotions and make the face that goes with it!", tool: "mood" },
  { text: "What is one small act of kindness you can do today? Think of a simple way to brighten someone day." },
  { text: "Write a letter to your future self. What do you hope to be doing one year from now?", tool: "journal" },
  { text: "Write a poem. Whether it is silly or deep let your words flow.", tool: "journal" },
  { text: "Write a special note to someone you care about. Tell them why they truly matter to you.", tool: "journal" }
];

export const getRandomActivity = (): string => {
  const randomIndex = Math.floor(Math.random() * ACTIVITIES.length);
  return ACTIVITIES[randomIndex].text;
};
