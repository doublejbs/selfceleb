// 홈 화면 스텁(SPEC §4.2). "오늘의 게시물" 초안 상태를 보여줄 자리.
import { StyleSheet, Text, View } from 'react-native';
import { JobState } from '@selfceleb/shared/enums/JobState';

export const HomeScreen = () => {
  // TODO(M3+): Supabase Realtime으로 daily_jobs.state 구독 → 초안 상태 실시간 반영(Scaffolding §3).
  // const channel = supabase.channel('daily_jobs').on('postgres_changes', { ... }, handler).subscribe();
  const placeholderState = JobState.COLLECTING;

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>오늘의 게시물</Text>
      <Text style={styles.body}>아직 준비된 초안이 없습니다.</Text>
      <Text style={styles.state}>상태: {placeholderState}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 8,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
  },
  body: {
    fontSize: 16,
    color: '#666',
  },
  state: {
    fontSize: 14,
    color: '#999',
  },
});
