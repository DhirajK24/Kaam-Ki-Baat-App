/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#15803D",
          primaryDark: "#166534",
          primarySoft: "#DCFCE7",
          amber: "#F59E0B",
          amberSoft: "#FEF3C7",
          bg: "#F7F8F2",
          card: "#FFFFFF",
          text: "#14231A",
          muted: "#64748B",
          error: "#DC2626",
          border: "#D9E8DD",
        },
      },
      fontFamily: {
        sans: ['"Inter"', '"Noto Sans Devanagari"', "system-ui", "-apple-system", "sans-serif"],
      },
    },
  },
  plugins: [],
};
