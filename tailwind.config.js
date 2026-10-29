/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      screens: {
        xl: "1200px",
      },
      colors: {
        brandYellow: "#FFDE14",
        brandBlue: "#042C89",
        brandGrey: "#797A88",
        brandSky: "#00A6E3",
        brandGreen: "#00D084",
      },
      fontFamily: {
        poppins: ["'Poppins'", "sans-serif"],
        recline: ["'Recline'", "'Gasoek One'", "'Poppins'", "sans-serif"],
        gasoek: ["'Gasoek One'", "'Recline'", "'Poppins'", "sans-serif"],
        sans: ["'Poppins'", "sans-serif"],
        display: ["'Poppins'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
