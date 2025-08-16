import {
  createCliRenderer,
  getKeyHandler,
  GroupRenderable,
  InputRenderable,
  InputRenderableEvents,
  RenderableEvents,
  TextRenderable,
  type CliRenderer,
  type ParsedKey,
} from "@opentui/core";
import { execSync } from "node:child_process";
import { chat, destroyChat } from "./chat";
import { getGlobalState, setGlobalState, resetGlobalState } from "./state";
import { chatColors, colors } from "../styles/colors";
import { configManager } from "../config";
// import { debug } from "../utils/debug";

let currentRenderer: CliRenderer | null = null;
let currentScreen: "welcome" | "chat" = "welcome";

let welcomeContainer: GroupRenderable | null = null;
let nameInput: InputRenderable | null = null;
let apiKeyInput: InputRenderable | null = null;
let footer: TextRenderable | null = null;
let welcomeKeyHandler: ((key: ParsedKey) => void) | null = null;
let activeInputIndex = 0;
const inputs: InputRenderable[] = [];
let apiKeyShadow = "";

function validateName(value: string): boolean {
  return !!value && value.length >= 2;
}

function validateApiKey(value: string): boolean {
  return !!value && value.length >= 2;
}

function getActiveInput(): InputRenderable | null {
  return inputs[activeInputIndex] || null;
}

function navigateToInput(index: number): void {
  const current = getActiveInput();
  current?.blur();
  activeInputIndex = Math.max(0, Math.min(index, inputs.length - 1));
  // enforce exclusive focus
  inputs.forEach((inp, idx) => {
    if (idx === activeInputIndex) inp.focus();
    else inp.blur();
  });
}

