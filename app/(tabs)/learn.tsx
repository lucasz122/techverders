import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
} from 'react-native';
import { BookOpen, X, Award } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface Campaign {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  category: string;
  created_at: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  category: string;
  explanation: string;
}

const quizQuestions: QuizQuestion[] = [
  {
    question: 'O que é lixo eletrônico (e-waste)?',
    options: [
      'Apenas computadores velhos',
      'Dispositivos eletrônicos descartados como celulares, tablets e computadores',
      'Apenas pilhas e baterias',
      'Lixo comum misturado com eletrônicos',
    ],
    correctAnswer: 1,
    category: 'Conceitos',
    explanation: 'E-waste inclui todos os eletrônicos: celulares, computadores, TVs, tablets e eletrodomésticos.',
  },
  {
    question: 'Por que o descarte correto de e-lixo é importante?',
    options: [
      'Para economizar espaço no lixo',
      'Para evitar contaminação por metais pesados e recuperar materiais recicláveis',
      'Apenas para seguir a lei',
      'Não é importante',
    ],
    correctAnswer: 1,
    category: 'Impacto',
    explanation: 'Evita contaminação do solo e água, permite reciclagem de materiais valiosos como ouro e cobre.',
  },
  {
    question: 'Quanto CO₂ pode ser evitado ao reciclar 1 tonelada de e-lixo?',
    options: ['100 kg', '500 kg', '2 toneladas', '5 toneladas'],
    correctAnswer: 2,
    category: 'Sustentabilidade',
    explanation: 'Reciclar 1 tonelada evita até 2 toneladas de CO₂, ajudando a combater mudanças climáticas.',
  },
  {
    question: 'Quais metais preciosos podem ser recuperados do e-lixo?',
    options: [
      'Apenas ferro',
      'Ouro, prata e cobre',
      'Apenas plástico',
      'Nenhum metal',
    ],
    correctAnswer: 1,
    category: 'Reciclagem',
    explanation: 'Eletrônicos contêm ouro, prata, cobre e paládio que podem ser recuperados e reutilizados.',
  },
  {
    question: 'Qual é o tempo de decomposição de uma bateria de celular?',
    options: ['1 ano', '10 anos', '100 anos', 'Mais de 500 anos'],
    correctAnswer: 3,
    category: 'Impacto',
    explanation: 'Baterias levam mais de 500 anos para se degradar, liberando substâncias tóxicas.',
  },
  {
    question: 'Qual é a Política Nacional de Resíduos Sólidos?',
    options: [
      'Lei 10.000/2010',
      'Lei 12.305/2010',
      'Lei 15.000/2015',
      'Lei 8.000/2008',
    ],
    correctAnswer: 1,
    category: 'Legislação',
    explanation: 'A Lei 12.305/2010 estabelece a responsabilidade compartilhada pelo ciclo de vida de produtos.',
  },
  {
    question: 'O que significa "logística reversa"?',
    options: [
      'Transportar lixo de volta para o fabricante',
      'Descartar no lixo comum',
      'Guardar eletrônicos velhos em casa',
      'Doar para qualquer pessoa',
    ],
    correctAnswer: 0,
    category: 'Conceitos',
    explanation: 'Logística reversa é o retorno de produtos ao fabricante ou pontos de coleta para reciclagem adequada.',
  },
  {
    question: 'Qual ODS relaciona-se com descarte correto de e-lixo?',
    options: [
      'ODS 1 - Pobreza',
      'ODS 12 - Consumo Responsável',
      'ODS 4 - Educação',
      'ODS 16 - Paz',
    ],
    correctAnswer: 1,
    category: 'Sustentabilidade',
    explanation: 'O ODS 12 promove padrões de consumo e produção sustentáveis, incluindo reciclagem.',
  },
];

