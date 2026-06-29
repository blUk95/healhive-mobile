import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  TouchableOpacity,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, getThemedColors } from '@/constants/colors';
import { getHitSlop, MIN_TAP_TARGET } from '@/src/ui/layout';
import { ArticleImage } from '@/components/shared/ArticleImage';
import { router } from 'expo-router';
import { getPublishedArticles } from '@/utils/articlesDataLoader';

// Muted article typography uses literal #8B7355 where noted — preserved for Insights/Articles aesthetic

// Types for content blocks
type TContentBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "rich-text";
      text: string; // HTML formatted text from Quill editor
    }
  | {
      type: "list";
      items: { text: string }[];
      style: "ordered" | "unordered";
    }
  | {
      type: "image";
      url: string;
      altText?: string;
    }
  | {
      type: "code";
      language: string;
      code: string;
    }
  | {
      type: "quote";
      text: string;
      author?: string;
    }
  | {
      type: "heading";
      text: string;
      level: "h1" | "h2" | "h3";
    };

interface Article {
  id: string;
  numericId?: string; // Unique numeric ID for published articles (for targeting)
  title: string;
  authorName: string;
  authorBio?: string;
  authorImageUrl?: string;
  authorLink?: string;
  heroImageUrl?: string;
  imageUrl?: string; // Legacy field name for backward compatibility
  heroImagePosition?: {
    x: number; // Horizontal offset percentage (-100 to 100)
    y: number; // Vertical offset percentage (-100 to 100)
    scale: number; // Scale factor (0.5x to 3x)
  };
  blurb?: string;
  tags?: string[];
  published: boolean;
  createdAt?: string;
  updatedAt: string;
  content: TContentBlock[];
}

interface ArticleViewerProps {
  article: Article;
  onBack?: () => void;
}

import { useResponsive } from '@/utils/responsive';
import { useStore } from '@/store';
import { useAnalytics } from '@/utils/analytics';

// Helper function to get hero image positioning styles
const getHeroImagePositioning = (article: Article, screenWidth: number) => {
  if (!article.heroImagePosition) {
    console.log('[ArticleViewer] No hero image positioning data for article:', article.id);
    return null;
  }
  
  const { x, y, scale } = article.heroImagePosition;
  console.log('[ArticleViewer] Hero image positioning data:', { x, y, scale, articleId: article.id });
  
  // Calculate hero image container dimensions
  // Hero image container has 20px margin on each side, so width = screenWidth - 40
  const containerWidth = screenWidth - 40;
  const containerHeight = 180; // Fixed height from styles
  
  // Convert percentage offsets to pixel values
  // Use half the container size as the base for positioning
  const translateX = (x / 100) * (containerWidth / 2);
  const translateY = (y / 100) * (containerHeight / 2);
  
  const positioning = {
    transform: [
      { translateX: translateX },
      { translateY: translateY },
      { scale: scale },
    ],
  };
  
  console.log('[ArticleViewer] Calculated positioning:', positioning);
  return positioning;
};

// Function to decode HTML entities
const decodeHtmlEntities = (text: string): string => {
  const htmlEntities: { [key: string]: string } = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&apos;': "'",
    '&nbsp;': ' ',
    '&copy;': '©',
    '&reg;': '®',
    '&trade;': '™',
    '&hellip;': '…',
    '&mdash;': '—',
    '&ndash;': '–',
    '&lsquo;': '\u2018',
    '&rsquo;': '\u2019',
    '&ldquo;': '\u201C',
    '&rdquo;': '\u201D',
  };

  return text.replace(/&[a-zA-Z0-9#]+;/g, (entity) => {
    return htmlEntities[entity] || entity;
  });
};

