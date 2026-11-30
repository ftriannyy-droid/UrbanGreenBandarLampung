import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2E7D32",
          dark: "#1B5E20",
          tint: "#E8F5E9",
        },
        danger: "#C00000",
        amber: {
          civic: "#F9A825",
        },
        info: "#1976D2",
        surface: {
          DEFAULT: "#FFFFFF",
          canvas: "#F5F7F5",
        },
        ink: {
          DEFAULT: "#1F2933",
          muted: "#5F6B76",
        },
        line: "#E0E6E0",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        heading: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        civic: "0 2px 8px rgba(0, 0, 0, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;

