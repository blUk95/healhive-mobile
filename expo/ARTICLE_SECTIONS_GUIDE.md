# Article Sections & Carousels Feature Guide

## Overview
Articles can now be organized into custom sections (subheadings) that display as horizontal carousels on the Insights screen. This creates a browsable, organized content experience similar to streaming services.

---

## 📋 What's New

### Schema Changes
- **New Field**: `section` (optional string, 2-100 characters)
- Articles without a section are automatically grouped under "Trending Now"
- Sections appear in order: "Trending Now" first, then alphabetically

### Editor Changes
- New input field: **Section/Subheading** (optional)
- Located between Tags and Reading Time fields
- Placeholder examples: "Nutrition Tips", "Early Recovery", "Mindset"
- Helpful hint: "Articles with the same section will be grouped together"

### Display Changes
- Articles grouped by section on Insights screen
- Each section has:
  - Section name as header
  - Article count
  - Horizontal scrollable carousel
- Smooth snap scrolling (330px intervals)
- All animations and interactions preserved

---

## 🎨 How It Works

### 1. Creating Sections in the Editor

**Step 1: Open Articles Editor**
```
admin/articles-editor-v2.html
```

**Step 2: Create or Edit an Article**
- Fill in all required fields as usual
- Find the **Section/Subheading** field (after Tags)
- Enter your section name, e.g.:
  - "Nutrition Tips"
  - "Early Recovery Guide"
  - "Mindset & Motivation"
  - "Mobility Exercises"

**Step 3: Save & Publish**
- Click "Validate & Save"
- Publish the article
- Upload to cloud

### 2. Section Display Logic

**Default Behavior:**
- Articles WITHOUT a section → "Trending Now"
- Articles WITH a section → Custom section name

**Sorting:**
```
1. "Trending Now" (always first)
2. Other sections (alphabetically)
```

**Example Display:**
```
🔍 Search bar
🎯 Category filters

📚 Trending Now
[Article 1] [Article 2] [Article 3] →

🥗 Nutrition Tips  
[Article 4] [Article 5] →

🧘 Mindset & Motivation
[Article 6] [Article 7] [Article 8] →
```

### 3. User Experience

**Browsing:**
- Scroll vertically through sections
- Scroll horizontally within each section
- Tap any article to open detail view

**Filtering:**
- Search still works across all sections
- Category filter shows matching articles in their sections
- Tag filter shows matching articles in their sections
- Empty sections are hidden

**Animations:**
- Section carousels snap smoothly to articles
- Card press animations work in carousels
- Page transitions unchanged

---

## 💻 Technical Implementation

### Schema Definition
```typescript
// types/articles-schema.ts
export const ArticleSchema = z.object({
  // ... other fields ...
  tags: z.array(z.string()).default([]),
  section: z.string()
    .min(2, 'Section must be at least 2 characters')
    .max(100, 'Section too long')
    .optional(),
  // ... other fields ...
});
```

### Grouping Logic
```typescript
// components/ArticlesListV2.tsx
const groupedArticles = React.useMemo(() => {
  const groups: { [key: string]: Article[] } = {};
  
  filteredArticles.forEach(article => {
    const section = article.section || 'Trending Now';
    if (!groups[section]) {
      groups[section] = [];
    }
    groups[section].push(article);
  });
  
  // Sort sections
  const sortedSections = Object.keys(groups).sort((a, b) => {
    if (a === 'Trending Now') return -1;
    if (b === 'Trending Now') return 1;
    return a.localeCompare(b);
  });
  
  return sortedSections.map(section => ({
    section,
    articles: groups[section],
  }));
}, [filteredArticles]);
```

