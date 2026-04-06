# ✋ Gesture-Based Air Drawing App

A full-stack MERN application that lets you **draw on screen using only your hand gestures** via webcam — powered by **MediaPipe Hands** (JavaScript).

![Tech Stack](https://img.shields.io/badge/React-18-blue) ![Node](https://img.shields.io/badge/Node.js-Express-green) ![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-brightgreen) ![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-orange)

---

## 🎨 Features

| Feature | Description |
|---------|-------------|
| ✏️ **Air Drawing** | Move your index finger to draw smooth lines |
| ✌️ **Selection Mode** | Raise 2 fingers to pick a color by hovering |
| 🖐️ **Clear Gesture** | Open hand for 1.5s to clear the canvas |
| 🎨 **8 Colors + Eraser** | Red, Green, Blue, Yellow, Purple, White, Cyan, Pink |
| 💾 **Save Drawings** | Save to MongoDB as PNG |
| 🖼️ **Gallery** | View your and the community's drawings |
| 🔐 **Auth** | JWT-based login & registration |
| 📷 **PIP Webcam** | Live webcam preview in corner |

---

## 📁 Project Structure

```
gesture-drawing-app/
├── backend/                    # Node.js + Express API
│   ├── src/
│   │   ├── app.js              # Express entry point
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── drawingController.js
│   │   ├── middleware/
│   │   │   └── authMiddleware.js   # JWT validation
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   └── Drawing.js
│   │   └── routes/
│   │       ├── auth.js
│   │       └── drawings.js
│   ├── .env                    # Environment variables
│   └── package.json
│
└── frontend/                   # React + Vite app
    ├── index.html              # MediaPipe CDN scripts here
    ├── src/
    │   ├── api/
    │   │   └── drawings.js     # Axios API helpers
    │   ├── components/
    │   │   ├── ColorPalette.jsx
    │   │   ├── GalleryModal.jsx
    │   │   ├── Navbar.jsx
    │   │   └── WebcamPreview.jsx
    │   ├── context/
    │   │   └── AuthContext.jsx # JWT auth state
    │   ├── hooks/
    │   │   └── useMediaPipe.js # MediaPipe integration
    │   ├── pages/
    │   │   ├── DrawingApp.jsx  # Main drawing page ⭐
    │   │   ├── Gallery.jsx
    │   │   ├── Login.jsx
    │   │   └── Register.jsx
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── vite.config.js
    └── package.json
```

---

## 🚀 Setup & Installation

### Prerequisites
- **Node.js** v18 or higher
- **MongoDB** running locally on port `27017`
  - Install: https://www.mongodb.com/try/download/community
  - Or use MongoDB Atlas (update `MONGO_URI` in `.env`)
- **Modern browser** with webcam (Chrome/Edge recommended)
- **Internet connection** (MediaPipe loads models from CDN on first use)

---

### Step 1 — Install Backend Dependencies

```bash
cd gesture-drawing-app/backend
npm install
```

### Step 2 — Configure Backend Environment

Edit `backend/.env` if needed:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/gesture-drawing
JWT_SECRET=your_long_random_secret_here
```

### Step 3 — Start the Backend

```bash
# In gesture-drawing-app/backend/
npm run dev
```
Expected output:
```
✅ Connected to MongoDB
🚀 Server running on http://localhost:5000
```

### Step 4 — Install Frontend Dependencies

```bash
# Open a new terminal
cd gesture-drawing-app/frontend
npm install
```

### Step 5 — Start the Frontend

```bash
# In gesture-drawing-app/frontend/
npm run dev
```
Expected output:
```
  ➜  Local:   http://localhost:3000/
```

### Step 6 — Open the App

Open **http://localhost:3000** in Chrome/Edge.

> ⚠️ When prompted, **allow webcam access**. MediaPipe needs this to detect your hand.

---

## ✋ How to Use

### Gesture Controls

| Gesture | What it does |
|---------|-------------|
| ☝️ **1 finger up** (index) | Draw on canvas |
| ✌️ **2 fingers up** (index + middle) | Enter selection mode |
| 🖐️ **Open hand** (3+ fingers) hold 1.5s | Clear the canvas |
| ✊ **Fist / no hand** | Pause drawing |

### Selecting Colors with Gestures
1. Raise **2 fingers** (index + middle) → Selection Mode activates
2. Move your hand to the **color palette** at the top
3. **Hover** your fingertip over a color swatch for 0.6 seconds
4. The color auto-selects! ✨

### Saving Drawings
1. **Login** (or register) first
2. After drawing, click the **💾 Save** button in the navbar
3. View saved drawings in the **🖼️ Gallery**

---

## 🔌 API Reference

### Auth Endpoints (`/api/auth`)

| Method | Route | Body | Description |
|--------|-------|------|-------------|
| POST | `/register` | `{username, email, password}` | Create account |
| POST | `/login` | `{email, password}` | Login, returns JWT |
| GET | `/me` | — (Bearer token) | Get current user |

### Drawing Endpoints (`/api/drawings`)

| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/` | ✅ JWT | Save a drawing |
| GET | `/my` | ✅ JWT | Get your drawings |
| GET | `/public` | No | Public gallery |
| DELETE | `/:id` | ✅ JWT | Delete a drawing |

---

## 🧠 How It Works — MediaPipe Integration

MediaPipe Hands detects 21 keypoints (landmarks) on your hand each frame:

```
Landmarks used:
  8  = Index finger tip   ← used for drawing position
  6  = Index finger PIP   ← for "is index extended?" check
  12 = Middle finger tip
  10 = Middle finger PIP
  16 = Ring finger tip
  14 = Ring finger PIP
  20 = Pinky tip
  18 = Pinky PIP
```

**Gesture detection** checks if `tip.y < pip.y` (finger is above its middle joint):
- **DRAWING**: only index finger extended
- **SELECTION**: index + middle extended
- **CLEAR**: 3+ fingers extended
- **IDLE**: fist or no hand

**Smooth drawing** uses `quadraticCurveTo()` through midpoints between consecutive positions to eliminate jagged lines.

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Gesture AI | MediaPipe Hands (loaded from CDN) |
| Styling | Vanilla CSS (dark glassmorphism) |
| Routing | React Router v6 |
| Backend | Node.js + Express 4 |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| HTTP Client | Axios |

---

## ⚡ Performance Tips

- Use **Chrome or Edge** for best MediaPipe performance
- Ensure **good lighting** so your hand is clearly visible
- Keep your hand **30-60 cm from the camera**
- Use a **plain background** behind your hand if detection is shaky
- Close other browser tabs to free up CPU for AI processing

---

## 📝 License

MIT — free to use, modify, and distribute.
