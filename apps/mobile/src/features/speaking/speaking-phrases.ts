type SpeakingPhrase = {
  id: string;
  english: string;
  vietnamese: string;
  audioSource: number;
};

export const speakingPhrases: readonly [SpeakingPhrase, ...SpeakingPhrase[]] = [
  {
    id: "say-that-again",
    english: "Could you say that again?",
    vietnamese: "Bạn có thể nói lại được không?",
    audioSource: require("@/assets/audio/speaking/say-that-again.wav"),
  },
  {
    id: "get-to-the-station",
    english: "How do I get to the station?",
    vietnamese: "Tôi đi đến nhà ga bằng cách nào?",
    audioSource: require("@/assets/audio/speaking/get-to-the-station.wav"),
  },
  {
    id: "glass-of-water",
    english: "I'd like a glass of water, please.",
    vietnamese: "Cho tôi một ly nước nhé.",
    audioSource: require("@/assets/audio/speaking/glass-of-water.wav"),
  },
  {
    id: "store-close",
    english: "What time does the store close?",
    vietnamese: "Cửa hàng đóng cửa lúc mấy giờ?",
    audioSource: require("@/assets/audio/speaking/store-close.wav"),
  },
  {
    id: "something-to-read",
    english: "I'm looking for something to read.",
    vietnamese: "Tôi đang tìm thứ gì đó để đọc.",
    audioSource: require("@/assets/audio/speaking/something-to-read.wav"),
  },
];
