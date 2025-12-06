export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./App.tsx",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#020617',
        surface: '#0f172a',
        accent: '#06b6d4',
        accentHover: '#0891b2',
      }
    },
  },
  plugins: [],
}