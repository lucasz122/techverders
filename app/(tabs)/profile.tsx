import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { User, Award, Trophy, LogOut, History } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface Profile {
  full_name: string | null;
  email: string;
  points: number;
  total_discards: number;
}

interface UserAchievement {
  achievement_id: string;
  unlocked_at: string;
  achievements: {
    name: string;
    description: string;
    icon: string;
  };
}

interface Discard {
  id: string;
  waste_type: string;
  estimated_weight: number;
  points_earned: number;
  created_at: string;
  collection_points: {
    name: string;
    city: string;
  } | null;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [recentDiscards, setRecentDiscards] = useState<Discard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadProfile();
      loadAchievements();
      loadRecentDiscards();
    }
  }, [user]);

  const loadProfile = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user?.id)
      .single();

    if (data) {
      setProfile(data);
    }
    setLoading(false);
  };

  const loadAchievements = async () => {
    const { data } = await supabase
      .from('user_achievements')
      .select('achievement_id, unlocked_at, achievements(name, description, icon)')
      .eq('user_id', user?.id)
      .order('unlocked_at', { ascending: false });

    if (data) {
      setAchievements(data as UserAchievement[]);
    }
  };

  const loadRecentDiscards = async () => {
    const { data } = await supabase
      .from('discards')
      .select('id, waste_type, estimated_weight, points_earned, created_at, collection_points(name, city)')
      .eq('user_id', user?.id)
      .order('created_at', { ascending: false })
      .limit(5);

    if (data) {
      setRecentDiscards(data as Discard[]);
    }
  };

  const handleSignOut = async () => {
    Alert.alert('Sair', 'Deseja realmente sair da sua conta?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Sair',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/auth/login');
        },
      },
    ]);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  if (loading || !profile) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Carregando...</Text>
        </View>
      </View>
    );
  }

  const rank =
    profile.points >= 500
      ? 'Guardião Ambiental'
      : profile.points >= 100
      ? 'Reciclador Gaúcho'
      : 'Iniciante';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View style={styles.avatar}>
            <User size={40} color="#FFFFFF" />
          </View>
          <View style={styles.headerInfo}>
            <Text style={styles.headerName}>
              {profile.full_name || 'Usuário'}
            </Text>
            <Text style={styles.headerEmail}>{profile.email}</Text>
            <View style={styles.rankBadge}>
              <Trophy size={14} color="#FFD700" />
              <Text style={styles.rankText}>{rank}</Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{profile.points}</Text>
            <Text style={styles.statLabel}>Pontos</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{profile.total_discards}</Text>
            <Text style={styles.statLabel}>Descartes</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{achievements.length}</Text>
            <Text style={styles.statLabel}>Conquistas</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Award size={24} color="#00B050" />
            <Text style={styles.sectionTitle}>Conquistas</Text>
          </View>
          {achievements.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Você ainda não tem conquistas.{'\n'}
                Faça seu primeiro descarte para desbloquear!
              </Text>
            </View>
          ) : (
            achievements.map((item, index) => (
              <View key={index} style={styles.achievementCard}>
                <Text style={styles.achievementIcon}>
                  {item.achievements.icon}
                </Text>
                <View style={styles.achievementInfo}>
                  <Text style={styles.achievementName}>
                    {item.achievements.name}
                  </Text>
                  <Text style={styles.achievementDescription}>
                    {item.achievements.description}
                  </Text>
                  <Text style={styles.achievementDate}>
                    Desbloqueado em {formatDate(item.unlocked_at)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <History size={24} color="#007ACC" />
            <Text style={styles.sectionTitle}>Histórico Recente</Text>
          </View>
          {recentDiscards.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>
                Nenhum descarte registrado ainda.{'\n'}
                Comece agora e ganhe pontos!
              </Text>
            </View>
          ) : (
            recentDiscards.map((discard) => (
              <View key={discard.id} style={styles.discardCard}>
                <View style={styles.discardHeader}>
                  <Text style={styles.discardType}>{discard.waste_type}</Text>
                  <Text style={styles.discardPoints}>
                    +{discard.points_earned} pts
                  </Text>
                </View>
                <Text style={styles.discardWeight}>
                  {discard.estimated_weight} kg
                </Text>
                {discard.collection_points && (
                  <Text style={styles.discardLocation}>
                    {discard.collection_points.name},{' '}
                    {discard.collection_points.city}
                  </Text>
                )}
                <Text style={styles.discardDate}>
                  {formatDate(discard.created_at)}
                </Text>
              </View>
            ))
          )}
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
          <LogOut size={20} color="#FF3B30" />
          <Text style={styles.logoutText}>Sair da Conta</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>TechVerdeRS</Text>
          <Text style={styles.footerSubtext}>
            #DescarteCertoRS #TechVerdeRS #EwasteZeroRS
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#00B050',
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerEmail: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.9,
    marginBottom: 8,
  },
  rankBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  rankText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#00B050',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 22,
  },
  achievementCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  achievementIcon: {
    fontSize: 40,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  achievementDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  achievementDate: {
    fontSize: 12,
    color: '#999',
  },
  discardCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  discardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  discardType: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  discardPoints: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#00B050',
  },
  discardWeight: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  discardLocation: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  discardDate: {
    fontSize: 12,
    color: '#999',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 24,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FF3B30',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF3B30',
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 32,
  },
  footerText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});
