import { router } from 'expo-router';
import { BookmarkedArticles } from '@/components/BookmarkedArticles';

export default function BookmarksScreen() {
  return (
    <BookmarkedArticles
      onArticlePress={(article) => {
        router.push(`/article/${article.id}`);
      }}
      onBack={() => router.back()}
    />
  );
}
