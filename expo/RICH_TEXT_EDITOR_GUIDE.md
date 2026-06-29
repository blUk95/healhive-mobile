# Rich Text Editor Guide - Articles v2

## 🎉 New Features!

Your article editor now has a **comprehensive WYSIWYG rich text editor** powered by Quill.js!

---

## ✨ What's New

### **1. Enhanced Summary Editor**
- Full rich text formatting
- Bold, italic, underline, colors
- Lists and links
- Character counter (max 500)

### **2. Comprehensive Content Editor**
- Everything the summary has, plus:
  - Multiple heading levels (H1-H6)
  - Font sizes (small, normal, large, huge)
  - Text and background colors
  - Text alignment
  - Blockquotes
  - Code blocks
  - **Direct image upload** (click 🖼️ button in toolbar!)
  - Bullet lists, numbered lists, checklists
  - Indentation

---

## 📝 How to Use

### **Summary Editor (Top Section)**

1. **Basic Formatting**:
   - **Bold**: Click B or press Cmd/Ctrl+B
   - **Italic**: Click I or press Cmd/Ctrl+I
   - **Underline**: Click U or press Cmd/Ctrl+U

2. **Add Links**:
   - Select text
   - Click 🔗 link button
   - Enter URL
   - Click OK

3. **Lists**:
   - Click numbered list (1.) or bullet list (•) button
   - Type items

4. **Colors**:
   - Select text
   - Click color dropdown
   - Choose from palette

---

### **Content Editor (Main Article)**

All summary features PLUS:

#### **Headings**
- Click the header dropdown
- Choose H1 (largest) through H6 (smallest)
- **Best practice**: 
  - H1 for main sections
  - H2 for subsections
  - H3 for sub-subsections

#### **Text Sizes**
- Select text
- Click size dropdown:
  - **Small**: Fine print, captions
  - **Normal**: Body text (default)
  - **Large**: Emphasis
  - **Huge**: Big callouts

#### **Images (Built-in Upload!)** 🖼️
1. Click the **🖼️ image button** in toolbar
2. Select an image file
3. It automatically uploads to Cloudflare
4. Image appears inline in your content!

**Features**:
- Uploads directly to Cloudflare Images
- No need to manually upload separately
- Images resize to fit mobile screens
- Shows "📤 Uploading..." while processing

