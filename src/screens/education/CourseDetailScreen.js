import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Modal, 
  Dimensions, 
  ActivityIndicator 
} from '../../theme/native';
import { useDispatch, useSelector } from 'react-redux';
import Icon from '../../theme/Icon';
import { WebView } from '../../theme/WebView';
import { useContentInsets } from '../../hooks/useContentInsets';
import { fetchCourseDetail } from '../../store/educationSlice';
import { useCurrency } from '../../context/CurrencyContext';

const { width } = Dimensions.get('window');

const THEME = {
  bg: '#0B0D10',
  card: '#15191D',
  border: '#262D35',
  gold: '#D8B459',
  goldMuted: 'rgba(216,180,89, 0.12)',
  white: '#EAECEF',
  silver: '#B7BDC6',
  grey: '#848E9C',
  green: '#36B889',
  greenMuted: 'rgba(14, 203, 129, 0.12)',
  orange: '#F6A609',
  orangeMuted: 'rgba(246, 166, 9, 0.12)',
  red: '#E46B71',
  redMuted: 'rgba(246, 70, 93, 0.12)'
};

const DIFFICULTY_CONFIG = {
  beginner: { label: 'BEGINNER', color: THEME.green, bg: THEME.greenMuted },
  intermediate: { label: 'INTERMEDIATE', color: THEME.orange, bg: THEME.orangeMuted },
  advanced: { label: 'ADVANCED', color: THEME.red, bg: THEME.redMuted },
  default: { label: 'ALL LEVELS', color: THEME.gold, bg: THEME.goldMuted }
};

