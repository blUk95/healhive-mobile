# Comprehensive Code Review Checklist

Review the changes on this codebase. In doing so, please do not break any existing UI or features implemented.

## Core Architecture & Data Flow
- Think through how data flows in the app. Explain new patterns if they exist and why.
- Were there any changes that could affect infrastructure
- Consider empty, loading, error and offline states
- Review frontend changes for keyboard navigtion, focus management, colour contrast
- Did we add any unnecessary dependencies? If there's a heavy dependency, could we inline a more minimal version?
- Did we add quality tests? Prefer few, high quality tests. Prefer integration tests for user flows.
- Were there schema changes which could require a database migration?
- Change to auth flows or permissions?
- If feature flags are set up, does this change require adding a new one?
- Are there places we could use caching?
- Are we missing critical o11y or loggin on backend changes?

## Priority Levels

### High Priority (Performance/Security)
- [ ] **Data Growth Limits**: Cap unbounded arrays
- [ ] **Store Architecture**: Domain slicing for maintainability
- [ ] **Security & Privacy**: Data validation and storage security

### Medium Priority (Code Quality)
- [ ] **Testing Infrastructure**: Jest setup and smoke tests
- [ ] **Logging**: Centralized logging system
- [ ] **Accessibility**: Screen reader support

### Low Priority (Polish)
- [ ] **Documentation**: Code comments and README updates
- [ ] **Performance Optimization**: Bundle splitting and lazy loading
- [ ] **Monitoring**: Advanced analytics and crash reporting

## Additional Critical Review Areas

### State Management & Performance
- [x] **Store Architecture**: ✅ Refactored into domain slices (rating, notifications, milestones, moods, UI)
- [ ] **Store Slicing**: Break monolithic Zustand stores into domain-specific slices
  - [ ] Extract rating, notifications, milestones, moods, and UI into separate slices
  - [ ] Ensure no duplicate method implementations between main store and slices
  - [ ] Verify slice composition works correctly with `useStore`
- [ ] **Data Growth Limits**: Implement caps on unbounded data structures
  - [ ] Cap mood history to prevent AsyncStorage bloat (e.g., last 1000 entries)
  - [ ] Review other arrays that could grow indefinitely
  - [ ] Consider data archival strategies for long-term users
- **Memory Leaks**: Check for proper cleanup in useEffect hooks, especially in audio/music components and notification listeners
- **Re-render Optimization**: Verify useCallback/useMemo usage in components with complex calculations (mood charts, tour overlays)
- **AsyncStorage Performance**: Large state persistence could impact app startup. Consider lazy loading non-critical state

### Security & Privacy
- **Data Validation**: Ensure all user inputs are validated using the Zod schemas in `utils/validation.ts`
- **Local Storage Security**: Review what sensitive data is stored in AsyncStorage (surgery dates, personal info)
- **Mock Supabase**: The current mock implementation in `lib/supabase.ts` bypasses all security. Ensure real implementation has proper RLS policies
- **External Links**: Verify all external URLs (Discord, feedback forms) are legitimate and use HTTPS
- **Rating Prompt Data**: Review what analytics data is collected and ensure compliance with privacy requirements

### Accessibility & UX
- **Screen Reader Support**: Verify all interactive elements have proper accessibility labels and hints
- **Color Contrast**: Test mood tracking colors and UI elements for WCAG compliance
- **Keyboard Navigation**: Ensure all modals and forms are keyboard accessible
- **Focus Management**: Check focus handling in tour overlays and modal transitions
- **Error States**: Verify error boundaries provide meaningful recovery options

### Testing & Quality Assurance
- [x] **Test Infrastructure**: ✅ Jest setup with React Native mocking and smoke tests
- [ ] **Test Setup**: Establish testing foundation
  - [ ] Configure Jest with proper React Native mocking
  - [ ] Create smoke tests for critical store functionality
  - [ ] Add unit tests for utility functions
  - [ ] Verify test commands work (`npm run smoke`)
- **Test Coverage**: Critical areas needing additional tests:
  - State management actions (milestone completion, mood tracking)
  - Notification scheduling logic
  - Rating prompt triggers and cooldowns
  - Tour overlay navigation
- **Integration Tests**: Focus on user flows (onboarding → first mood entry → milestone completion)
- **Error Scenarios**: Test offline behavior, notification permission denial, storage failures

