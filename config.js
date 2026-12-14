// ⭐ 你只需要改这个文件 ⭐
const CONFIG = {
  to: "康豪",

  // 颜色：bg 背景 / deep 熊猫耳朵眼圈 / blue 唱片主色 / gold 金色 / text 文字
  theme: { bg: "#071a33", deep: "#04101f", blue: "#12396b", gold: "#d4af37", text: "#f4ecd6" },

  // 字体：填 Google Fonts 的名字 + 链接；也可以自己放 assets/fonts 再在 style.css 里 @font-face
  // 英文用 Cormorant Garamond（细斜体 300），中文自动退到 Noto Serif SC（400）
  fonts: {
    title: "'Cormorant Garamond', 'Noto Serif SC', 'Songti SC', serif",
    body: "'Cormorant Garamond', 'Noto Serif SC', 'Songti SC', serif",
    url: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600&family=Noto+Serif+SC&display=swap"
  },

  // 两张图片（image1 / image2）
  images: { image1: "assets/image1.png", image2: "assets/image2.png" },

  // 每首歌：side = 唱片标签下面那行小字
  tracks: [
    {
      name: "Side A",
      audio: "assets/audio/01.m4a"
    },
    {
      name: "Side B",
      audio: "assets/audio/02.m4a",
      lock: {
        riddle: `You’ll find me where the sun meets the sea;
My colour unfolds as the seasons turn,
Follow the arrival of spring,
Until I return to the earth.`,
        answer: "GOLDEN HOUR",
        hint: "Hint: A specific time period of a day",
        wrong: "Try again (or ask me ^^)"
      }
    }
  ]
};
