/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['Manrope', 'sans-serif'],
        sans: ['DM Sans', 'sans-serif'],
        epilogue: ['DM Sans', 'Manrope', 'sans-serif'],
      },
      colors: {
        forest: {
          bg: '#0c1511',
          panel: '#121e18',
          soft: '#17241d',
          line: 'rgba(226, 239, 226, 0.09)',
        },
        limeaccent: '#b7f36b',
        mint: '#78d7a2',
        ink: '#f3f5ef',
        muted: '#91a096',
        subtle: '#64746a',
      },
      boxShadow: {
        secondary: '0 20px 50px rgba(0, 0, 0, 0.35)',
        lime: '0 10px 30px rgba(183, 243, 107, 0.22)',
      },
    },
  },
  plugins: [],
};
