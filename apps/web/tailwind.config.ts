import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "rgb(var(--color-primary) / <alpha-value>)",
          hover: "rgb(var(--color-primary-hover) / <alpha-value>)",
          light: "rgb(var(--color-primary-light) / <alpha-value>)",
          foreground: "rgb(var(--color-primary-foreground) / <alpha-value>)",
        },
        background: "rgb(var(--color-background) / <alpha-value>)",
        surface: "rgb(var(--color-surface) / <alpha-value>)",
        subtle: "rgb(var(--color-subtle-background) / <alpha-value>)",
        muted: "rgb(var(--color-muted-background) / <alpha-value>)",
        border: "rgb(var(--color-border) / <alpha-value>)",
        "strong-border": "rgb(var(--color-strong-border) / <alpha-value>)",
        foreground: "rgb(var(--color-primary-text) / <alpha-value>)",
        secondary: "rgb(var(--color-secondary-text) / <alpha-value>)",
        "muted-foreground": "rgb(var(--color-muted-text) / <alpha-value>)",
        success: "rgb(var(--color-success) / <alpha-value>)",
        "success-background":
          "rgb(var(--color-success-background) / <alpha-value>)",
        warning: "rgb(var(--color-warning) / <alpha-value>)",
        "warning-background":
          "rgb(var(--color-warning-background) / <alpha-value>)",
        error: "rgb(var(--color-error) / <alpha-value>)",
        "error-background": "rgb(var(--color-error-background) / <alpha-value>)",
        info: "rgb(var(--color-information) / <alpha-value>)",
        "info-background":
          "rgb(var(--color-information-background) / <alpha-value>)",
      },
      fontFamily: {
        sans: ["var(--font-dm-sans)", "sans-serif"],
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        DEFAULT: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
      },
      spacing: {
        1: "var(--space-1)",
        2: "var(--space-2)",
        3: "var(--space-3)",
        4: "var(--space-4)",
        5: "var(--space-5)",
        6: "var(--space-6)",
        8: "var(--space-8)",
        10: "var(--space-10)",
        12: "var(--space-12)",
      },
    },
  },
  plugins: [],
};

export default config;
