/**
 * Recruitment application questions. Answers are stored as JSON keyed by `id`,
 * so RSC can change these without a database migration.
 * TODO(RSC): confirm final questions before launch.
 */
export type ApplicationQuestion = {
  id: string;
  label: string;
  hint?: string;
  maxLength: number;
  required: boolean;
};

export const applicationQuestions: ApplicationQuestion[] = [
  {
    id: "about",
    label: "Tell us about yourself as a player",
    hint: "What do you play, how long have you played, and what are you looking for in RSC?",
    maxLength: 800,
    required: true,
  },
  {
    id: "experience",
    label: "Competitive experience",
    hint: "Leagues, ladders, tournaments, or previous teams. Write “none yet” if you are just starting out.",
    maxLength: 600,
    required: true,
  },
  {
    id: "availability",
    label: "When are you usually available to play?",
    hint: "Days, times, and your time zone.",
    maxLength: 300,
    required: true,
  },
];
