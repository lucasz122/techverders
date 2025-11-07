import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';
import { BarChart3, TrendingUp, Users, Leaf } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';

interface Stats {
  totalWeight: number;
  co2Avoided: number;
  totalDiscards: number;
  activeUsers: number;
}

interface CityStats {
  city: string;
  count: number;
}

export default function DashboardScreen() {
  const [stats, setStats] = useState<Stats>({
    totalWeight: 0,
    co2Avoided: 0,
    totalDiscards: 0,
    activeUsers: 0,
  });
  const [cityStats, setCityStats] = useState<CityStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    const { data: discards } = await supabase
      .from('discards')
      .select('estimated_weight, collection_point_id, collection_points(city)');

    const { data: profiles } = await supabase.from('profiles').select('id');

    if (discards) {
      const totalWeight = discards.reduce(
        (sum, d) => sum + (d.estimated_weight || 0),
        0
      );
      const co2Avoided = totalWeight * 2;

      const cityCounts: Record<string, number> = {};
      discards.forEach((discard: any) => {
        const city = discard.collection_points?.city;
        if (city) {
          cityCounts[city] = (cityCounts[city] || 0) + 1;
        }
      });

      const cityStatsArray = Object.entries(cityCounts)
        .map(([city, count]) => ({ city, count }))
        .sort((a, b) => b.count - a.count);

      setStats({
        totalWeight: Math.round(totalWeight * 10) / 10,
        co2Avoided: Math.round(co2Avoided * 10) / 10,
        totalDiscards: discards.length,
        activeUsers: profiles?.length || 0,
      });

      setCityStats(cityStatsArray);
    }

    setLoading(false);
  };

  const maxCount = Math.max(...cityStats.map((c) => c.count), 1);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Dashboard</Text>
        <Text style={styles.headerSubtitle}>Impacto Ambiental</Text>
      </View>

      <ScrollView style={styles.scrollView}>
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.greenCard]}>
            <Leaf size={32} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats.totalWeight} kg</Text>
            <Text style={styles.statLabel}>E-lixo Reciclado</Text>
          </View>

          <View style={[styles.statCard, styles.blueCard]}>
            <TrendingUp size={32} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats.co2Avoided} kg</Text>
            <Text style={styles.statLabel}>CO₂ Evitado</Text>
          </View>

          <View style={[styles.statCard, styles.purpleCard]}>
            <BarChart3 size={32} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats.totalDiscards}</Text>
            <Text style={styles.statLabel}>Total de Descartes</Text>
          </View>

          <View style={[styles.statCard, styles.orangeCard]}>
            <Users size={32} color="#FFFFFF" />
            <Text style={styles.statValue}>{stats.activeUsers}</Text>
            <Text style={styles.statLabel}>Usuários Ativos</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Descartes por Cidade</Text>
          <View style={styles.chartContainer}>
            {cityStats.length === 0 ? (
              <Text style={styles.emptyText}>
                Nenhum descarte registrado ainda
              </Text>
            ) : (
              cityStats.map((item, index) => (
                <View key={index} style={styles.barRow}>
                  <Text style={styles.cityName}>{item.city}</Text>
                  <View style={styles.barContainer}>
                    <View
                      style={[
                        styles.bar,
                        { width: `${(item.count / maxCount) * 100}%` },
                      ]}
                    />
                    <Text style={styles.barValue}>{item.count}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Impacto Ambiental</Text>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>O que significa isso?</Text>
            <Text style={styles.infoText}>
              • Cada tonelada de e-lixo reciclado evita a emissão de até 2
              toneladas de CO₂
            </Text>
            <Text style={styles.infoText}>
              • Metais preciosos como ouro, prata e cobre são recuperados
            </Text>
            <Text style={styles.infoText}>
              • Evita contaminação do solo e da água por metais pesados
            </Text>
            <Text style={styles.infoText}>
              • Contribui para os Objetivos de Desenvolvimento Sustentável da ONU
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Meta Coletiva</Text>
          <View style={styles.goalCard}>
            <Text style={styles.goalTitle}>Meta do Rio Grande do Sul</Text>
            <Text style={styles.goalSubtitle}>1.000 kg de e-lixo reciclado</Text>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.min((stats.totalWeight / 1000) * 100, 100)}%` },
                ]}
              />
            </View>
            <Text style={styles.progressText}>
              {Math.round((stats.totalWeight / 1000) * 100)}% concluído
            </Text>
          </View>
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
    backgroundColor: '#007ACC',
    paddingTop: 60,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  scrollView: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  statCard: {
    width: '48%',
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  greenCard: {
    backgroundColor: '#00B050',
  },
  blueCard: {
    backgroundColor: '#007ACC',
  },
  purpleCard: {
    backgroundColor: '#8B5CF6',
  },
  orangeCard: {
    backgroundColor: '#F97316',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 12,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: '#FFFFFF',
    opacity: 0.9,
  },
  section: {
    marginTop: 8,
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
  chartContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyText: {
    textAlign: 'center',
    color: '#999',
    fontSize: 14,
    paddingVertical: 20,
  },
  cityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  rankBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#00B050',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  cityInfo: {
    flex: 1,
  },
  cityName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  cityStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cityStatText: {
    fontSize: 13,
    color: '#666',
  },
  cityDivider: {
    fontSize: 13,
    color: '#CCC',
  },
  rankEmoji: {
    fontSize: 24,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  userBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F97316',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userBadgeText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  userStats: {
    fontSize: 13,
    color: '#666',
  },
  userPoints: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF9E6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  userPointsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#F97316',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 24,
    marginBottom: 8,
  },
  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  goalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  goalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  progressBar: {
    height: 12,
    backgroundColor: '#E0E0E0',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#00B050',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#00B050',
    textAlign: 'center',
  },
});