export default function LearnScreen() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [quizModalVisible, setQuizModalVisible] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  useEffect(() => {
    loadCampaigns();
  }, []);

  const loadCampaigns = async () => {
    const { data } = await supabase
      .from('campaigns')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (data) {
      setCampaigns(data);
    }
    setLoading(false);
  };

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      tip: 'Dica',
      campaign: 'Campanha',
      video: 'Vídeo',
      quiz: 'Quiz',
    };
    return labels[category] || category;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      tip: '#00B050',
      campaign: '#007ACC',
      video: '#F97316',
      quiz: '#8B5CF6',
    };
    return colors[category] || '#666';
  };

  const startQuiz = () => {
    setCurrentQuestion(0);
    setScore(0);
    setQuizCompleted(false);
    setSelectedAnswer(null);
    setQuizModalVisible(true);
  };

  const handleAnswer = async (answerIndex: number) => {
    setSelectedAnswer(answerIndex);

    setTimeout(() => {
      const isCorrect =
        answerIndex === quizQuestions[currentQuestion].correctAnswer;
      if (isCorrect) {
        setScore(score + 1);
      }

      if (currentQuestion < quizQuestions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
        setSelectedAnswer(null);
      } else {
        setQuizCompleted(true);
        if (user && score + (isCorrect ? 1 : 0) >= 3) {
          awardQuizPoints();
        }
      }
    }, 1000);
  };

  const awardQuizPoints = async () => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('points')
      .eq('id', user?.id)
      .single();

    if (profile) {
      await supabase
        .from('profiles')
        .update({ points: profile.points + 50 })
        .eq('id', user?.id);
    }
  };

  const resetQuiz = () => {
    setQuizModalVisible(false);
    setCurrentQuestion(0);
    setScore(0);
    setQuizCompleted(false);
    setSelectedAnswer(null);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Aprenda</Text>
        <Text style={styles.headerSubtitle}>Educação Ambiental</Text>
      </View>

      <ScrollView style={styles.scrollView}>
        <TouchableOpacity style={styles.quizBanner} onPress={startQuiz}>
          <View style={styles.quizContent}>
            <Award size={32} color="#8B5CF6" />
            <View style={styles.quizInfo}>
              <Text style={styles.quizTitle}>Quiz TechVerde</Text>
              <Text style={styles.quizSubtitle}>
                Teste seus conhecimentos e ganhe 50 pontos!
              </Text>
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Conteúdo Educativo</Text>
          {campaigns.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Nenhum conteúdo disponível</Text>
            </View>
          ) : (
            campaigns.map((campaign) => (
              <TouchableOpacity
                key={campaign.id}
                style={styles.campaignCard}
                onPress={() => setSelectedCampaign(campaign)}>
                {campaign.image_url && (
                  <Image
                    source={{ uri: campaign.image_url }}
                    style={styles.campaignImage}
                  />
                )}
                <View style={styles.campaignContent}>
                  <View
                    style={[
                      styles.categoryBadge,
                      {
                        backgroundColor: getCategoryColor(campaign.category) + '20',
                      },
                    ]}>
                    <Text
                      style={[
                        styles.categoryText,
                        { color: getCategoryColor(campaign.category) },
                      ]}>
                      {getCategoryLabel(campaign.category)}
                    </Text>
                  </View>
                  <Text style={styles.campaignTitle}>{campaign.title}</Text>
                  <Text style={styles.campaignPreview} numberOfLines={2}>
                    {campaign.content}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.hashtagSection}>
          <Text style={styles.hashtagTitle}>Compartilhe nas redes sociais</Text>
          <View style={styles.hashtagContainer}>
            <Text style={styles.hashtag}>#DescarteCertoRS</Text>
            <Text style={styles.hashtag}>#TechVerdeRS</Text>
            <Text style={styles.hashtag}>#EwasteZeroRS</Text>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={selectedCampaign !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setSelectedCampaign(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setSelectedCampaign(null)}>
              <X size={24} color="#333" />
            </TouchableOpacity>

            <ScrollView>
              {selectedCampaign?.image_url && (
                <Image
                  source={{ uri: selectedCampaign.image_url }}
                  style={styles.modalImage}
                />
              )}

              {selectedCampaign && (
                <>
                  <View
                    style={[
                      styles.categoryBadge,
                      {
                        backgroundColor:
                          getCategoryColor(selectedCampaign.category) + '20',
                      },
                    ]}>
                    <Text
                      style={[
                        styles.categoryText,
                        { color: getCategoryColor(selectedCampaign.category) },
                      ]}>
                      {getCategoryLabel(selectedCampaign.category)}
                    </Text>
                  </View>

                  <Text style={styles.modalTitle}>{selectedCampaign.title}</Text>
                  <Text style={styles.modalText}>{selectedCampaign.content}</Text>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={quizModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={resetQuiz}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {!quizCompleted ? (
              <>
                <View style={styles.quizHeader}>
                  <Text style={styles.quizProgress}>
                    Pergunta {currentQuestion + 1} de {quizQuestions.length}
                  </Text>
                  <TouchableOpacity onPress={resetQuiz}>
                    <X size={24} color="#333" />
                  </TouchableOpacity>
                </View>

                <Text style={styles.questionText}>
                  {quizQuestions[currentQuestion].question}
                </Text>

                {quizQuestions[currentQuestion].options.map((option, index) => {
                  const isSelected = selectedAnswer === index;
                  const isCorrect =
                    index === quizQuestions[currentQuestion].correctAnswer;
                  const showResult = selectedAnswer !== null;

                  return (
                    <TouchableOpacity
                      key={index}
                      style={[
                        styles.optionButton,
                        showResult &&
                          isCorrect &&
                          styles.optionButtonCorrect,
                        showResult &&
                          isSelected &&
                          !isCorrect &&
                          styles.optionButtonWrong,
                      ]}
                      onPress={() => handleAnswer(index)}
                      disabled={selectedAnswer !== null}>
                      <Text
                        style={[
                          styles.optionText,
                          showResult && isCorrect && styles.optionTextCorrect,
                          showResult &&
                            isSelected &&
                            !isCorrect &&
                            styles.optionTextWrong,
                        ]}>
                        {option}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </>
            ) : (
              <>
                <Text style={styles.quizResultTitle}>Quiz Concluído!</Text>
                <Text style={styles.quizResultScore}>
                  Você acertou {score} de {quizQuestions.length} perguntas
                </Text>
                {score >= 3 ? (
                  <>
                    <Text style={styles.quizResultMessage}>
                      Parabéns! Você ganhou 50 pontos!
                    </Text>
                    <View style={styles.quizResultIcon}>
                      <Text style={styles.quizResultEmoji}>🏆</Text>
                    </View>
                  </>
                ) : (
                  <Text style={styles.quizResultMessage}>
                    Continue estudando sobre descarte consciente!
                  </Text>
                )}
                <TouchableOpacity style={styles.quizResetButton} onPress={resetQuiz}>
                  <Text style={styles.quizResetText}>Fechar</Text>
                </TouchableOpacity>
              </>
            )}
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
    backgroundColor: '#8B5CF6',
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
  quizBanner: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  quizContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  quizInfo: {
    flex: 1,
  },
  quizTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  quizSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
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
  },
  campaignCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  campaignImage: {
    width: '100%',
    height: 180,
  },
  campaignContent: {
    padding: 16,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  campaignTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  campaignPreview: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  hashtagSection: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  hashtagTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  hashtagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hashtag: {
    backgroundColor: '#00B050',
    color: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    maxHeight: '80%',
  },
  closeButton: {
    alignSelf: 'flex-end',
    padding: 8,
    marginBottom: 16,
  },
  modalImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  modalText: {
    fontSize: 16,
    color: '#666',
    lineHeight: 26,
  },
  quizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  quizProgress: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  questionText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 24,
    lineHeight: 30,
  },
  optionButton: {
    backgroundColor: '#F5F5F5',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  optionButtonCorrect: {
    backgroundColor: '#E8F5E9',
    borderWidth: 2,
    borderColor: '#00B050',
  },
  optionButtonWrong: {
    backgroundColor: '#FFE5E5',
    borderWidth: 2,
    borderColor: '#FF3B30',
  },
  optionText: {
    fontSize: 16,
    color: '#333',
  },
  optionTextCorrect: {
    color: '#00B050',
    fontWeight: 'bold',
  },
  optionTextWrong: {
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  quizResultTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  quizResultScore: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  quizResultMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
  },
  quizResultIcon: {
    alignItems: 'center',
    marginBottom: 24,
  },
  quizResultEmoji: {
    fontSize: 64,
  },
  quizResetButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  quizResetText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
