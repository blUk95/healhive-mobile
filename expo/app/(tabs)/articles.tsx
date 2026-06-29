import React, { useRef, useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { COLORS } from '@/constants/colors';
import { ArticlesListV2 } from '@/components/ArticlesListV2';
import { Article } from '@/types/articles-schema';
import { useTourRefs } from '@/components/TourRefRegistry';

export default function ArticlesScreen() {
  const { setRefs } = useTourRefs();
  const insightsRef = useRef<React.ElementRef<typeof View>>(null);

  useEffect(() => {
    setRefs({ insightsRef });
  }, [setRefs]);

  const handleArticlePress = (article: Article) => {
    router.push(`/article/${article.id}`);
  };

  const handleBookmarkPress = () => {
    router.push('/bookmarks');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View ref={insightsRef} style={styles.content}>
        <ArticlesListV2
          onArticlePress={handleArticlePress}
          onBookmarkPress={handleBookmarkPress}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
  },
});