function attachWelcomeHandlers(): void {
  inputs.forEach((input) => {
    input.on(InputRenderableEvents.INPUT, (value: string) => {
      if (input === apiKeyInput) {
        input.value = "*".repeat(apiKeyShadow.length);
        input.textColor = validateApiKey(apiKeyShadow) ? "#FFFFFF" : "#FF5555";
      } else if (input === nameInput) {
        input.textColor = validateName(value) ? "#FFFFFF" : "#FF5555";
      }
    });

    input.on(InputRenderableEvents.ENTER, (value: string) => {
      const isName = input === nameInput;
      const currentVal = isName ? value : apiKeyShadow;
      const isValid = isName
        ? validateName(currentVal)
        : validateApiKey(currentVal);
      if (!isValid) {
        input.textColor = "#FF5555";
        return;
      }
      // commit only the active field; global Enter performs full validation/transition
      if (isName) {
        configManager.setName(currentVal);
        setGlobalState({ name: currentVal });
      } else {
        configManager.setVercelAiSdkKey(currentVal);
        setGlobalState({ apiKey: currentVal });
      }
    });
  });

  // Keep only one focused at a time if user uses mouse or programmatic focus
  inputs.forEach((input, idx) => {
    input.on(RenderableEvents.FOCUSED, () => {
      activeInputIndex = idx;
      inputs.forEach((inp, j) => {
        if (j !== idx) inp.blur();
      });
    });
  });

  welcomeKeyHandler = (key: ParsedKey) => {
    // Helper to read clipboard (macOS pbpaste, Linux xclip)
    const getClipboardText = (): string => {
      try {
        if (process.platform === "darwin") {
          return execSync("pbpaste", { encoding: "utf8" });
        }
        if (process.platform === "linux") {
          return execSync("xclip -o -selection clipboard", {
            encoding: "utf8",
          });
        }
      } catch {}
      return "";
    };

    // Allow paste via Cmd+V / Ctrl+V
    if ((key.meta && key.name === "v") || (key.ctrl && key.name === "v")) {
      const active = getActiveInput();
      if (active) {
        const pasteText = getClipboardText();
        if (pasteText) {
          if (active === apiKeyInput) {
            apiKeyShadow += pasteText;
            active.value = "*".repeat(apiKeyShadow.length);
            active.textColor = validateApiKey(apiKeyShadow)
              ? "#FFFFFF"
              : "#FF5555";
          } else if (active === nameInput) {
            active.value = (active.value || "") + pasteText;
            active.textColor = validateName(active.value)
              ? "#FFFFFF"
              : "#FF5555";
          }
        }
      }
      return;
    }

    // While API key input is focused, capture printable characters to shadow
    const active = getActiveInput();
    if (active && active === apiKeyInput) {
      if (key.name === "backspace") {
        apiKeyShadow = apiKeyShadow.slice(0, -1);
        active.value = "*".repeat(apiKeyShadow.length);
        active.textColor = validateApiKey(apiKeyShadow) ? "#FFFFFF" : "#FF5555";
        return;
      }
      // Ignore control keys
      const raw = (key as any).raw as string | undefined;
      if (
        raw &&
        raw.length === 1 &&
        !key.ctrl &&
        !key.meta &&
        /[\x20-\x7E]/.test(raw)
      ) {
        apiKeyShadow += raw;
        active.value = "*".repeat(apiKeyShadow.length);
        active.textColor = validateApiKey(apiKeyShadow) ? "#FFFFFF" : "#FF5555";
        return;
      }
    }
    if (key.name === "return" || key.name === "enter") {
      const nameVal = nameInput?.value || "";
      const keyVal = apiKeyShadow || "";
      const nameOk = validateName(nameVal);
      const keyOk = validateApiKey(keyVal);
      if (!nameOk && nameInput) nameInput.textColor = "#FF5555";
      else if (nameInput) nameInput.textColor = "#FFFFFF";
      if (!keyOk && apiKeyInput) apiKeyInput.textColor = "#FF5555";
      else if (apiKeyInput) apiKeyInput.textColor = "#FFFFFF";
      if (nameOk && keyOk) {
        configManager.setName(nameVal);
        configManager.setVercelAiSdkKey(keyVal);
        setGlobalState({ name: nameVal, apiKey: keyVal });
        maybeSwitchToChat();
      }
      return;
    }
    if (key.name === "tab") {
      if (key.shift) navigateToInput(activeInputIndex - 1);
      else navigateToInput(activeInputIndex + 1);
      return;
    }
    if (key.ctrl && key.name === "c") {
      const active = getActiveInput();
      if (active) {
        active.value = "";
        if (active === nameInput) setGlobalState({ name: "" });
        else {
          setGlobalState({ apiKey: "" });
          apiKeyShadow = "";
        }
      }
      return;
    }
    if (key.ctrl && key.name === "r") {
      if (nameInput) nameInput.value = "";
      if (apiKeyInput) apiKeyInput.value = "";
      setGlobalState({ name: "", apiKey: "" });
      apiKeyShadow = "";
      return;
    }
  };
  getKeyHandler().on("keypress", welcomeKeyHandler);
}

function detachWelcomeHandlers(): void {
  if (welcomeKeyHandler) {
    try {
      getKeyHandler().off("keypress", welcomeKeyHandler);
    } catch {}
    welcomeKeyHandler = null;
  }
}

