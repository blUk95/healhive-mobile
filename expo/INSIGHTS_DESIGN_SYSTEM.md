# Insights Screen Design System

## Overview
The Insights screen (Articles tab) has been redesigned with a clean, modern, and warm visual style inspired by Flow's design language. The design emphasizes calmness, trustworthiness, and health-focused aesthetics.

## Color Palette

### Primary Colors
- **Page Background**: `#FAF6F2` - Light beige/cream tone
- **Primary Text**: `#3B2F2F` - Dark brown
- **Secondary Text**: `#8C8C8C` - Soft grey
- **Accent Color**: `#D9C6A5` - Warm neutral tone

### Component-Specific Colors
- **Card Background**: `#FFFFFF` - Pure white
- **Search Bar**: `#FFFFFF` - Off-white with subtle shadow
- **Tag Border**: `#E0D4C3` - Light neutral border
- **Error Banner**: `#FFE8CC` - Warm warning background

## Typography

### Font Family
- System default (SF Pro on iOS, Inter fallback)
- Clean, modern, and highly readable

### Font Sizes & Weights
- **Section Headers** (e.g., "Trending Now"): 20px, semibold (600)
- **Article Titles**: 16px, bold (700), limited to 2 lines
- **Category Labels**: 13px, regular (400), semibold (600) when active
- **Tag Text**: 13px, regular (400)
- **Secondary Info**: 14px, regular (400)
- **Body Text**: 16px, regular (400)

## Component Styles

### Search Bar
- **Shape**: Pill-shaped (borderRadius: 50)
- **Background**: White with subtle shadow
- **Shadow**: rgba(0, 0, 0, 0.08) with 3px radius
- **Padding**: 20px horizontal, 14px vertical
- **Icon**: Magnifying glass in soft grey (#8C8C8C)
- **Placeholder**: Soft grey text

### Category Icons
- **Size**: 64x64px container
- **Padding**: 12px inside container
- **Icon Size**: 28px
- **Default Color**: Dark brown (#3B2F2F)
- **Active Color**: Warm accent (#D9C6A5)
- **Label Font**: 13px, regular weight
- **Spacing**: 32px gap between categories

### Article Cards
- **Border Radius**: 18px
- **Shadow**: rgba(0, 0, 0, 0.1) with 6px blur
- **Height**: 240px
- **Margin Bottom**: 16px
- **Title Overlay**: 
  - Background: rgba(59, 47, 47, 0.75)
  - Padding: 16px
  - Position: Bottom of card
- **Image Ratio**: 16:9 (full card coverage)

### Tag Filters
- **Border Radius**: 20px
- **Border**: 1px solid #E0D4C3
- **Background**: White (default), #D9C6A5 (active)
- **Padding**: 14px horizontal, 8px vertical
- **Text Color**: #8C8C8C (default), #3B2F2F (active)

### Section Header
- **Container**: Flexbox with space-between
- **Title**: 20px, semibold, dark brown
- **Count**: 14px, regular, soft grey
- **Padding**: 16px horizontal, 20px top, 12px bottom

## Spacing System

### Margins & Padding
- **Horizontal Padding (Global)**: 16px
- **Vertical Gaps**: 12-16px between elements
- **Section Header Top Padding**: 20px (extra space above sections)
- **Card Spacing**: 16px between cards
- **Category Gap**: 32px between category items

### Layout Spacing
```
[16px padding]
  Search Bar (margin: 16px)
[12px gap]
  Category Icons
[16px gap]
  Error Banner (if visible)
[12px gap]
  Tag Filters
[20px top padding]
  Section Header
[12px bottom padding]
  Articles List (16px padding)
```

## Interactive States

### Touch Feedback
- **Active Opacity**: 0.7-0.8 for touchable elements
- **Category Active**: Icon changes to accent color (#D9C6A5)
- **Tag Active**: Background fills with accent color
- **Hover/Press**: Soft animation (scale or opacity)

### Loading States
- **Spinner Color**: #D9C6A5 (accent)
- **Loading Text**: Soft grey (#8C8C8C)

### Error States
- **Banner Background**: Warm yellow (#FFE8CC)
- **Text Color**: Warm brown (#8B5A00)
- **Retry Button**: Accent background with dark brown text

## Design Principles

### 1. Warmth & Calm
- Beige/cream backgrounds create a soothing environment
- Warm neutral accent color provides subtle emphasis
- Soft shadows avoid harsh contrasts

### 2. Clarity & Hierarchy
- Clear typography hierarchy guides the eye
- Consistent spacing creates visual rhythm
- Section headers clearly separate content areas

### 3. Health-Focused
- Natural, earthy color palette
- Clean, uncluttered layouts
- Spacious design reduces cognitive load

### 4. Modern & Trustworthy
- Rounded corners (16-20px) feel friendly
- System fonts ensure readability
- Subtle shadows add depth without distraction

## Implementation Notes

### Files Modified
1. **`components/ArticlesListV2.tsx`** - Main insights list component
2. **`app/(tabs)/articles.tsx`** - Articles screen wrapper

### Key Changes
- All colors hardcoded to new design system values
- Typography updated to match specifications
- Search bar redesigned with pill shape and better shadows
- Category icons updated with proper colors and spacing
- Section header added with "Trending Now" or "Results"
- Article cards refreshed with updated border radius and shadows
- Tag filters redesigned with cleaner styling
- Consistent 16px horizontal padding throughout

### Testing Recommendations
- Verify colors on both light and dark displays
- Test touch targets for accessibility (minimum 44x44pt)
- Check readability of overlay text on various images
- Validate spacing consistency across different screen sizes
- Test loading and error states

## Future Enhancements

### Potential Additions
- Smooth transitions between filter states
- Subtle animations for category selection
- Progressive image loading placeholders
- Skeleton screens for initial load
- Haptic feedback on iOS for selections
- Dark mode variant (if needed)

## Design System Consistency

This design system aligns with Flow's approach of:
- Clean, minimalist interfaces
- Warm, inviting color palettes
- Health and wellness focus
- Modern, trustworthy aesthetics
- Excellent spacing and typography

All colors, spacing, and typography values are consistent and can be extracted into a shared design tokens file for broader application use.

