module.exports = {
  content: ['./*.html', './src/**/*.js'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: 'var(--brand)', 50: '#eef3fa', 100: '#dce6f5', 200: '#c6d4e7' },
      },
    },
  },
};