function buildWelcome(): void {
  if (!currentRenderer) return;
  const r = currentRenderer;
  const termW = (r as any).terminalWidth || process.stdout.columns || 80;
  const termH = (r as any).terminalHeight || process.stdout.rows || 24;

  const inputWidth = 40;
  const inputHeight = 3;
  const left = Math.max(5, Math.floor((termW - inputWidth) / 2));
  const nameTop = Math.max(2, Math.floor(termH / 2) - 3);
  const keyTop = nameTop + 4;

  welcomeContainer = new GroupRenderable("welcome-container", {
    zIndex: 10,
    visible: true,
  });
  r.root.add(welcomeContainer);

  nameInput = new InputRenderable("name-input", {
    position: "absolute",
    left,
    top: nameTop,
    width: inputWidth,
    height: inputHeight,
    zIndex: 100,
    backgroundColor: "#001122",
    textColor: "#FFFFFF",
    placeholder: "Enter your name...",
    placeholderColor: "#666666",
    cursorColor: "#FFFF00",
    value: "",
    maxLength: 50,
  });

  apiKeyInput = new InputRenderable("ai-gateway-key-input", {
    position: "absolute",
    left,
    top: keyTop,
    width: inputWidth,
    height: inputHeight,
    zIndex: 100,
    backgroundColor: "#001122",
    textColor: "#FFFFFF",
    placeholder: "Enter your AI Gateway Key...",
    placeholderColor: "#666666",
    cursorColor: "#FFFF00",
    value: "",
    maxLength: 100,
  });

  inputs.length = 0;
  inputs.push(nameInput, apiKeyInput);

  r.root.add(nameInput);
  r.root.add(apiKeyInput);

  footer = new TextRenderable("welcome-footer", {
    content: `Tab: Navigate | Enter: Save | Ctrl+C: Clear | Ctrl+R: Reset | Config: ${configManager.getConfigPath()}`,
    fg: chatColors.footerText,
    bg: colors.transparent,
    zIndex: 1,
    position: "absolute",
    left: 0,
    top: termH - 2,
    width: "auto",
    height: 1,
  });
  r.root.add(footer);

  attachWelcomeHandlers();
  nameInput.focus();
}

function destroyWelcome(): void {
  detachWelcomeHandlers();
  if (!currentRenderer) return;
  const r = currentRenderer;
  if (nameInput) {
    r.root.remove(nameInput.id);
    nameInput = null;
  }
  if (apiKeyInput) {
    r.root.remove(apiKeyInput.id);
    apiKeyInput = null;
  }
  if (footer) {
    r.root.remove(footer.id);
    footer = null;
  }
  if (welcomeContainer) {
    r.root.remove(welcomeContainer.id);
    welcomeContainer = null;
  }
  inputs.length = 0;
}

function clearRoot(): void {
  if (!currentRenderer) return;
  const root = (currentRenderer as any).root;
  if (root && Array.isArray(root.children)) {
    root.children.slice().forEach((child: any) => {
      if (child && typeof child === "object" && "id" in child) {
        root.remove(child.id);
      }
    });
  }
}

function maybeSwitchToChat(): void {
  const state = getGlobalState();
  if (
    validateName(state.name) &&
    validateApiKey(state.apiKey) &&
    currentScreen === "welcome"
  ) {
    switchToChat();
  }
}

function switchToChat(): void {
  if (!currentRenderer) return;
  console.log("Both values received, switching to chat...");
  currentScreen = "chat";
  destroyWelcome();
  clearRoot();
  try {
    getKeyHandler().removeAllListeners?.("keypress");
  } catch {}
  chat(currentRenderer, switchToWelcome);
  try {
    (currentRenderer as any).needsUpdate?.();
  } catch {}
}

function switchToWelcome(): void {
  if (!currentRenderer) return;
  console.log("Switching back to welcome...");
  currentScreen = "welcome";
  try {
    destroyChat(currentRenderer);
  } catch {}
  clearRoot();
  try {
    getKeyHandler().removeAllListeners?.("keypress");
  } catch {}
  // Fully clear state and persisted config so user must re-enter
  resetGlobalState();
  try {
    configManager.setName("");
    configManager.setVercelAiSdkKey("");
  } catch {}
  // Reset masked api key buffer
  apiKeyShadow = "";
  buildWelcome();
  try {
    (currentRenderer as any).needsUpdate?.();
  } catch {}
}

async function run(): Promise<void> {
  const r = await createCliRenderer({ exitOnCtrlC: true });
  currentRenderer = r;
  r.start();
  // debug(r);
  currentScreen = "welcome";
  buildWelcome();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
