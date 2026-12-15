/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F4EB', paper: '#FFFCF6', mist: '#EFE9DD', line: '#E2D9CB',
        forest: '#27443A', ink: '#2F3A33', muted: '#7D8178', faint: '#ABA99F',
        sage: { DEFAULT: '#A8B8A5', deep: '#6F8462', soft: '#E3EADF' },
        lavender: '#C9C2DE', beige: '#D7CEC4', rose: '#D9B6B8', amber: '#E0BA80', blue: '#A9C5D5',
      },
      fontFamily: {
        sans: ['Pretendard', '-apple-system', 'BlinkMacSystemFont', '"Apple SD Gothic Neo"', '"Noto Sans KR"', 'sans-serif'],
        serif: ['"Nanum Myeongjo"', '"Noto Serif KR"', 'AppleMyungjo', 'serif'],
      },
    },
  },
};
