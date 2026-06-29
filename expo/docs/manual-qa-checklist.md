# Manual QA Checklist for iOS UI Consistency

## Device Matrix

### Simulator Devices
- iPhone SE (2nd gen): 375x667, no notch
- iPhone 13 mini: 375x812, notch
- iPhone 15: 393x852, Dynamic Island
- iPhone 15 Pro Max: 430x932, Dynamic Island

### TestFlight Devices (Real Devices)
- At least one notch device (iPhone 13/14/15)
- At least one non-notch device (iPhone SE or older)

---

## Per-Screen Checklist

Test each screen on all 4 simulator devices and document results.

### Screen: _______________________
**Device:** _______________________
**Date:** _______________________

#### Safe Areas
- [ ] No content clipped by notch/Dynamic Island at top
- [ ] No content clipped by home indicator at bottom
- [ ] Safe area insets properly applied
- [ ] Content scrolls correctly with safe areas

#### Text & Content
- [ ] All text visible, no unintended truncation
- [ ] No ellipsis (...) unless intended for long content
- [ ] Text scales properly with Dynamic Type (test largest setting)
- [ ] Text remains readable at all sizes

#### Scrolling
- [ ] No horizontal scrolling on base screens
- [ ] Vertical scrolling works smoothly
- [ ] Content scrolls to reveal all elements
- [ ] Scroll indicators appear/disappear correctly

#### Keyboard
- [ ] Input fields not covered by keyboard
- [ ] Keyboard dismisses smoothly
- [ ] KeyboardAvoidingView works correctly
- [ ] Form can be submitted with keyboard open

#### Large Text (Accessibility)
- [ ] Enable: Settings → Accessibility → Display & Text Size → Larger Text → Maximum
- [ ] All text remains visible
- [ ] Layout doesn't break
- [ ] All interactive elements still accessible

#### Dark Mode
- [ ] Enable dark mode in Settings
- [ ] All colors visible and readable
- [ ] Proper contrast ratios (WCAG AA)
- [ ] No pure black/white clashes
- [ ] Images/media display correctly

#### Touch Targets
- [ ] All buttons ≥44pt height
- [ ] All buttons ≥44pt width
- [ ] Icon buttons have adequate hitSlop
- [ ] All interactive elements easily tappable
- [ ] No overlapping touch targets

#### Media
- [ ] Images use aspectRatio, no fixed heights
- [ ] Images scale correctly on different screen sizes
- [ ] Videos display correctly
- [ ] No image distortion

#### Performance
- [ ] Scrolling maintains 60fps
- [ ] No lag when interacting
- [ ] Animations smooth
- [ ] No memory warnings

---

## TestFlight Checklist (Real Devices)

### Device: _______________________
**Model:** _______________________
**iOS Version:** _______________________
**Date:** _______________________

#### Font Rendering
- [ ] Fonts render identically to Simulator
- [ ] No blurriness or pixelation
- [ ] Text appears crisp

#### Keyboard Behavior
- [ ] Keyboard overlap matches Simulator
- [ ] Keyboard animation smooth
- [ ] No keyboard lag

#### Touch Interaction
- [ ] Touch hitboxes accurate
- [ ] No missed taps
- [ ] Haptics work (where applicable)
- [ ] Touch feedback immediate

#### Scroll Behavior
- [ ] Scroll momentum matches Simulator
- [ ] Inertia and deceleration feel natural
- [ ] No scroll jank

#### Notch/Home Indicator
- [ ] Notch cutouts respected
- [ ] Home indicator avoidance correct
- [ ] Safe area insets match Simulator

#### Visual Parity
- [ ] Screenshots match Simulator
- [ ] Colors accurate
- [ ] No visual glitches

---

## Issues Log

| Screen | Device | Issue | Severity | Status |
|--------|--------|-------|----------|--------|
|        |        |       |          |        |

---

## Notes

- Test each screen on all devices before marking complete
- Document any device-specific issues
- Take screenshots for comparison
- Log all issues in Issues Log table