### Rendering
```tsx
<ScrollView>
  {groupedArticles.map((group) => (
    <View key={group.section}>
      {/* Section Header */}
      <View>
        <Text>{group.section}</Text>
        <Text>{group.articles.length} articles</Text>
      </View>
      
      {/* Horizontal Carousel */}
      <FlatList
        data={group.articles}
        horizontal
        snapToInterval={330}
        decelerationRate="fast"
        // ... article cards ...
      />
    </View>
  ))}
</ScrollView>
```

---

## 🎯 Use Cases & Examples

### Use Case 1: Content Organization
**Goal:** Organize recovery articles by phase

**Sections:**
- "Week 1-2: Immediate Recovery"
- "Week 3-4: Building Strength"
- "Month 2+: Advanced Recovery"

**Result:** Users can easily find content for their current phase

### Use Case 2: Topic-Based Organization
**Goal:** Group by health topic

**Sections:**
- "Nutrition & Diet"
- "Physical Exercises"
- "Mental Health"
- "Sleep & Rest"

**Result:** Users can explore specific interest areas

### Use Case 3: Expert Series
**Goal:** Feature content from specific experts

**Sections:**
- "Dr. Smith's Recovery Series"
- "Nutritionist Tips"
- "Physical Therapy Guides"

**Result:** Users can follow their favorite experts

### Use Case 4: Mixed Approach
**Combination of defaults and custom:**

```
Trending Now (no section assigned)
- Latest article
- Popular article
- Featured article

Nutrition Essentials (custom)
- Diet guide
- Supplement tips

Early Recovery (custom)
- Pain management
- First week guide
```

---

## 🎨 Styling & Design

### Card Dimensions
```typescript
articleCard: {
  width: 300,     // Fixed for horizontal layout
  height: 200,    // Consistent height
  borderRadius: 18,
  // ... shadows, etc
}
```

### Carousel Settings
```typescript
<FlatList
  horizontal
  snapToInterval={330}      // Card width + gap
  decelerationRate="fast"   // Snap feel
  snapToAlignment="start"   // Align to start
  showsHorizontalScrollIndicator={false}
/>
```

### Spacing
```typescript
horizontalArticlesList: {
  paddingHorizontal: 16,
  gap: 12,  // Between cards
}

sectionGroup: {
  marginBottom: 24,  // Between sections
}
```

---

## 🔍 Filtering & Search Behavior

### Search Query
- Searches across ALL sections
- Shows matching articles in their respective sections
- Empty sections are hidden

**Example:**
```
Search: "protein"

Results shown in sections:
- Nutrition Tips: 2 articles
- Early Recovery: 1 article
(Other sections hidden)
```

### Category Filter
- Filters articles across all sections
- Maintains section grouping
- Shows article count per section

**Example:**
```
Category: Nutrition

Results shown in sections:
- Trending Now: 1 nutrition article
- Nutrition Tips: 5 articles
- Mindset: 1 article (with nutrition tag)
```

### Tag Filter
- Same behavior as category filter
- Preserves section organization

---

## 📊 Data Migration

### Existing Articles
- Articles without `section` field → "Trending Now"
- No data loss
- Backward compatible

### Migration Function
```typescript
// types/articles-schema.ts
const migratedArticle = {
  // ... other fields ...
  section: legacyArticle.section,  // Preserves if exists
  // ... other fields ...
};
```

---

## ✅ Testing Checklist

### Editor Testing
- [ ] Section field appears in editor
- [ ] Can create article with section
- [ ] Can create article without section (optional)
- [ ] Can edit existing article's section
- [ ] Section saves correctly
- [ ] Section validates (2-100 chars)

### Display Testing
- [ ] Articles group by section correctly
- [ ] "Trending Now" appears first
- [ ] Other sections appear alphabetically
- [ ] Article count shows correctly
- [ ] Horizontal scroll works smoothly
- [ ] Snap scrolling feels natural
- [ ] Card animations work in carousel

### Filtering Testing
- [ ] Search shows results in sections
- [ ] Category filter maintains sections
- [ ] Tag filter maintains sections
- [ ] Empty sections are hidden
- [ ] All filters work together
- [ ] Clear search resets properly

