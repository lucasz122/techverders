import { supabase } from './supabase';

export const checkAndUnlockAchievements = async (userId: string) => {
  const { data: profile } = await supabase
    .from('profiles')
    .select('points, total_discards')
    .eq('id', userId)
    .single();

  if (!profile) return;

  const { data: achievements } = await supabase.from('achievements').select('*');

  if (!achievements) return;

  const { data: userAchievements } = await supabase
    .from('user_achievements')
    .select('achievement_id')
    .eq('user_id', userId);

  const unlockedIds = new Set(
    userAchievements?.map((ua) => ua.achievement_id) || []
  );

  for (const achievement of achievements) {
    if (unlockedIds.has(achievement.id)) continue;

    const meetsPointsRequirement =
      achievement.points_required === 0 ||
      profile.points >= achievement.points_required;
    const meetsDiscardsRequirement =
      achievement.discards_required === 0 ||
      profile.total_discards >= achievement.discards_required;

    if (meetsPointsRequirement && meetsDiscardsRequirement) {
      await supabase.from('user_achievements').insert({
        user_id: userId,
        achievement_id: achievement.id,
      });
    }
  }
};

export const calculateDiscardPoints = (weight: number): number => {
  return Math.floor(weight * 10);
};

export const updateEnvironmentalStats = async () => {
  const today = new Date().toISOString().split('T')[0];

  const { data: discards } = await supabase
    .from('discards')
    .select('estimated_weight');

  const { data: profiles } = await supabase.from('profiles').select('id');

  if (discards) {
    const totalWeight = discards.reduce(
      (sum, d) => sum + (d.estimated_weight || 0),
      0
    );
    const co2Avoided = totalWeight * 2;

    await supabase
      .from('environmental_stats')
      .upsert(
        {
          date: today,
          total_weight: totalWeight,
          co2_avoided: co2Avoided,
          total_discards: discards.length,
          active_users: profiles?.length || 0,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'date' }
      );
  }
};
