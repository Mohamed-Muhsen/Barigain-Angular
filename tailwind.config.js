/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}"
  ],
  theme: {
    extend: {
      animation: {
        fade: 'fade 1s ease-in-out',
        slide: 'slide 0.7s ease-out',
        scale: 'scale 0.5s ease-in-out',
        wiggle: 'wiggle 1s ease-in-out infinite',
        bounceOnce: 'bounceOnce 0.6s ease-out',
        rotateIn: 'rotateIn 0.8s ease-out',
      },
      keyframes: {
        fade: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slide: {
          '0%': { transform: 'translateY(50px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scale: {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        bounceOnce: {
          '0%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-15px)' },
          '100%': { transform: 'translateY(0)' },
        },
        rotateIn: {
          '0%': { opacity: 0, transform: 'rotate(-90deg) scale(0.3)' },
          '100%': { opacity: 1, transform: 'rotate(0deg) scale(1)' },
        },
      },
    },
  },
  plugins: [],
}
