import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: { accent: "#F37021", ink: "#0F172A", surface: "#F8FAFC", line: "#E2E8F0" },
      borderRadius: { card: "16px" },
      boxShadow: { soft: "0 8px 30px rgba(15,23,42,0.06)" },
    },
  },
  plugins: [],
};
export default config;
