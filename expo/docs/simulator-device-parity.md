# Simulator vs Device Parity Checklist

This document tracks validation that the app behaves identically between iOS Simulator and real devices.

## Test Protocol

1. Test feature on Simulator
2. Take screenshot
3. Test same feature on real device (TestFlight)
4. Take screenshot
5. Compare and document differences

---

## Checklist Items

### Font Rendering
- [ ] Font weights identical
- [ ] Font sizes match pixel-perfect
- [ ] No blurriness on device
- [ ] Custom fonts load correctly
- [ ] Dynamic Type scaling consistent

**Test Method:** Side-by-side screenshot comparison
**Acceptance Criteria:** Fonts appear identical in size and weight

---

### Keyboard Overlap
- [ ] Input-to-keyboard distance matches
- [ ] Keyboard animation timing identical
- [ ] KeyboardAvoidingView behavior consistent
- [ ] No unexpected keyboard dismissals

**Test Method:** Measure distance from input bottom to keyboard top
**Acceptance Criteria:** Within 5pt difference

---

### Touch Hitboxes
- [ ] All buttons tappable in same areas
- [ ] Icon hitSlop areas match
- [ ] No missed taps on device
- [ ] Touch feedback timing consistent

**Test Method:** Tap each interactive element, verify action
**Acceptance Criteria:** 100% tap success rate on both

---

### Haptics
- [ ] Haptic feedback triggers on device
- [ ] Haptic intensity matches expectations
- [ ] No haptic delays

**Test Method:** Trigger haptics, verify feel (Simulator shows in console)
**Acceptance Criteria:** Haptics work on device (Simulator only logs)

---

### Scroll Momentum
- [ ] Scroll inertia matches
- [ ] Deceleration curve identical
- [ ] Friction feels natural
- [ ] No scroll jank on device

**Test Method:** Swipe and observe scroll behavior
**Acceptance Criteria:** Visual similarity, no performance issues

---

### Notch Cutouts
- [ ] Safe area insets match exactly
- [ ] Content positioning identical
- [ ] No clipping differences

**Test Method:** Measure safe area insets, compare positioning
**Acceptance Criteria:** Insets match, content positioned identically

---

### Home Indicator Avoidance
- [ ] Bottom padding matches
- [ ] Tab bar positioning identical
- [ ] No content hidden behind indicator

**Test Method:** Measure bottom padding, compare tab bar position
**Acceptance Criteria:** Padding matches, tab bar positioned identically

---

## Device-Specific Notes

### iPhone SE (2nd gen) - No Notch
- Safe area top: 0pt
- Safe area bottom: 0pt (home button)
- Test edge cases: full-screen content

### iPhone 13 mini - Notch
- Safe area top: ~47pt
- Safe area bottom: ~34pt
- Test notch avoidance

### iPhone 15 - Dynamic Island
- Safe area top: ~59pt
- Safe area bottom: ~34pt
- Test Dynamic Island avoidance

### iPhone 15 Pro Max - Dynamic Island
- Safe area top: ~59pt
- Safe area bottom: ~34pt
- Test large screen layout

---

## Known Differences (Expected)

1. **Haptics:** Simulator only logs, device provides tactile feedback
2. **Performance:** Device may be faster/slower depending on model
3. **Network:** Simulator uses Mac network, device uses cellular/WiFi

---

## Issues Log

| Feature | Simulator | Device | Difference | Status |
|---------|-----------|--------|------------|--------|
|         |           |        |            |        |

---

## Validation Frequency

- Before each major release
- After any layout changes
- After safe area updates
- After keyboard handling changes

