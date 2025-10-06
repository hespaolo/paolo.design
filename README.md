# Paolo Design V2 React

A modern React application built with Vite, Three.js, and React Three Fiber featuring three main pages with 3D scenes.

## Features

- ⚡ **Vite** - Fast build tool and development server
- ⚛️ **React 19** - Latest React with TypeScript support
- 🎨 **Three.js** - 3D graphics library
- 🎭 **React Three Fiber** - React renderer for Three.js
- 🧭 **React Router** - Client-side routing
- 📱 **Responsive Design** - Mobile-friendly navigation

## Pages

- **Home** (`/home`) - Main landing page with "PAOLO.DESIGN" title
- **Match** (`/match`) - "do we match" page
- **World** (`/world`) - "My World" page with 3D sphere

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to `http://localhost:5173`

## Project Structure

```
src/
├── components/
│   ├── Navigation.tsx      # Navigation component
│   └── Navigation.css      # Navigation styles
├── pages/
│   ├── Home.tsx           # Home page with 3D scene
│   ├── Match.tsx          # Match page with 3D scene
│   └── World.tsx          # World page with 3D sphere
├── App.tsx                # Main app component with routing
├── App.css                # Global styles
├── main.tsx               # App entry point
└── index.css              # Base styles
```

## Technologies Used

- **Vite** - Build tool and dev server
- **React 19** - UI library
- **TypeScript** - Type safety
- **Three.js** - 3D graphics
- **React Three Fiber** - React integration for Three.js
- **React Three Drei** - Useful helpers for R3F
- **React Router DOM** - Routing
- **CSS3** - Styling

## Development

The project uses Vite for fast development with hot module replacement. All Three.js scenes are built using React Three Fiber for a declarative approach to 3D graphics.

## Build

To build for production:

```bash
npm run build
```

The built files will be in the `dist` directory.