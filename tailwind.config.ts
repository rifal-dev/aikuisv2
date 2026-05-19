import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "neo-yellow": "#FFD13B", // Mustard Yellow
        "neo-pink": "#FFA6D5",   // Bubblegum Pink
        "neo-green": "#90FF90",  // Mint Green
        "neo-purple": "#CBA6FF", // Light Purple
        "neo-orange": "#FFAF65", // Warm Orange
        "neo-blue": "#80C4FF",   // Sky Blue
        "neo-bg": "#FFFBF0",     // Warm Off-White / Cream
        "neo-fg": "#1C1C1C",     // Solid Black
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [],
};
export default config;