### Edge Cases
- [ ] Single article in section
- [ ] Many articles in section (10+)
- [ ] All articles in one section
- [ ] Article with no section (defaults to "Trending Now")
- [ ] Section with special characters
- [ ] Very long section name (near 100 chars)

---

## 🚀 Best Practices

### Section Naming
**DO:**
- Use clear, descriptive names
- Keep it concise (2-4 words)
- Use title case: "Nutrition Tips"
- Be consistent across articles

**DON'T:**
- Use generic names: "Articles", "Content"
- Make it too long: "Everything You Need to Know About..."
- Use special characters excessively
- Create too many sections (5-8 is ideal)

### Content Organization
**Recommended:**
- 3-8 sections total
- 2-5 articles per section (ideal)
- Mix of default and custom sections

**Example Structure:**
```
Trending Now: 3-5 newest/featured
Nutrition: 4 articles
Recovery Tips: 5 articles  
Mindset: 3 articles
Mobility: 4 articles
```

### Updating Sections
**Process:**
1. Review existing articles
2. Identify natural groupings
3. Create 5-8 section names
4. Assign articles to sections
5. Leave some in "Trending Now"
6. Test the layout
7. Publish updates

---

## 🎯 Future Enhancements

### Potential Additions
1. **Section Icons**
   - Add emoji or icon per section
   - Visual differentiation

2. **Section Ordering**
   - Custom sort order
   - Priority field

3. **Featured Sections**
   - Pin important sections to top
   - Highlight specific content

4. **Section Descriptions**
   - Short description under header
   - "Explore nutrition tips for optimal recovery"

5. **Collapsible Sections**
   - Expand/collapse sections
   - Save screen space

6. **Section Analytics**
   - Track section views
   - Optimize content placement

---

## 📝 Summary

### What Changed
1. ✅ Added `section` field to article schema (optional)
2. ✅ Added section input to articles editor
3. ✅ Updated Insights screen to group by section
4. ✅ Implemented horizontal carousels per section
5. ✅ Maintained all animations and interactions
6. ✅ Preserved search and filter functionality

### Benefits
- **Better Organization**: Content grouped logically
- **Improved Discovery**: Users browse by topic
- **Visual Appeal**: Horizontal carousels feel modern
- **Flexible**: Mix of default and custom sections
- **Backward Compatible**: Existing articles work fine

### Migration Path
```
1. Deploy schema updates
2. Update editor
3. Update mobile app
4. Gradually assign sections to articles
5. Monitor user engagement
```

---

## 🔧 Troubleshooting

### Issue: Articles not grouping
**Solution:** Check that articles have `section` field saved

### Issue: Section order wrong
**Solution:** "Trending Now" is always first, others alphabetical

### Issue: Carousel not snapping
**Solution:** Check `snapToInterval` matches card width + gap (330)

### Issue: Empty sections showing
**Solution:** Sections with no articles after filtering are hidden automatically

### Issue: Section name not saving
**Solution:** Verify validation (2-100 chars), check browser console

---

## 📚 Related Documentation

- [Insights Design System](INSIGHTS_DESIGN_SYSTEM.md)
- [Insights Animations Guide](INSIGHTS_ANIMATIONS_GUIDE.md)
- [Article Schema](types/articles-schema.ts)
- [Articles Editor](admin/articles-editor-v2.html)

---

## 🎉 Quick Start

**For Content Creators:**
1. Open articles editor
2. Edit article
3. Fill "Section/Subheading" field
4. Save and publish

**For Developers:**
- Schema: `types/articles-schema.ts`
- Editor: `admin/articles-editor-v2.html`
- Display: `components/ArticlesListV2.tsx`

**For Users:**
- Browse sections vertically
- Swipe articles horizontally
- Tap to read

That's it! Your articles are now organized into beautiful, browsable sections! 🚀

