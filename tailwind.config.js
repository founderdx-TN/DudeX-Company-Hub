/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dudex: {
          primary: '#5B3828', // Dark chocolate brown
          secondary: '#8B6046', // Warm brown
          accent: '#B58A68', // Warm accent tan
          bg: '#F8F5F1', // Off-white / cream main background
          surface: '#FFFFFF', // White cards & content
          beige: '#EDE3D9', // Light beige / borders / headers
          text: '#2D241F', // Dark charcoal text
          muted: '#6E5D53', // Muted brown text
          border: '#E2D6CB', // Light brown borders
          borderDark: '#7A5239',
          success: '#15803D', // Muted green for paid / active
          warning: '#D97706', // Orange for upcoming reminders
          danger: '#DC2626', // Red for overdue alerts
          cream: '#F4ECE4',
        },
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif',
        ],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(91, 56, 40, 0.06), 0 1px 2px 0 rgba(91, 56, 40, 0.04)',
        card: '0 4px 12px 0 rgba(91, 56, 40, 0.06)',
        elevated: '0 10px 25px -3px rgba(91, 56, 40, 0.1), 0 4px 6px -2px rgba(91, 56, 40, 0.05)',
      },
    },
  },
  plugins: [],
}
