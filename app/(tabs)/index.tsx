import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
} from 'react-native';
import { MapPin, Navigation, X, CheckCircle } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { checkAndUnlockAchievements, calculateDiscardPoints } from '@/lib/gamification';

interface CollectionPoint {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  accepted_types: string[];
  hours: string;
  phone: string | null;
}

export default function MapScreen() {
  const { user } = useAuth();
  const [collectionPoints, setCollectionPoints] = useState<CollectionPoint[]>([]);
  const [selectedPoint, setSelectedPoint] = useState<CollectionPoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const [wasteType, setWasteType] = useState('');
  const [weight, setWeight] = useState('');
  const [discarding, setDiscarding] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    loadCollectionPoints();
  }, []);

  const loadCollectionPoints = async () => {
    const { data, error } = await supabase
      .from('collection_points')
      .select('*')
      .eq('is_active', true)
      .order('city');

    if (data) {
      setCollectionPoints(data);
    }
    setLoading(false);
  };

  const handleDiscard = async () => {
    if (!wasteType || !weight || !selectedPoint) return;

    setDiscarding(true);

    const weightNum = parseFloat(weight);
    const pointsEarned = calculateDiscardPoints(weightNum);

    const { error: discardError } = await supabase.from('discards').insert({
      user_id: user?.id,
      collection_point_id: selectedPoint.id,
      waste_type: wasteType,
      estimated_weight: weightNum,
      points_earned: pointsEarned,
    });

    if (!discardError) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('points, total_discards')
        .eq('id', user?.id)
        .single();

      if (profile) {
        await supabase
          .from('profiles')
          .update({
            points: profile.points + pointsEarned,
            total_discards: profile.total_discards + 1,
          })
          .eq('id', user?.id);

        await checkAndUnlockAchievements(user?.id!);
      }

      setSuccessMessage(`Descarte registrado! Você ganhou ${pointsEarned} pontos!`);
      setWasteType('');
      setWeight('');
      setDiscardModalVisible(false);

      setTimeout(() => setSuccessMessage(''), 3000);
    }

    setDiscarding(false);
  };

  const groupedPoints = collectionPoints.reduce((acc, point) => {
    if (!acc[point.city]) {
      acc[point.city] = [];
    }
    acc[point.city].push(point);
    return acc;
  }, {} as Record<string, CollectionPoint[]>);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Pontos de Coleta</Text>
        <Text style={styles.headerSubtitle}>Rio Grande do Sul</Text>
      </View>

      {successMessage ? (
        <View style={styles.successBanner}>
          <CheckCircle size={20} color="#00B050" />
          <Text style={styles.successText}>{successMessage}</Text>
        </View>
      ) : null}

      <ScrollView style={styles.scrollView}>
        {Object.keys(groupedPoints).map((city) => (
          <View key={city} style={styles.citySection}>
            <Text style={styles.cityTitle}>{city}</Text>
            {groupedPoints[city].map((point) => (
              <TouchableOpacity
                key={point.id}
                style={styles.pointCard}
                onPress={() => setSelectedPoint(point)}>
                <View style={styles.pointHeader}>
                  <MapPin size={24} color="#00B050" />
                  <Text style={styles.pointName}>{point.name}</Text>
                </View>
                <Text style={styles.pointAddress}>{point.address}</Text>
                <Text style={styles.pointHours}>⏰ {point.hours}</Text>
                {point.phone && (
                  <Text style={styles.pointPhone}>📞 {point.phone}</Text>
                )}
                <View style={styles.typesContainer}>
                  {point.accepted_types.slice(0, 3).map((type, idx) => (
                    <View key={idx} style={styles.typeTag}>
                      <Text style={styles.typeText}>{type}</Text>
                    </View>
                  ))}
                  {point.accepted_types.length > 3 && (
                    <Text style={styles.moreTypes}>
                      +{point.accepted_types.length - 3}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal
        visible={selectedPoint !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedPoint(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedPoint(null)}>
              <X size={24} color="#333" />
            </TouchableOpacity>

            {selectedPoint && (
              <>
                <Text style={styles.modalTitle}>{selectedPoint.name}</Text>
                <Text style={styles.modalAddress}>{selectedPoint.address}</Text>
                <Text style={styles.modalCity}>{selectedPoint.city}, RS</Text>

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Horário</Text>
                  <Text style={styles.modalText}>⏰ {selectedPoint.hours}</Text>
                </View>

                {selectedPoint.phone && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalSectionTitle}>Contato</Text>
                    <Text style={styles.modalText}>📞 {selectedPoint.phone}</Text>
                  </View>
                )}

                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>Tipos aceitos</Text>
                  <View style={styles.typesContainer}>
                    {selectedPoint.accepted_types.map((type, idx) => (
                      <View key={idx} style={styles.typeTag}>
                        <Text style={styles.typeText}>{type}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.discardButton}
                  onPress={() => {
                    setSelectedPoint(null);
                    setDiscardModalVisible(true);
                  }}>
                  <Text style={styles.discardButtonText}>
                    Registrar Descarte Aqui
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={discardModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setDiscardModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setDiscardModalVisible(false)}>
              <X size={24} color="#333" />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Registrar Descarte</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tipo de resíduo</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ex: celular, notebook, bateria..."
                value={wasteType}
                onChangeText={setWasteType}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Peso estimado (kg)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="Ex: 0.5"
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
              />
            </View>

            <TouchableOpacity
              style={[
                styles.submitButton,
                (!wasteType || !weight || discarding) && styles.submitButtonDisabled,
              ]}
              onPress={handleDiscard}
              disabled={!wasteType || !weight || discarding}>
              <Text style={styles.submitButtonText}>
                {discarding ? 'Registrando...' : 'Confirmar Descarte'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  successBanner: {
    backgroundColor: '#E8F5E9',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  successText: {
    fontSize: 14,
    color: '#00B050',
    fontWeight: '600',
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  citySection: {
    marginTop: 16,
  },
  cityTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  pointCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pointHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  pointName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  pointAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  pointHours: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  pointPhone: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  typesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  typeTag: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  typeText: {
    fontSize: 12,
    color: '#00B050',
    fontWeight: '600',
  },
  moreTypes: {
    fontSize: 12,
    color: '#666',
    paddingVertical: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 8,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modalAddress: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  modalCity: {
    fontSize: 14,
    color: '#999',
    marginBottom: 24,
  },
  modalSection: {
    marginBottom: 20,
  },
  modalSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  modalText: {
    fontSize: 14,
    color: '#666',
  },
  discardButton: {
    backgroundColor: '#00B050',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 16,
  },
  discardButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#333',
  },
  submitButton: {
    backgroundColor: '#00B050',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
