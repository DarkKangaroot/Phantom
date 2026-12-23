/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-mantine-color-scheme="dark"]'],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {},
  },
  plugins: [],
}