// Function to handle app internal links
const handleAppLink = (href: string) => {
  try {
    console.log('🔗 [ArticleViewer] Handling app link:', href);
    
    if (href.startsWith('app://article/')) {
      // Extract article ID from href
      const articleId = href.replace('app://article/', '');
      console.log('🔗 [ArticleViewer] Article link clicked, ID:', articleId);
      
      // Load articles and find the specific one
      getPublishedArticles().then(articles => {
        console.log('🔗 [ArticleViewer] Loaded articles:', articles.map(a => ({ id: a.id, title: a.title })));
        
        // Try multiple matching strategies
        let targetArticle = articles.find(article => article.id === articleId);
        
        // If not found by exact ID, try by numericId
        if (!targetArticle) {
          targetArticle = articles.find(article => article.numericId === articleId);
          console.log('🔍 [ArticleViewer] Trying numericId match:', articleId);
        }
        
        // If still not found, try string comparison (in case of type mismatch)
        if (!targetArticle) {
          targetArticle = articles.find(article => String(article.id) === String(articleId));
          console.log('🔍 [ArticleViewer] Trying string comparison match');
        }
        
        if (targetArticle) {
          console.log('✅ [ArticleViewer] Found target article:', targetArticle.title);
          router.replace(`/article/${targetArticle.id}`);
        } else {
          console.warn('❌ [ArticleViewer] Article not found:', articleId);
          console.log('🔍 [ArticleViewer] Available article IDs:', articles.map(a => ({ id: a.id, numericId: a.numericId })));
          // Fallback to articles list
          router.push('/(tabs)/articles');
        }
      }).catch(error => {
        console.error('❌ [ArticleViewer] Error loading articles:', error);
        // Fallback to articles list
        router.push('/(tabs)/articles');
      });
      
    } else if (href.startsWith('app://feature/')) {
      // Extract feature name from href
      const featureName = href.replace('app://feature/', '');
      console.log('Feature link clicked:', featureName);
      
      // Map feature names to routes
      const featureRoutes: { [key: string]: string } = {
        'breathing': '/breathing',
        'meditation': '/meditation',
        'mood': '/(tabs)/mood',
        'calm-kit': '/(tabs)/calm-kit',
        'articles': '/(tabs)/articles',
        'milestones': '/milestones',
        'settings': '/(tabs)/settings',
      };
      
      const route = featureRoutes[featureName];
      if (route) {
        console.log('Navigating to:', route);
        router.push(route as any);
      } else {
        console.warn('Unknown feature link:', featureName);
        // Fallback to articles
        router.push('/(tabs)/articles');
      }
    } else {
      // Handle external links
      console.log('External link:', href);
      Linking.openURL(href);
    }
  } catch (error) {
    console.error('Error handling link:', error);
    // Fallback navigation
    router.push('/(tabs)/articles');
  }
};