export const CourseDetailScreen = ({ route, navigation }) => {
  const { courseId } = route.params || {};
  const insets = useContentInsets();
  const dispatch = useDispatch();
  const { currentCourse: course, isLoading } = useSelector(s => s.education);
  const { formatAmount } = useCurrency();

  const [activeLesson, setActiveLesson] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [videoLoading, setVideoLoading] = useState(true);

  useEffect(() => {
    if (courseId) {
      dispatch(fetchCourseDetail(courseId));
    }
  }, [dispatch, courseId]);

  const openLessonPlayer = (lesson) => {
    setActiveLesson(lesson);
    setVideoLoading(true);
    setModalVisible(true);
  };

  const getNextLesson = () => {
    if (!course || !course.lessons || !activeLesson) return null;
    const currentIndex = course.lessons.findIndex(l => l.id === activeLesson.id);
    if (currentIndex >= 0 && currentIndex < course.lessons.length - 1) {
      return course.lessons[currentIndex + 1];
    }
    return null;
  };

  const getPrevLesson = () => {
    if (!course || !course.lessons || !activeLesson) return null;
    const currentIndex = course.lessons.findIndex(l => l.id === activeLesson.id);
    if (currentIndex > 0) {
      return course.lessons[currentIndex - 1];
    }
    return null;
  };

  const playNext = () => {
    const next = getNextLesson();
    if (next) {
      setActiveLesson(next);
      setVideoLoading(true);
    }
  };

  const playPrev = () => {
    const prev = getPrevLesson();
    if (prev) {
      setActiveLesson(prev);
      setVideoLoading(true);
    }
  };

  const generateVideoHtml = (url) => {
    if (!url) return '';
    const isDirectMp4 = url.match(/\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i) || url.includes('/storage/education/videos/');
    const isYoutube = url.includes('youtube.com') || url.includes('youtu.be');

    let videoContent = '';
    if (isYoutube) {
      let videoId = '';
      if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1]?.split('?')[0];
      } else if (url.includes('v=')) {
        videoId = url.split('v=')[1]?.split('&')[0];
      } else if (url.includes('embed/')) {
        videoId = url.split('embed/')[1]?.split('?')[0];
      }
      videoContent = `<iframe width="100%" height="100%" src="https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="border:0;width:100%;height:100vh;"></iframe>`;
    } else {
      videoContent = `
        <video controls autoplay playsinline style="width:100%;height:100vh;object-fit:contain;background:#000;">
          <source src="${url}" type="video/mp4">
          Your browser does not support video playback.
        </video>
      `;
    }

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; background: #000000; }
            body, html { width: 100%; height: 100%; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #000; }
          </style>
        </head>
        <body>
          ${videoContent}
        </body>
      </html>
    `;
  };

  if (isLoading && !course) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color={THEME.gold} />
        <Text style={styles.loadingText}>Loading course...</Text>
      </View>
    );
  }

  if (!course) {
    return (
      <View style={[styles.container, styles.center]}>
        <Icon name="alert-circle-outline" size={28} color={THEME.grey} style={{ marginBottom: 12 }} />
        <Text style={styles.errorTitle}>Course not available</Text>
        <Text style={styles.unavailableDescription}>Return to the academy and choose another course.</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>Back to Academy</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const diff = DIFFICULTY_CONFIG[course.difficulty?.toLowerCase()] || DIFFICULTY_CONFIG.default;
  const lessons = course.lessons || [];

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 115 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Course Header Banner */}
        <View style={styles.courseHeader}>
          <View style={styles.metaRow}>
            <View style={[styles.diffBadge, { backgroundColor: diff.bg, borderColor: diff.color + '40' }]}>
              <Text style={[styles.diffBadgeText, { color: diff.color }]}>{diff.label}</Text>
            </View>
            {course.category?.name && (
              <View style={styles.catBadge}>
                <Text style={styles.catBadgeText}>{course.category.name}</Text>
              </View>
            )}
            <View style={styles.priceTag}>
              <Text style={styles.priceText}>
                {course.is_free ? 'FREE' : formatAmount(course.price)}
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{course.title}</Text>
          
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Icon name="clock-outline" size={15} color={THEME.gold} style={{ marginRight: 5 }} />
              <Text style={styles.statText}>{course.estimated_hours || 1} Hours</Text>
            </View>
            <Text style={styles.statDot}>•</Text>
            <View style={styles.statItem}>
              <Icon name="play-circle-outline" size={15} color={THEME.gold} style={{ marginRight: 5 }} />
              <Text style={styles.statText}>{lessons.length} {lessons.length === 1 ? 'Lesson' : 'Lessons'}</Text>
            </View>
          </View>
        </View>

        {/* Overview Description */}
        {course.description ? (
          <View style={styles.descCard}>
            <Text style={styles.sectionHeading}>Course overview</Text>
            <Text style={styles.descText}>{course.description}</Text>
          </View>
        ) : null}

        {/* Curriculum Lessons Section */}
        <View style={styles.curriculumSection}>
          <View style={styles.curriculumHeader}>
            <Text style={styles.sectionHeading}>Lessons</Text>
            <Text style={styles.curriculumSub}>{lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}</Text>
          </View>

          {lessons.map((lesson, idx) => (
            <TouchableOpacity 
              key={lesson.id} 
              style={styles.lessonCard}
              activeOpacity={0.78}
              onPress={() => openLessonPlayer(lesson)}
            >
              <View style={styles.lessonIndexBadge}>
                <Text style={styles.lessonIndexText}>
                  {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                </Text>
              </View>

              <View style={styles.lessonInfo}>
                <Text style={styles.lessonTitle} numberOfLines={2}>{lesson.title}</Text>
                <View style={styles.lessonMetaRow}>
                  <Icon name="clock-time-three-outline" size={12} color={THEME.grey} style={{ marginRight: 4 }} />
                  <Text style={styles.lessonDuration}>
                    {lesson.duration_minutes ? `${lesson.duration_minutes} min` : lesson.video_url ? 'Video lesson' : 'Lesson notes'}
                  </Text>
                  {lesson.content && (
                    <>
                      <Text style={styles.statDot}>•</Text>
                      <Icon name="text-box-check-outline" size={12} color={THEME.green} style={{ marginRight: 4 }} />
                      <Text style={[styles.lessonDuration, { color: THEME.green }]}>Notes</Text>
                    </>
                  )}
                </View>
              </View>

              <View style={styles.playIconContainer}>
                <Icon name="play" size={18} color={THEME.gold} />
              </View>
            </TouchableOpacity>
          ))}

          {lessons.length === 0 && (
            <View style={styles.noLessonsCard}>
              <Icon name="book-open-page-variant-outline" size={26} color={THEME.grey} style={{ marginBottom: 8 }} />
              <Text style={styles.noLessonsTitle}>Lessons are on the way</Text>
              <Text style={styles.noLessonsSubtitle}>Lessons will appear here when they are published.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Embedded Video Player & Lesson Notes Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity 
              style={styles.modalCloseBtn} 
              onPress={() => setModalVisible(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon name="close" size={22} color={THEME.white} />
            </TouchableOpacity>
            <View style={{ flex: 1, paddingHorizontal: 10 }}>
              <Text style={styles.modalCourseName} numberOfLines={1}>{course.title}</Text>
              <Text style={styles.modalLessonName} numberOfLines={1}>{activeLesson?.title}</Text>
            </View>
          </View>

          {/* Video Player Container */}
          <View style={styles.videoPlayerBox}>
            {activeLesson?.video_url ? (
              <>
                <WebView
                  key={activeLesson.id}
                  originWhitelist={['*']}
                  source={{ html: generateVideoHtml(activeLesson.video_url) }}
                  style={styles.webView}
                  allowsFullscreenVideo={true}
                  allowsInlineMediaPlayback={true}
                  mediaPlaybackRequiresUserAction={false}
                  javaScriptEnabled={true}
                  domStorageEnabled={true}
                  onLoadEnd={() => setVideoLoading(false)}
                />
                {videoLoading && (
                  <View style={styles.videoLoaderOverlay}>
                    <ActivityIndicator size="large" color={THEME.gold} />
                    <Text style={styles.videoLoaderText}>Loading video stream...</Text>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.noVideoPlaceholder}>
                <Icon name="video-off-outline" size={28} color={THEME.grey} style={{ marginBottom: 6 }} />
                <Text style={styles.noVideoTitle}>Video not available yet</Text>
                <Text style={styles.noVideoText}>You can read the lesson notes below.</Text>
              </View>
            )}
          </View>

          {/* Lesson Details & Navigation */}
          <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalScrollContent}>
            {/* Quick Navigation Controls */}
            <View style={styles.navButtonsRow}>
              <TouchableOpacity 
                style={[styles.navBtn, !getPrevLesson() && styles.navBtnDisabled]} 
                onPress={playPrev}
                disabled={!getPrevLesson()}
              >
                <Icon name="chevron-left" size={18} color={getPrevLesson() ? THEME.gold : THEME.grey} />
                <Text style={[styles.navBtnText, !getPrevLesson() && styles.navBtnTextDisabled]}>Previous</Text>
              </TouchableOpacity>

              <View style={styles.durationPill}>
                <Icon name="clock-outline" size={13} color={THEME.gold} style={{ marginRight: 4 }} />
                <Text style={styles.durationPillText}>
                  {activeLesson?.duration_minutes ? `${activeLesson.duration_minutes} min` : 'Module'}
                </Text>
              </View>

              <TouchableOpacity 
                style={[styles.navBtn, !getNextLesson() && styles.navBtnDisabled]} 
                onPress={playNext}
                disabled={!getNextLesson()}
              >
                <Text style={[styles.navBtnText, !getNextLesson() && styles.navBtnTextDisabled]}>Next</Text>
                <Icon name="chevron-right" size={18} color={getNextLesson() ? THEME.gold : THEME.grey} />
              </TouchableOpacity>
            </View>

            {/* Lesson Title & Description */}
            <Text style={styles.modalDetailTitle}>{activeLesson?.title}</Text>
            {activeLesson?.description ? (
              <Text style={styles.modalDetailDesc}>{activeLesson.description}</Text>
            ) : null}

            {/* Markdown Study Notes */}
            {activeLesson?.content ? (
              <View style={styles.notesCard}>
                <View style={styles.notesHeader}>
                  <Icon name="book-open-outline" size={16} color={THEME.gold} style={{ marginRight: 6 }} />
                  <Text style={styles.notesHeading}>Lesson notes</Text>
                </View>
                <Text style={styles.notesContent}>{activeLesson.content}</Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  content: {
    padding: 20,
    paddingBottom: 132,
  },
  loadingText: {
    color: THEME.silver,
    fontSize: 14,
    marginTop: 12,
  },
  errorTitle: {
    color: THEME.white,
    fontSize: 19,
    fontWeight: '500',
    marginBottom: 10,
  },
  backButton: {
    backgroundColor: THEME.gold,
    paddingHorizontal: 20,
    borderRadius: 10,
    paddingVertical: 12,
  },
  backButtonText: {
    color: THEME.bg,
    fontSize: 12,
    fontWeight: '500',
  },
  // Course Header
  courseHeader: {
    borderColor: '#283038',
    borderRadius: 18,
    shadowOpacity: 0,
    elevation: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    padding: 0,
    paddingTop: 8,
    marginBottom: 26,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 17,
  },
  diffBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 0,
  },
  diffBadgeText: {
    letterSpacing: 0.5,
    fontSize: 9,
    fontWeight: '500',
  },
  catBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  catBadgeText: {
    color: THEME.silver,
    fontSize: 11,
    fontWeight: '600',
  },
  priceTag: {
    backgroundColor: THEME.goldMuted,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    borderColor: 'rgba(216,180,89,0.3)',
    borderWidth: 0,
  },
  priceText: {
    color: THEME.gold,
    fontSize: 10,
    fontWeight: '500',
  },
  title: {
    marginBottom: 12,
    color: '#F0F2F4',
    fontSize: 22,
    lineHeight: 29,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    color: THEME.silver,
    fontSize: 12,
    fontWeight: '400',
  },
  statDot: {
    color: THEME.border,
    marginHorizontal: 8,
    fontSize: 12,
  },
  // Description Card
  descCard: {
    borderRadius: 18,
    borderColor: THEME.border,
    backgroundColor: 'transparent',
    borderWidth: 0,
    padding: 0,
    paddingVertical: 10,
    marginBottom: 24,
  },
  sectionHeading: {
    color: THEME.white,
    marginBottom: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  descText: {
    color: '#B2BAC2',
    fontSize: 13,
    lineHeight: 23,
  },
  // Curriculum
  curriculumSection: {
    marginBottom: 20,
  },
  curriculumHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  curriculumSub: {
    color: THEME.grey,
    fontSize: 10,
  },
  lessonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: '#283038',
    marginBottom: 10,
    backgroundColor: '#14191E',
    borderWidth: 0,
    borderRadius: 14,
    shadowOpacity: 0,
    elevation: 0,
    padding: 15,
  },
  lessonIndexBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: '#252820',
    width: 28,
    height: 28,
    borderRadius: 8,
  },
  lessonIndexText: {
    color: THEME.gold,
    fontWeight: '500',
    fontSize: 11,
  },
  lessonInfo: {
    flex: 1,
    marginRight: 10,
  },
  lessonTitle: {
    color: THEME.white,
    marginBottom: 4,
    lineHeight: 19,
    fontSize: 13,
    fontWeight: '500',
  },
  lessonMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lessonDuration: {
    color: THEME.grey,
    fontSize: 11,
  },
  playIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(216,180,89,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  noLessonsCard: {
    justifyContent: 'center',
    borderColor: THEME.border,
    alignItems: 'flex-start',
    padding: 22,
    borderWidth: 0,
    borderRadius: 14,
    backgroundColor: '#14191E',
  },
  noLessonsTitle: {
    color: THEME.white,
    marginBottom: 4,
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
  },
  noLessonsSubtitle: {
    color: THEME.grey,
    fontSize: 12,
    lineHeight: 20,
    textAlign: 'left',
    marginTop: 4,
  },
  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomColor: THEME.border,
    backgroundColor: '#101418',
    borderBottomWidth: 0,
    paddingVertical: 12,
  },
  modalCloseBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#1E252C',
  },
  modalCourseName: {
    fontWeight: '500',
    fontSize: 10,
    color: '#7F8E9A',
  },
  modalLessonName: {
    color: THEME.white,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    marginTop: 3,
  },
  videoPlayerBox: {
    width: '100%',
    height: width * (9 / 16),
    backgroundColor: '#000000',
    position: 'relative',
  },
  webView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  videoLoaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoLoaderText: {
    color: THEME.silver,
    fontSize: 12,
    marginTop: 10,
  },
  noVideoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  noVideoText: {
    fontSize: 12,
    lineHeight: 20,
    color: '#7D8D9B',
    textAlign: 'center',
  },
  modalScroll: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 18,
  },
  navButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 0.5,
    borderBottomColor: '#252E36',
    paddingBottom: 18,
    marginBottom: 22,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#161C22',
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    color: THEME.gold,
    fontSize: 11,
    fontWeight: '500',
  },
  navBtnTextDisabled: {
    color: THEME.grey,
  },
  durationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'transparent',
    paddingHorizontal: 4,
  },
  durationPillText: {
    fontSize: 10,
    fontWeight: '400',
    color: '#8C9AA6',
  },
  modalDetailTitle: {
    color: THEME.white,
    marginBottom: 8,
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '500',
  },
  modalDetailDesc: {
    marginBottom: 16,
    fontSize: 12,
    lineHeight: 21,
    color: '#8D9AA5',
  },
  notesCard: {
    borderColor: '#283038',
    shadowOpacity: 0,
    elevation: 0,
    padding: 18,
    borderRadius: 14,
    backgroundColor: '#14191E',
    borderWidth: 0,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  notesHeading: {
    fontSize: 13,
    fontWeight: '500',
    color: '#CDB16C',
  },
  notesContent: {
    fontSize: 12,
    lineHeight: 22,
    color: '#A7B3BD',
  },
  noVideoTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: '#DDE4EB',
    marginTop: 12,
    marginBottom: 7,
  },
  unavailableDescription: {
    color: '#83939F',
    fontSize: 12,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 24,
  },
});
