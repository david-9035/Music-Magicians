// Achievement definitions + unlock evaluation.
// Conditions are evaluated against computed stats and repertoire.
// stampShape: 'circular' | 'rectangular' — controls passport stamp appearance.

export const ACHIEVEMENTS = [
  { key: 'first_practice', title: 'First Practice', description: 'Complete your first practice session.', icon: '🎵', color: '#8B5CF6', xp: 10, stampShape: 'circular', stampColor: '#7C3AED' },
  { key: 'streak_3', title: '3-Day Streak', description: 'Practise on three consecutive days.', icon: '🔥', color: '#FF4F81', xp: 15, stampShape: 'rectangular', stampColor: '#E11D48' },
  { key: 'streak_7', title: '7-Day Streak', description: 'Practise on seven consecutive days.', icon: '🔥', color: '#FF4F81', xp: 30, stampShape: 'circular', stampColor: '#DC2626' },
  { key: 'sessions_10', title: '10 Sessions', description: 'Complete ten practice sessions.', icon: '🎯', color: '#3B82F6', xp: 25, stampShape: 'rectangular', stampColor: '#2563EB' },
  { key: 'first_mastered', title: 'First Mastered Piece', description: 'Master your first repertoire piece.', icon: '🎹', color: '#22C55E', xp: 30, stampShape: 'circular', stampColor: '#16A34A' },
  { key: 'minutes_100', title: '100 Minutes', description: 'Accumulate 100 minutes of practice.', icon: '⏱️', color: '#3B82F6', xp: 20, stampShape: 'rectangular', stampColor: '#3B82F6' },
  { key: 'minutes_500', title: '500 Minutes', description: 'Accumulate 500 minutes of practice.', icon: '⏱️', color: '#3B82F6', xp: 40, stampShape: 'circular', stampColor: '#0891B2' },
  { key: 'hours_1', title: '1 Hour', description: 'Practise for one hour total.', icon: '🕐', color: '#3B82F6', xp: 10, stampShape: 'circular', stampColor: '#0EA5E9' },
  { key: 'hours_5', title: '5 Hours', description: 'Practise for five hours total.', icon: '🕐', color: '#3B82F6', xp: 25, stampShape: 'rectangular', stampColor: '#0284C7' },
  { key: 'hours_10', title: '10 Hours', description: 'Accumulate ten hours of practice.', icon: '⏱️', color: '#3B82F6', xp: 50, stampShape: 'rectangular', stampColor: '#1E40AF' },
  { key: 'first_piece', title: 'First Piece', description: 'Add your first repertoire piece.', icon: '🎼', color: '#FACC15', xp: 10, stampShape: 'circular', stampColor: '#EAB308' },
  { key: 'pieces_5', title: '5 Pieces', description: 'Add five pieces to your repertoire.', icon: '🎼', color: '#FACC15', xp: 25, stampShape: 'circular', stampColor: '#CA8A04' },
  { key: 'xp_100', title: '100 XP', description: 'Earn 100 XP.', icon: '⭐', color: '#FACC15', xp: 15, stampShape: 'circular', stampColor: '#CA8A04' },
  { key: 'xp_500', title: '500 XP', description: 'Earn 500 XP.', icon: '⭐', color: '#FACC15', xp: 30, stampShape: 'rectangular', stampColor: '#CA8A04' },
  { key: 'streak_30', title: '30-Day Streak', description: 'Practise on thirty consecutive days.', icon: '🔥', color: '#FF4F81', xp: 50, stampShape: 'circular', stampColor: '#B91C1C' },
  { key: 'hours_100', title: '100 Hours', description: 'Accumulate one hundred hours of practice.', icon: '⏱️', color: '#3B82F6', xp: 80, stampShape: 'rectangular', stampColor: '#1E3A8A' },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.key, a]));

// Returns array of achievement keys that should be unlocked given current state.
export function evaluateAchievements({ stats, piecesCompleted, piecesCount }) {
  const unlocked = [];
  if (stats.sessionsCount >= 1) unlocked.push('first_practice');
  if (stats.longestStreak >= 3) unlocked.push('streak_3');
  if (stats.longestStreak >= 7) unlocked.push('streak_7');
  if (stats.longestStreak >= 30) unlocked.push('streak_30');
  if (stats.sessionsCount >= 10) unlocked.push('sessions_10');
  if (piecesCompleted >= 1) unlocked.push('first_mastered');
  if (stats.totalSeconds >= 100 * 60) unlocked.push('minutes_100');
  if (stats.totalSeconds >= 500 * 60) unlocked.push('minutes_500');
  if (stats.totalSeconds >= 3600) unlocked.push('hours_1');
  if (stats.totalSeconds >= 5 * 3600) unlocked.push('hours_5');
  if (stats.totalSeconds >= 10 * 3600) unlocked.push('hours_10');
  if (stats.totalSeconds >= 100 * 3600) unlocked.push('hours_100');
  if ((piecesCount || 0) >= 1) unlocked.push('first_piece');
  if ((piecesCount || 0) >= 5) unlocked.push('pieces_5');
  if (stats.totalXp >= 100) unlocked.push('xp_100');
  if (stats.totalXp >= 500) unlocked.push('xp_500');
  return unlocked;
}