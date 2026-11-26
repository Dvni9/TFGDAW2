/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        carbon: {
          DEFAULT: '#0B0B0D',
          dark: '#080809',
        },
        asphalt: {
          DEFAULT: '#121316',
          light: '#181A1F',
        },
        technical: {
          border: '#262629',
          borderHover: '#3E4249',
          text: '#8A8D93',
          white: '#F4F4F6',
          muted: '#52555C',
        },
        timing: {
          record: '#A855F7',
          improvement: '#22C55E',
          caution: '#EAB308',
          f1red: '#E10600',
        },
        f1teams: {
          ferrari: '#E80020',
          mclaren: '#FF8000',
          astonmartin: '#229971',
          redbull: '#3671C6',
          mercedes: '#27F4D2',
          alpine: '#0093CC',
          williams: '#64C4FF',
          rb: '#6692FF',
          sauber: '#52E252',
          haas: '#B6BABD',
        },
        compound: {
          soft: '#E10600',
          medium: '#F5D000',
          hard: '#FFFFFF',
          intermediate: '#39B54A',
          wet: '#00A3E0',
        }
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
        sans: ['"Barlow"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        'none': '0px',
        'sm': '2px',
        'DEFAULT': '3px',
      }
    },
  },
  plugins: [],
}