### Dependencies & Bundle Size
- **Heavy Dependencies**: 
  - `react-native-chart-kit` (6.12.0) - consider lighter alternatives for mood charts
  - `react-native-track-player` (4.1.2) - only used for audio, could be lazy loaded
  - `tinycolor2` - used for color manipulation, could be inlined
- **Unused Dependencies**: Audit for unused packages that could be removed
- **Version Conflicts**: Check for potential conflicts between React 19.0.0 and other packages

### Infrastructure & Deployment
- **Environment Configuration**: No environment-specific configs found. Need separate dev/staging/prod setups
- **Feature Flags**: Well-implemented in `utils/featureFlags.ts`. Ensure new features use this system
- **Database Schema**: Current mock setup needs real Supabase migration scripts
- **Build Configuration**: Review `app.json` for proper bundle identifiers and permissions

### Monitoring & Observability
- [x] **Logging & Monitoring**: ✅ Centralized logger implemented, ready for error reporting integration
- [ ] **Centralized Logging**: Replace console.* with structured logging
  - [ ] Implement logger utility with configurable levels
  - [ ] Replace all console.log/error/warn calls
  - [ ] Prepare for integration with error reporting services
- **Analytics**: Limited to rating prompts. Consider user journey tracking for product insights
- **Performance Monitoring**: No performance tracking for app startup, navigation, or heavy operations
- **Crash Reporting**: ErrorBoundary exists but no crash reporting integration

### Code Quality & Maintainability
- **TypeScript Strictness**: Good type coverage, but some `any` types in store and rating prompt code
- **Component Size**: Some components are large (GlobalTourOverlay: 772 lines). Consider splitting
- **Magic Numbers**: Hardcoded values in tour positioning, rating cooldowns, notification timing
- **Code Duplication**: Similar tour logic in OnboardingTourOverlay and GlobalTourOverlay
- [ ] **Array Slice Logic**: Verify correct array slicing for data caps
  - [ ] Use `array.slice(-N)` not `array.slice(array.length - N)` for "last N items"
  - [ ] Test edge cases with array capping logic

### Mobile-Specific Considerations
- **Platform Differences**: Ensure iOS/Android behavior consistency for notifications, haptics, and navigation
- **Memory Management**: Audio components and large state could impact low-memory devices
- **Background Behavior**: Notification scheduling and app state handling when backgrounded
- **Device Permissions**: Proper handling of notification, location, and other permission requests

### Data Consistency & Sync
- **Offline-First**: Current implementation is local-only. Plan for eventual cloud sync without data loss
- **Conflict Resolution**: No strategy for handling data conflicts when sync is implemented
- **Data Migration**: Plan for schema changes and user data migration between app versions
- **Backup Strategy**: No data export/import functionality for user data portability

### Performance Optimization
- **Image Loading**: No image optimization or lazy loading for article images
- **Bundle Splitting**: Consider code splitting for heavy features like articles and admin panels
- **Animation Performance**: Verify Reanimated usage follows best practices for 60fps animations
- **Memory Profiling**: No memory usage monitoring for long-running sessions

### Compliance & Legal
- **Privacy Policy**: Ensure data collection practices match privacy policy
- **Medical Disclaimer**: Verify appropriate disclaimers for health-related content
- **App Store Guidelines**: Review for compliance with iOS/Android store policies
- **GDPR/CCPA**: Consider data export/deletion capabilities for privacy regulations

## Post-Implementation Verification

### Critical Checks
- [ ] **Smoke Tests**: Run `npm run smoke` to verify core functionality
- [ ] **Store Slices**: Verify all slices work independently and together
- [ ] **Performance**: Check mood history cap prevents storage bloat
- [ ] **Logging**: Confirm no console.* calls remain in production code
- [ ] **Accessibility**: Test screen reader support on key screens
- [ ] **Error Handling**: Verify error boundaries catch and handle failures gracefully

### Key Insights from Previous Reviews
1. **Store slicing was more critical than expected** - the monolithic store was a significant maintainability risk
2. **Data growth caps are essential** - unbounded arrays can cause serious performance issues
3. **Testing setup complexity** - React Native testing requires careful mocking configuration
4. **Duplicate code elimination** - having both slice and main store implementations caused bugs
5. **Centralized logging** - replacing console.* calls improves debugging and prepares for production monitoring