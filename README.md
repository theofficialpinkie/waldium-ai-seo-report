# Waldium Report - Simple Landing Page

Just the landing page with form. Clean and simple.

## 📁 Files

```
waldium-report-simple/
├── index.html      # Landing page
├── style.css       # All styles
├── logo.svg        # Waldium logo
└── README.md       # This file
```

## 🚀 Run Locally with Node.js

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Start Server

```bash
npm start
```

Then open: **http://localhost:3000**

### Development Mode (auto-reload)

```bash
npm run dev
```

Uses `nodemon` to auto-restart on file changes.

## ✨ What It Does

- Displays landing page
- Shows form with email + website fields
- On submit: Shows alert with form data
- That's it!

## 🎨 Styling

Matches Waldium design:
- Clean white background
- Black text
- Simple form with subtle border
- Black CTA button
- Mobile responsive

## 🔧 Next Steps

1. ✅ Get form displaying
2. ⏭️  Add loading page
3. ⏭️  Add report page
4. ⏭️  Connect to backend

## 📝 Customize

### Change Logo

Replace `logo.svg` with your own logo file.

Or edit the SVG directly to match your branding.

### Change Colors

Edit `style.css`:
- Line 17: Background color
- Line 18: Text color
- Line 115: Button color

### Change Copy

Edit `index.html`:
- Line 17: Headline
- Line 18: Subtitle
- Line 45: Button text

## 🐛 Troubleshooting

**Form not working?**
- Check browser console (F12)
- Make sure you're running a local server

**Styles not loading?**
- Check `style.css` is in same folder
- Check file path in `index.html`

**Logo not showing?**
- Check `logo.svg` is in same folder
- Or use text logo instead (see below)

### Use Text Logo Instead

Replace this in `index.html`:

```html
<!-- Replace -->
<img src="logo.svg" alt="Waldium" height="32">

<!-- With -->
<div style="font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">WALDIUM</div>
```

---

**Now run it and see your form!** 🚀