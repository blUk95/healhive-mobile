# Keyboard Avoiding Offsets Documentation

This document tracks `keyboardVerticalOffset` values for each screen that uses `KeyboardAvoidingView`.

## Usage Pattern

```tsx
<KeyboardAvoidingView
  behavior="padding"
  keyboardVerticalOffset={Platform.select({ ios: OFFSET_VALUE, android: 0 })}
  style={{ flex: 1 }}
>
  <ScrollView contentContainerStyle={styles.formContent}>
    {/* form fields */}
  </ScrollView>
</KeyboardAvoidingView>
```

---

## Screen Offset Reference

| Screen | File Path | iOS Offset | Android Offset | Notes |
|--------|-----------|------------|----------------|-------|
| Name Editor | `app/name-editor.tsx` | 0 | 0 | Standard form |
| Profile Edit | `app/profile-edit.tsx` | 0 | 0 | Standard form |
| Mantra Editor | `app/mantra-editor.tsx` | 0 | 0 | Standard form |
| Admin Editor | `app/admin-editor.tsx` | 0 | 0 | Standard form |
| Add Milestone | `app/add-milestone.tsx` | 0 | 0 | Modal form |

---

## Offset Calculation

The `keyboardVerticalOffset` accounts for:
- Header height (if present)
- Tab bar height (if present)
- Status bar height
- Safe area top inset

**Formula:**
```
offset = headerHeight + tabBarHeight + statusBarHeight + safeAreaTop
```

If no header/tab bar:
```
offset = statusBarHeight + safeAreaTop
```

For most screens with standard headers:
```
offset = 0 (use SafeAreaView + ScrollView instead)
```

---

## Testing Procedure

1. Open screen
2. Focus first input field
3. Measure distance from input bottom to keyboard top
4. Adjust offset if needed
5. Test on all device sizes
6. Document final value in this table

---

## Device-Specific Considerations

### iPhone SE (2nd gen)
- No notch, home button
- Standard safe areas
- Test with standard offset

### iPhone 13 mini / 15 / 15 Pro Max
- Notch/Dynamic Island
- Home indicator
- May need different offsets for different screen sizes

---

## Notes

- If `offset = 0` works, prefer that (simpler)
- Use `SafeAreaView` + `ScrollView` with `contentContainerStyle` padding when possible
- Only use `KeyboardAvoidingView` when absolutely necessary
- Test with external keyboard attached (if applicable)

---

## Update Log

| Date | Screen | Old Offset | New Offset | Reason |
|------|--------|------------|------------|--------|
|      |        |            |            |        |

