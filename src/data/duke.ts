// Keep paths origin-relative. HTML adds the Pages prefix, metadata uses www,
// and the static social card reads these same assets from public/ at build time.
const repository = "https://github.com/ParthKhansali/Duke-Memory";

const macVersion = "1.0";

export const duke = {
  version: "5.1.1",
  repository,
  macVersion,
  macRelease: `${repository}/releases/tag/mac-v${macVersion}`,
  macDownload: `${repository}/releases/download/mac-v${macVersion}/Duke-Memory-macOS.zip`,
  macScreen: "/shots/duke-mac.png",
  youtubeId: "8KMwvCLu_Q4",
  youtubeUrl: "https://youtu.be/8KMwvCLu_Q4",
  youtubeWatchUrl: "https://www.youtube.com/watch?v=8KMwvCLu_Q4",
  videoPoster: "/shots/duke-video-thumb.jpg",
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
      src: "/shots/duke-devices.png",
      alt: "My devices with Add device, a simulated active headset and a paused speaker.",
    },
    {
      src: "/shots/duke-settings.png",
      alt: "Duke Memory settings with appearance and motion controls.",
    },
  ],
};
