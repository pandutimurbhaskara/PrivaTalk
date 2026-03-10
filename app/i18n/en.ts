const en = {
  common: {
    ok: "OK",
    cancel: "Cancel",
    delete: "Delete",
    back: "Back",
    learnMore: "Learn more",
  },
  tabs: {
    home: "Home",
    speech: "Speech",
    chat: "Chat",
    explore: "Explore",
    settings: "Settings",
    resources: "Resources",
  },
  speechScreen: {
    title: "Speech",
    subtitle: "On-device voice AI",
    tts: "Text to Speech",
    ttsDescription: "Convert text to natural speech using Kokoro",
    stt: "Speech to Text",
    sttDescription: "Transcribe audio using Whisper",
    comingSoon: "Coming soon",
  },
  speechTtsScreen: {
    title: "Text to Speech",
    modelLabel: "Model",
    voiceLabel: "Voice",
    inputLabel: "Text to synthesize",
    inputPlaceholder: "Type something to speak...",
    generateBtn: "Generate & Play",
    playingBtn: "Playing...",
    generatingBtn: "Generating...",
    statusReady: "Ready",
    statusLoading: "Loading model...",
  },
  chatScreen: {
    title: "Chats",
    newChat: "New Chat",
    newChatTitle: "New Chat",
    emptyTitle: "No conversations yet",
    emptySubtitle: "Start a new chat to try your on-device AI models",
    emptyChat: "What can I help you with?",
    noPreview: "No messages",
    deleteTitle: "Delete conversation",
    deleteMessage: "Delete \"{{title}}\"?",
    loadingModel: "Loading model",
    noModelsTitle: "No models downloaded",
    noModelsMessage: "Download an LLM model from the Resources tab first.",
    noModelsInline: "No LLM models downloaded.",
    goToResources: "Go to Resources",
    inputPlaceholder: "Message...",
  },
  resourcesScreen: {
    title: "Resources",
    subtitle: "On-device AI models",
    textToSpeech: "Text to Speech",
    textToSpeechDescription: "Kokoro TTS model for offline speech synthesis",
    languageModel: "Language Model",
    languageModelDescription: "On-device LLM for private AI chat",
  },
  llmScreen: {
    title: "Language Model",
    modelLabel: "Select Model",
    statusReady: "Ready",
    download: "Download",
    modelSmolLM135M: "SmolLM2 135M",
    modelSmolLM135MSize: "~535 MB",
    modelSmolLM360M: "SmolLM2 360M",
    modelSmolLM360MSize: "~1.3 GB",
    modelQwen3_06B: "Qwen3 0.6B",
    modelQwen3_06BSize: "~900 MB",
    modelLlama1B: "Llama 3.2 1B",
    modelLlama1BSize: "~1.1 GB",
  },
  ttsScreen: {
    title: "Text to Speech",
    modelLabel: "Select Model",
    downloadProgress: "Download Progress",
    statusReady: "Ready",
    statusDownloading: "Downloading",
    statusError: "Error",
    download: "Download",
    modelSmall: "Kokoro Small",
    modelMedium: "Kokoro Medium",
    modelSmallSize: "~60 MB",
    modelMediumSize: "~120 MB",
  },
  settingsScreen: {
    title: "Settings",
    language: "Language",
    languageEn: "English",
    languageId: "Indonesian",
  },
  homeScreen: {
    welcome: "Welcome!",
    step1Title: "Step 1: Try it",
    step1Description:
      "Edit app/(tabs)/index.tsx to see changes. Press {{devKey}} to open developer tools.",
    step2Title: "Step 2: Explore",
    step2Description:
      "Tap the Explore tab to learn more about what's included in this starter app.",
    step3Title: "Step 3: Get a fresh start",
    step3Description:
      "When you're ready, run npm run reset-project to get a fresh app directory. This will move the current app to app-example.",
  },
  exploreScreen: {
    title: "Explore",
    subtitle: "This app includes example code to help you get started.",
    fileBasedRouting: "File-based routing",
    fileBasedRoutingDescription:
      "This app has two screens: app/(tabs)/index.tsx and app/(tabs)/explore.tsx",
    fileBasedRoutingLayout:
      "The layout file in app/(tabs)/_layout.tsx sets up the tab navigator.",
    multiPlatform: "Android, iOS, and web support",
    multiPlatformDescription:
      "You can open this project on Android, iOS, and the web. To open the web version, press w in the terminal running this project.",
    images: "Images",
    imagesDescription:
      "For static images, you can use the @2x and @3x suffixes to provide files for different screen densities",
    lightDarkMode: "Light and dark mode components",
    lightDarkModeDescription:
      "This template has light and dark mode support. The useColorScheme() hook lets you inspect what the user's current color scheme is, and so you can adjust UI colors accordingly.",
    animations: "Animations",
    animationsDescription:
      "This template includes an example of an animated component. The components/hello-wave.tsx component uses the powerful react-native-reanimated library to create a waving hand animation.",
    animationsIosDescription:
      "The components/parallax-scroll-view.tsx component provides a parallax effect for the header image.",
  },
}

export default en
export type Translations = typeof en
