
  import { createRoot } from "react-dom/client";
  import App from "./App";
  import { AudioPlayerProvider } from "./contexts/AudioPlayerContext";
  import "./index.css";

  createRoot(document.getElementById("root")!).render(
    <AudioPlayerProvider>
      <App />
    </AudioPlayerProvider>
  );
  