#### **Blockquotes**
- Click the quote button (")
- Great for pull quotes, testimonials, or emphasis
- Auto-styled with purple border (matches app theme)

#### **Code Blocks**
- Click the code block button `</>` 
- Paste code snippets
- Auto-formatted with monospace font

#### **Alignment**
- Click alignment buttons:
  - Left (default)
  - Center
  - Right
  - Justify

#### **Lists**
- Bullet lists (•)
- Numbered lists (1, 2, 3...)
- Checklists (☐ / ☑)

#### **Indentation**
- Click indent decrease (←) or increase (→)
- Great for nested lists

---

## 🎨 Mobile Optimization Tips

### **Do:**
✅ Use **headings** to break up content (improves scannability)  
✅ Keep paragraphs **short** (3-4 lines on mobile)  
✅ Use **bold** for key points  
✅ Add **images every 2-3 paragraphs** (visual breaks)  
✅ Use **lists** instead of long paragraphs  
✅ Use **blockquotes** for important callouts  

### **Don't:**
❌ Don't use tiny fonts (hard to read on mobile)  
❌ Don't use exotic fonts (mobile uses system fonts)  
❌ Don't create walls of text (break into sections)  
❌ Don't upload huge images (> 3MB)  

---

## 🖼️ Image Best Practices

### **Where to Add Images**
- **Hero image**: Required (uploaded separately at top of form)
- **Inline images**: Upload directly in content editor
- **Author photo**: Optional (uploaded separately)

### **Image Types to Use**
- **Hero images**: Wide, landscape (16:9 ratio ideal)
- **Inline images**: Any ratio (portraits work well for mobile)
- **Infographics**: Keep text large enough to read on mobile

### **Size Recommendations**
- Hero: 1200x675px (or any 16:9)
- Inline: 800-1200px wide
- File size: < 3MB (< 1MB ideal)

---

## ⌨️ Keyboard Shortcuts

| Action | Mac | Windows/Linux |
|--------|-----|---------------|
| Bold | Cmd+B | Ctrl+B |
| Italic | Cmd+I | Ctrl+I |
| Underline | Cmd+U | Ctrl+U |
| Link | Cmd+K | Ctrl+K |
| Heading 1 | Cmd+Alt+1 | Ctrl+Alt+1 |
| Heading 2 | Cmd+Alt+2 | Ctrl+Alt+2 |

---

## 📱 Preview on Mobile

After writing your article:

1. Click **"👁️ Preview"**
2. A new window opens with mobile view
3. In the preview window:
   - Press **F12** (or Cmd+Option+I)
   - Click **📱 Toggle Device Toolbar** icon
   - Select device: iPhone 12, Pixel 5, etc.
4. See exactly how it looks on mobile!

**The preview matches your React Native app's styling!**

---

## 💾 Saving & Publishing

### **Save Locally (💾)**
- Saves to browser memory
- Good for drafts
- **Won't** appear in app yet

### **Publish to Cloud (☁️)**
- Validates everything
- Uploads to Cloudflare R2
- **Will** appear in app within 1 minute!

---

## 🔄 Auto-Sync Feature

**New!** The editor now automatically loads your published articles:

- **On page load**: Auto-syncs from cloud
- **Manual sync**: Click "☁️ Sync from Cloud" button
- **Never lose work**: Articles always saved in cloud

---

## 🎯 Example Workflow

### Creating a Polished Article:

1. **Title**: "5 Tips for Recovery After Surgery"
2. **Slug**: "5-tips-recovery-after-surgery"
3. **Summary**: Use rich text to make it engaging:
   ```
   Discover the essential steps to ensure a smooth and speedy recovery. 
   Expert advice backed by medical research.
   ```
   (Make "essential steps" **bold**, make "speedy recovery" *italic*)

4. **Upload hero image**: Beautiful, calming image

5. **Content** (using full editor):
   ```
   H2: Introduction
   
   Paragraph: Recovery is a journey...
   
   H2: Tip #1: Rest is Essential
   
   Paragraph with bold text: Getting adequate sleep is crucial...
   
   Upload inline image: Person resting comfortably
   
   H2: Tip #2: Follow Your Doctor's Orders
   
   Bullet list:
   • Take medications on schedule
   • Attend all follow-up appointments  
   • Ask questions if unsure
   
   Blockquote: "Recovery takes time. Be patient with yourself." 
   — Dr. Smith
   
   ... continue with remaining tips ...
   ```

6. **Check Published** ✅
7. **Click "👁️ Preview"** - verify it looks good on mobile
8. **Click "☁️ Publish to Cloud"** ✅
9. **Done!** Article appears in app

---

## 🐛 Troubleshooting

### **Rich text editor not showing**

**Fix**: Refresh the page - Quill.js might not have loaded

### **Image upload button (🖼️) doesn't work**

**Fix**: Configure the Images Worker URL in settings

### **Formatting looks different in app**

The app converts HTML to React Native components. Supported:
- ✅ Bold, italic, underline
- ✅ Headings (H1-H3)
- ✅ Lists
- ✅ Links
- ✅ Images
- ✅ Blockquotes
- ❌ Background colors (not supported on mobile)
- ❌ Custom fonts (mobile uses system fonts)

### **Content disappeared when I refreshed**

**Fix**: Click "☁️ Sync from Cloud" to reload from R2

---

## 💡 Pro Tips

1. **Write in the editor**: Don't copy-paste from Word (brings unwanted formatting)
2. **Use preview often**: Check how it looks on mobile as you write
3. **Save frequently**: Click "💾 Save Locally" as you work
4. **Publish when done**: Click "☁️ Publish to Cloud" to go live
5. **Test on real device**: After publishing, check in your actual app

---

## 🆕 What Changed from Old Editor

### **Before** (Basic Blocks):
- Separate paragraph, heading, list, image blocks
- Manual field entry for each block
- No real-time formatting preview
- Basic text only

### **After** (Rich Text WYSIWYG):
- ✅ Single comprehensive editor
- ✅ See formatting as you type
- ✅ Direct image upload in content
- ✅ Full text styling (colors, sizes, fonts)
- ✅ One-click headings, lists, quotes
- ✅ Keyboard shortcuts
- ✅ Copy-paste support
- ✅ Undo/redo

---

## 📖 Additional Resources

- **Quill Documentation**: https://quilljs.com/docs/
- **Markdown Shortcuts**: Quill supports some markdown (e.g., type `# ` for H1)
- **Mobile UX Guide**: See `CONTENT.md` for performance tips

---

## ✅ You're Ready!

The editor is now as powerful as Medium, WordPress, or any professional CMS!

**Try it now**: Refresh the editor and create a beautiful, mobile-optimized article! 🚀

