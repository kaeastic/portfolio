import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main:   resolve(__dirname, "index.html"),
        silvercreek: resolve(__dirname, "silvercreek.html"),
        InRealLife: resolve(__dirname, "InRealLife.html"),
        about: resolve(__dirname, "about.html"),
        experience: resolve(__dirname, "experience.html"),
        projects: resolve(__dirname, "projects.html"),
        contact: resolve(__dirname, "contact.html"),
      },
    },
  },
});
