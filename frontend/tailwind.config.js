/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#000000",  
        secondary: "#E5E0D8", 
        bg: "#F3F4F6",
      }
    },
  },
  plugins: [],
}