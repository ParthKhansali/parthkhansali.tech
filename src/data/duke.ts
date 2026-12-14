// Keep paths origin-relative. HTML adds the Pages prefix, metadata uses www,
// and the static social card reads these same assets from public/ at build time.
const repository = "https://github.com/ParthKhansali/Duke-Memory";

export const duke = {
  version: "5.0",
  repository,
  release: `${repository}/releases/latest`,
  icon: "/shots/duke-icon.png",
  social: "/shots/duke-memory.png",
  screens: [
    {
      src: "/shots/duke-connected.png",
      alt: "Duke Memory in dark mode after correcting a simulated jump from step 13 back to 4 of 15.",
    },
    {
      src: "/shots/duke-idle.png",
      alt: "Duke Memory in light mode showing the phone's media level while the headphones are disconnected.",
    },
    {
      src: "/shots/duke-settings.png",
      alt: "Duke Memory settings with appearance and motion controls.",
    },
  ],
};