// Rich text renderer component
const RichTextView: React.FC<{ text: string }> = ({ text }) => {
  const themedColors = getThemedColors();
  
  if (!text) return null;

  // Parse HTML and convert to React Native components
  const parseHtmlToComponents = (html: string) => {
    const components: React.ReactNode[] = [];
    let currentIndex = 0;
    
    // Split by block-level elements
    const blockElements = html.split(/(<h[1-6][^>]*>.*?<\/h[1-6]>|<p[^>]*>.*?<\/p>|<ul[^>]*>.*?<\/ul>|<ol[^>]*>.*?<\/ol>|<br\s*\/?>)/gi);
    
    blockElements.forEach((element, index) => {
      if (!element.trim()) return;
      
      // Handle headings
      const headingMatch = element.match(/<h([1-6])[^>]*>(.*?)<\/h[1-6]>/i);
      if (headingMatch) {
        const level = parseInt(headingMatch[1]);
        const headingText = decodeHtmlEntities(headingMatch[2].replace(/<[^>]*>/g, '').trim());
        const headingStyle = level === 1 
          ? styles.heading1 
          : level === 2 
          ? styles.heading2 
          : styles.heading3;
        
        components.push(
          <Text key={`heading-${index}`} style={[headingStyle, { color: COLORS.text, fontFamily: 'Inter' }]}>
            {headingText}
          </Text>
        );
        return;
      }
      
      // Handle paragraphs
      const paragraphMatch = element.match(/<p[^>]*>(.*?)<\/p>/i);
      if (paragraphMatch) {
        const paragraphContent = decodeHtmlEntities(paragraphMatch[1]).trim();
        // Check if paragraph is empty or contains only whitespace/br tags
        const isEmptyParagraph = !paragraphContent || paragraphContent.match(/^(\s*<br\s*\/?>\s*)*$/i);
        
        if (!isEmptyParagraph) {
          // Only try to parse formatting if we detect formatting tags
          const hasFormatting = /<(strong|b|em|i|a[^>]*?)>/i.test(paragraphContent);
          
          if (hasFormatting) {
            // Debug: Log the raw HTML to see what we're working with
            console.log('Raw paragraph HTML:', paragraphContent);
            
            // Parse bold, italic, and link formatting
            const parseInlineFormatting = (text: string) => {
              const parts: React.ReactNode[] = [];
              let currentIndex = 0;
              
              // First, handle links separately with a more specific regex
              // This regex handles various quote styles and attribute orders
              const linkRegex = /<a[^>]*href\s*=\s*["']([^"']+)["'][^>]*>(.*?)<\/a>/gi;
              let linkMatch;
              const linkMatches: Array<{index: number, length: number, href: string, content: string}> = [];
              
              // Find all link matches
              while ((linkMatch = linkRegex.exec(text)) !== null) {
                console.log('🔗 [ArticleViewer] Link regex match:', {
                  fullMatch: linkMatch[0],
                  href: linkMatch[1],
                  content: linkMatch[2]
                });
                linkMatches.push({
                  index: linkMatch.index,
                  length: linkMatch[0].length,
                  href: linkMatch[1],
                  content: linkMatch[2]
                });
              }
              
              // Process text with links
              let lastIndex = 0;
              linkMatches.forEach((linkMatch, linkIndex) => {
                // Add text before the link
                if (linkMatch.index > lastIndex) {
                  const beforeText = text.slice(lastIndex, linkMatch.index);
                  if (beforeText) {
                    // Parse any formatting in the before text
                    const beforeParts = parseTextWithFormatting(beforeText);
                    parts.push(...beforeParts);
                  }
                }
                
                // Add the link
                const cleanContent = decodeHtmlEntities(linkMatch.content.replace(/<[^>]*>/g, ''));
                console.log('🔗 [ArticleViewer] Parsing link:', { href: linkMatch.href, content: cleanContent });
                
                parts.push(
                  <Text
                    key={`link-${linkIndex}`}
                    style={styles.linkText}
                    onPress={() => handleAppLink(linkMatch.href)}
                  >
                    {cleanContent}
                  </Text>
                );
                
                lastIndex = linkMatch.index + linkMatch.length;
              });
              
              // Add remaining text after the last link
              if (lastIndex < text.length) {
                const remainingText = text.slice(lastIndex);
                if (remainingText) {
                  const remainingParts = parseTextWithFormatting(remainingText);
                  parts.push(...remainingParts);
                }
              }
              
              // If no links found, parse normally
              if (linkMatches.length === 0) {
                return parseTextWithFormatting(text);
              }
              
              return parts;
            };
            
            // Helper function to parse text with bold/italic formatting
            const parseTextWithFormatting = (text: string) => {
              const parts: React.ReactNode[] = [];
              let currentIndex = 0;
              
              // Match bold and italic tags (but not links)
              const regex = /<(strong|b|em|i)>(.*?)<\/\1>/gi;
              let match;
              
              while ((match = regex.exec(text)) !== null) {
                // Add text before the match
                if (match.index > currentIndex) {
                  const beforeText = text.slice(currentIndex, match.index);
                  if (beforeText) {
                    parts.push(beforeText);
                  }
                }
                
                // Add the formatted text
                const tag = match[1].toLowerCase();
                const content = match[2];
                
                let style = {};
                if (tag === 'strong' || tag === 'b') {
                  style = { fontWeight: 'bold' };
                } else if (tag === 'em' || tag === 'i') {
                  style = { fontStyle: 'italic' };
                }
                
                parts.push(
                  <Text key={`${tag}-${match.index}`} style={style}>
                    {content}
                  </Text>
                );
                
                currentIndex = match.index + match[0].length;
              }
              
              // Add remaining text
              if (currentIndex < text.length) {
                const remainingText = text.slice(currentIndex);
                if (remainingText) {
                  parts.push(remainingText);
                }
              }
              
              return parts;
            };
            
            const formattedContent = parseInlineFormatting(paragraphContent);
            
            components.push(
              <Text key={`paragraph-${index}`} style={[styles.paragraph, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
                {formattedContent}
              </Text>
            );
          } else {
            // No formatting detected, just clean the text
            const cleanText = paragraphContent.replace(/<[^>]*>/g, '');
            components.push(
              <Text key={`paragraph-${index}`} style={[styles.paragraph, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
                {cleanText}
              </Text>
            );
          }
        } else {
          // Add spacing for empty paragraphs to maintain visual spacing
          components.push(<View key={`empty-paragraph-${index}`} style={styles.emptyLine} />);
        }
        return;
      }
      
      // Handle unordered lists (ul)
      const ulMatch = element.match(/<ul[^>]*>(.*?)<\/ul>/i);
      if (ulMatch) {
        const listItems = ulMatch[1].match(/<li[^>]*>(.*?)<\/li>/gi);
        if (listItems) {
          const listComponents = listItems.map((item, itemIndex) => {
            const itemText = decodeHtmlEntities(item.replace(/<[^>]*>/g, '').trim());
            return (
              <View key={`ul-item-${index}-${itemIndex}`} style={styles.listItem}>
                <Text style={[styles.listBullet, { color: COLORS.primary, fontFamily: 'DM Sans' }]}>
                  •
                </Text>
                <Text style={[styles.listText, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
                  {itemText}
                </Text>
              </View>
            );
          });
          components.push(
            <View key={`ul-${index}`} style={styles.listContainer}>
              {listComponents}
            </View>
          );
        }
        return;
      }
      
      // Handle ordered lists (ol)
      const olMatch = element.match(/<ol[^>]*>(.*?)<\/ol>/i);
      if (olMatch) {
        const listItems = olMatch[1].match(/<li[^>]*>(.*?)<\/li>/gi);
        if (listItems) {
          const listComponents = listItems.map((item, itemIndex) => {
            const itemText = decodeHtmlEntities(item.replace(/<[^>]*>/g, '').trim());
            return (
              <View key={`ol-item-${index}-${itemIndex}`} style={styles.listItem}>
                <Text style={[styles.listBullet, { color: COLORS.primary, fontFamily: 'DM Sans' }]}>
                  {itemIndex + 1}.
                </Text>
                <Text style={[styles.listText, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
                  {itemText}
                </Text>
              </View>
            );
          });
          components.push(
            <View key={`ol-${index}`} style={styles.listContainer}>
              {listComponents}
            </View>
          );
        }
        return;
      }
      
      // Handle line breaks
      if (element.match(/<br\s*\/?>/i)) {
        components.push(<View key={`break-${index}`} style={styles.emptyLine} />);
        return;
      }
      
      // Handle any remaining text
      const cleanText = decodeHtmlEntities(element.replace(/<[^>]*>/g, '').trim());
      if (cleanText) {
        components.push(
          <Text key={`text-${index}`} style={[styles.paragraph, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
            {cleanText}
          </Text>
        );
      }
    });
    
    return components;
  };
  
  const parsedComponents = parseHtmlToComponents(text);
  
  return (
    <View style={styles.richTextContainer}>
      {parsedComponents}
    </View>
  );
};

export const ArticleViewer: React.FC<ArticleViewerProps> = ({ article, onBack }) => {
  const themedColors = getThemedColors();
  const { width: screenWidth } = useResponsive();
  const toggleBookmark = useStore((state) => state.toggleBookmark);
  const bookmarkedArticles = useStore((state) => state.bookmarkedArticles);
  const isBookmarked = bookmarkedArticles.includes(article.id);
  const { capture, EVENTS } = useAnalytics();
  
  // Support both heroImageUrl (new) and imageUrl (legacy) for backward compatibility
  // Filter out empty strings as well as undefined/null
  const heroImage = (article.heroImageUrl && article.heroImageUrl.trim()) || 
                    (article.imageUrl && article.imageUrl.trim()) || 
                    null;
  
  // Debug: Log article data to see what fields are present
  console.log('[ArticleViewer] Article data:', {
    id: article.id,
    title: article.title,
    heroImageUrl: article.heroImageUrl,
    imageUrl: article.imageUrl,
    heroImage: heroImage,
    heroImagePosition: article.heroImagePosition,
    allKeys: Object.keys(article)
  });

  const renderContentBlock = (block: TContentBlock, index: number) => {
    switch (block.type) {
      case 'heading':
        const headingStyle = block.level === 'h1'
          ? styles.heading1 
          : block.level === 'h2'
          ? styles.heading2 
          : styles.heading3;
        return (
          <Text key={index} style={[headingStyle, { color: COLORS.text, fontFamily: 'Inter' }]}>
            {decodeHtmlEntities(block.text)}
          </Text>
        );
      
      case 'paragraph':
        return (
          <Text key={index} style={[styles.paragraph, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
            {decodeHtmlEntities(block.text)}
          </Text>
        );
      
      case 'rich-text':
        return (
          <RichTextView key={index} text={block.text} />
        );
      
      case 'list':
        return (
          <View key={index} style={styles.listContainer}>
            {block.items.map((item, itemIndex) => (
              <View key={itemIndex} style={styles.listItem}>
                <Text style={[styles.listBullet, { color: COLORS.primary, fontFamily: 'DM Sans' }]}>
                  {block.style === 'ordered' ? `${itemIndex + 1}.` : '•'}
                </Text>
                <Text style={[styles.listText, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
                  {decodeHtmlEntities(item.text)}
                </Text>
              </View>
            ))}
          </View>
        );
      
      case 'quote':
        return (
          <View key={index} style={[styles.quoteContainer, { backgroundColor: themedColors.themeLight }]}>
            <Text style={[styles.quoteText, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
              "{block.text}"
            </Text>
            <Text style={[styles.quoteAuthor, { color: '#8B7355', fontFamily: 'Inter' }]}>
              , {block.author}
            </Text>
          </View>
        );
      
      case 'image':
        return (
          <View key={index} style={styles.imageContainer}>
            <Image
              source={{ uri: block.url }}
              style={styles.contentImage}
              resizeMode="cover"
            />
            {block.altText && (
              <Text style={[styles.imageCaption, { color: '#8B7355' }]}>
                {block.altText}
              </Text>
            )}
          </View>
        );
      
      case 'code':
        return (
          <View key={index} style={[styles.codeContainer, { backgroundColor: themedColors.themeLight }]}>
            <Text style={[styles.codeLanguage, { color: COLORS.primary, fontFamily: 'Inter' }]}>
              {block.language}
            </Text>
            <Text style={[styles.codeText, { color: COLORS.text, fontFamily: 'DM Sans' }]}>
              {block.code}
            </Text>
          </View>
        );
      
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Static Header Bar with Safe Area */}
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.closeButtonContainer}>
          <TouchableOpacity 
            onPress={onBack} 
            style={styles.closeButton}
            hitSlop={getHitSlop()}
            accessibilityRole="button"
            accessibilityLabel="Close article"
          >
            <Ionicons name="close" size={28} color="#3B2F2F" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
      
      <ScrollView 
        style={styles.scrollContainer} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Header */}
        <View style={styles.header}>
        
        {/* Article Info */}
        <View style={styles.articleInfo}>
          <Text style={[styles.title, { color: '#000000', fontFamily: 'Inter' }]}>
            {article.title}
          </Text>
          
          {article.blurb && (
            <Text style={[styles.blurb, { color: '#8B7355', fontFamily: 'DM Sans' }]}>
              {article.blurb}
            </Text>
          )}
          
          <View style={styles.metaInfo}>
            {article.authorName && (
              <TouchableOpacity 
                style={styles.authorContainer}
                onPress={article.authorLink ? () => Linking.openURL(article.authorLink!) : undefined}
                disabled={!article.authorLink}
                activeOpacity={article.authorLink ? 0.7 : 1}
              >
                {article.authorImageUrl && (
                  <View style={styles.authorImageContainer}>
                    <Image
                      source={{ uri: article.authorImageUrl }}
                      style={styles.authorImage}
                      resizeMode="cover"
                    />
                    <View style={styles.verificationBadge}>
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    </View>
                  </View>
                )}
                <View style={styles.authorTextContainer}>
                  <Text style={[styles.reviewedBy, { color: COLORS.text, fontFamily: 'Inter' }]}>
                    Reviewed by
                  </Text>
                  <Text style={[styles.author, { color: '#000000', fontFamily: 'Inter' }]}>
                    <Text style={{ fontWeight: 'bold' }}>{article.authorName}</Text>
                  </Text>
                  {article.authorBio && (
                    <Text style={[styles.authorCredentials, { color: '#666666', fontFamily: 'Inter' }]}>
                      {article.authorBio}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            )}
          </View>
          
        </View>
        
        {/* Hero Image - positioned below author details */}
        {heroImage && (
          <View style={styles.heroImageContainer}>
            <ArticleImage
              url={heroImage}
              variant="hero"
              alt={article.title}
              contentFit="contain"
              style={[
                styles.heroImageFull,
                // Apply hero image positioning if configured
                getHeroImagePositioning(article, screenWidth)
              ]}
            />
          </View>
        )}
      </View>
      
        {/* Content */}
        <View style={styles.content}>
          {article.content.map((block, index) => renderContentBlock(block, index))}
          
          {/* Bookmark Button */}
          <View style={styles.bookmarkContainer}>
            <TouchableOpacity
              style={styles.bookmarkButton}
              onPress={() => {
                toggleBookmark(article.id)
                if (!isBookmarked) {
                  capture(EVENTS.ARTICLE_BOOKMARKED, {
                    article_id: article.id,
                  })
                }
              }}
              activeOpacity={0.7}
              hitSlop={getHitSlop()}
              accessibilityRole="button"
              accessibilityLabel={isBookmarked ? "Remove bookmark" : "Bookmark article"}
            >
              <Ionicons 
                name={isBookmarked ? "bookmark" : "bookmark-outline"} 
                size={28} 
                color={isBookmarked ? "#3B2F2F" : '#8B7355'}
              />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  safeArea: {
    backgroundColor: '#FFFFFF',
  },
  closeButtonContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
    alignItems: 'flex-start',
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    marginBottom: 20,
  },
  backButton: {
    padding: 16,
    paddingBottom: 8,
  },
  backButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  heroImageContainer: {
    marginHorizontal: 20,
    marginTop: -18,
    marginBottom: 8,
    height: 180,
    borderRadius: 12,
    overflow: 'hidden', // Clip image to container bounds
  },
  heroImageFull: {
    width: '200%', // Make image 2x larger so full content is available to reposition
    height: '200%', // Make image 2x larger so full content is available to reposition
    position: 'absolute',
    top: '-50%', // Center the oversized image vertically
    left: '-50%', // Center the oversized image horizontally
  },
  articleInfo: {
    padding: 20,
    paddingTop: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    lineHeight: 34,
    marginBottom: 12,
  },
  blurb: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  metaInfo: {
    marginBottom: 16,
  },
  authorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  authorImageContainer: {
    position: 'relative',
  },
  authorImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  verificationBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#20B2AA', // Turquoise color
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  authorTextContainer: {
    flex: 1,
  },
  reviewedBy: {
    fontSize: 12,
    fontWeight: '400',
    marginBottom: 4,
    opacity: 0.7,
  },
  author: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 3,
  },
  authorCredentials: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 4,
    opacity: 0.8,
    lineHeight: 18,
  },
  date: {
    fontSize: 14,
  },
  content: {
    padding: 20,
    paddingTop: 0,
  },
  heading1: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
    marginTop: 24,
  },
  heading2: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
    marginTop: 20,
  },
  heading3: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
    marginTop: 16,
  },
  paragraph: {
    fontSize: 18,
    lineHeight: 28,
    marginBottom: 12,
  },
  listContainer: {
    marginBottom: 16,
  },
  listItem: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 8,
  },
  listBullet: {
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 8,
    minWidth: 20,
  },
  listText: {
    fontSize: 18,
    lineHeight: 28,
    flex: 1,
  },
  quoteContainer: {
    padding: 20,
    borderRadius: 12,
    marginVertical: 16,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  quoteText: {
    fontSize: 18,
    fontStyle: 'italic',
    lineHeight: 26,
    marginBottom: 8,
  },
  quoteAuthor: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'right',
  },
  imageContainer: {
    marginVertical: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  contentImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
  },
  imageCaption: {
    fontSize: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
  codeContainer: {
    marginVertical: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  codeLanguage: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  codeText: {
    fontSize: 14,
    fontFamily: 'monospace', // Use a monospace font for code
    lineHeight: 20,
  },
  richTextContainer: {
    marginBottom: 16,
  },
  richTextBase: {
    fontSize: 18,
    lineHeight: 28,
    fontFamily: 'DM Sans',
  },
  bulletContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletPoint: {
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 8,
    minWidth: 20,
    fontFamily: 'DM Sans',
  },
  emptyLine: {
    height: 16, // Space between lines - increased to match paragraph spacing
  },
  bookmarkContainer: {
    marginTop: 32,
    marginBottom: 20,
    alignItems: 'center',
  },
  bookmarkButton: {
    padding: 12,
    borderRadius: 24,
    backgroundColor: 'transparent',
    minWidth: MIN_TAP_TARGET,
    minHeight: MIN_TAP_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkText: {
    color: '#007AFF',
    textDecorationLine: 'underline',
    fontSize: 18,
    lineHeight: 28,
  },
});
