/** Shapes returned by the Quizen API (see the Next.js app's lib/services). */

export type Role = 'owner' | 'admin' | 'instructor' | 'member';
export type OrgType = 'school' | 'college' | 'company' | 'other';

export type Terms = {
  orgNoun: string;
  group: string;
  groups: string;
  member: string;
  members: string;
  instructor: string;
  instructors: string;
  admin: string;
  assessment: string;
  assessments: string;
};

export type Context = {
  user: { id: string; name: string; email: string };
  org: { id: string; name: string; type: OrgType; slug: string } | null;
  role: Role | null;
  terms: Terms;
};

export type OrgSummary = { id: string; name: string; type: OrgType; role: Role };

export type TabSwitchPolicy = 'off' | 'flag' | 'penalize' | 'auto_submit';

export type QuizSettings = {
  timeLimitMinutes: number;
  passingScore: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  revealAnswers: 'immediately' | 'after_due' | 'never';
  showLeaderboard: boolean;
  questionTimeSeconds: number;
  tabSwitchPolicy: TabSwitchPolicy;
  tabSwitchPenalty: number;
  tabSwitchLimit: number;
};

export type QuizSummary = {
  id: string;
  title: string;
  description: string;
  category: string;
  questionCount: number;
  totalPoints: number;
  visibility: 'public' | 'link' | 'org' | 'assigned' | 'private';
  status: 'draft' | 'published' | 'archived';
  settings: QuizSettings;
  availableFrom: string | null;
  dueAt: string | null;
  createdAt: string;
};

export type AssignedQuiz = QuizSummary & {
  state: 'todo' | 'in_progress' | 'done' | 'missed' | 'upcoming';
  attemptsUsed: number;
  attemptsLeft: number | null;
  bestScore: number | null;
  passed: boolean | null;
};

export type ManagedQuiz = QuizSummary & {
  author: string;
  updatedAt: string;
  attempts: number;
  participants: number;
  averageScore: number | null;
};

export type LibraryQuiz = {
  id: string;
  title: string;
  description: string;
  category: string;
  questionCount: number;
  timeLimitMinutes: number;
  author: string;
  attempts: number;
  createdAt: string;
};

export type LibraryPage = { items: LibraryQuiz[]; total: number; page: number; pageCount: number; categories: string[] };

export type AttemptListItem = {
  id: string;
  quizId: string;
  quizTitle: string;
  score: number;
  passed: boolean;
  correct: number;
  total: number;
  attemptNumber: number;
  durationSeconds: number | null;
  submittedAt: string;
  flagged: boolean;
  tabSwitches: number;
};

export type OrgOverview = {
  members: number;
  learners: number;
  staff: number;
  groups: number;
  published: number;
  drafts: number;
  attempts30d: number;
  averageScore30d: number | null;
  passRate30d: number | null;
  activity: { date: string; attempts: number }[];
  recent: { id: string; name: string; quizTitle: string; quizId: string; score: number; passed: boolean; submittedAt: string }[];
  upcoming: { id: string; title: string; dueAt: string }[];
};

export type Dashboard = {
  context: Context & { staff: boolean; canManageMembers: boolean };
  organizations: OrgSummary[];
  learner: { attempts: number; quizzes: number; averageScore: number | null; passRate: number | null };
  assigned: AssignedQuiz[];
  recent: AttemptListItem[];
  overview: OrgOverview | null;
};

export type StartSummary = {
  quiz: QuizSummary;
  canTake: boolean;
  canManage: boolean;
  blockedReason: string | null;
  attemptsUsed: number;
  attemptsLeft: number | null;
  hasInProgress: boolean;
  bestScore: number | null;
};

export type PlayerQuestion = { index: number; question: string; options: string[]; points: number };

export type PlayerState = {
  attemptId: string;
  attemptNumber: number;
  quiz: { id: string; title: string; description: string; timeLimitMinutes: number; passingScore: number };
  total: number;
  questions: PlayerQuestion[];
  sequential: boolean;
  position: number | null;
  positionStartedAt: string | null;
  rules: { questionTimeSeconds: number; tabSwitchPolicy: TabSwitchPolicy; tabSwitchPenalty: number; tabSwitchLimit: number };
  tabSwitches: number;
  answers: Record<string, string>;
  startedAt: string;
  deadline: string | null;
  serverNow: string;
};

/** Start/advance can instead report that the attempt is already over. */
export type Finished = { finished: true; attemptId: string };

export type LeaveResult = {
  tabSwitches: number;
  policy: TabSwitchPolicy;
  limit: number;
  penalty: number;
  submitted: boolean;
  attemptId: string;
};

export type ReviewQuestion = {
  index: number;
  question: string;
  options: string[];
  answer: string;
  selected: string | null;
  isCorrect: boolean;
  points: number;
  explanation: string;
};

export type AttemptReview = {
  id: string;
  quiz: { id: string; title: string; passingScore: number; showLeaderboard: boolean; revealAnswers: string; dueAt: string | null };
  taker: { name: string; email: string; isMe: boolean };
  canManage: boolean;
  revealed: boolean;
  attemptNumber: number;
  score: number;
  passed: boolean;
  correct: number;
  total: number;
  pointsEarned: number;
  pointsTotal: number;
  durationSeconds: number;
  submittedAt: string;
  autoSubmitted: boolean;
  submitReason: 'manual' | 'time' | 'tab_switch';
  integrity: { policy: TabSwitchPolicy; tabSwitches: number; flagged: boolean; penalty: number; rawScore: number; questionTimeSeconds: number };
  questions: ReviewQuestion[];
};

export type LeaderboardEntry = {
  rank: number;
  userId: string;
  name: string;
  score: number;
  durationSeconds: number;
  submittedAt: string;
  flagged: boolean;
  tabSwitches: number;
  penalty: number;
};

export type Analytics = {
  quiz: { id: string; title: string; passingScore: number; questionCount: number; visibility: string; status: string; dueAt: string | null };
  summary: {
    count: number;
    average: number;
    median: number;
    highest: number;
    lowest: number;
    attempts: number;
    participants: number;
    passRate: number;
    averageDurationSeconds: number;
    flaggedAttempts: number;
  };
  distribution: { from: number; to: number; count: number }[];
  items: { index: number; question: string; answer: string; correctRate: number | null; picks: { option: string; count: number; isAnswer: boolean }[] }[];
  completion: { expected: number; completed: number; pending: { id: string; name: string; email: string; externalId: string }[] } | null;
  attempts: {
    id: string;
    name: string;
    email: string;
    attemptNumber: number;
    score: number;
    passed: boolean;
    durationSeconds: number;
    submittedAt: string;
    flagged: boolean;
    tabSwitches: number;
    penalty: number;
    submitReason: string;
  }[];
};
