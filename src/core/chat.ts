import {
  BoxRenderable,
  getKeyHandler,
  GroupRenderable,
  InputRenderable,
  InputRenderableEvents,
  SelectRenderable,
  SelectRenderableEvents,
  TextRenderable,
  type CliRenderer,
  type ParsedKey,
  type SelectOption,
} from "@opentui/core";
import { chatColors, colors } from "../styles/colors";
import { getGlobalState } from "./state";

let renderer: CliRenderer | null = null;
let header: TextRenderable | null = null;
let headerBox: BoxRenderable | null = null;
let userInfo: TextRenderable | null = null;
let userInfoBox: BoxRenderable | null = null;
let selectContainer: GroupRenderable | null = null;
let selectContainerBox: BoxRenderable | null = null;
let chatSelect: SelectRenderable | null = null;
let chatSelectBox: BoxRenderable | null = null;
let inputContainer: GroupRenderable | null = null;
let inputContainerBox: BoxRenderable | null = null;
let inputLabel: TextRenderable | null = null;
let textInput: InputRenderable | null = null;
let textInputBox: BoxRenderable | null = null;
let footer: TextRenderable | null = null;
let footerBox: BoxRenderable | null = null;
let currentFocusIndex = 0;

// Callback to return to welcome screen
let onReturnToWelcome: (() => void) | null = null;
let chatKeyHandlerBound = false;

const focusableElements: Array<InputRenderable | SelectRenderable> = [];
const focusableBoxes: Array<BoxRenderable | null> = [];

const colorOptions: SelectOption[] = [
  { name: "Red", description: "A warm primary color", value: "#ff0000" },
  { name: "Blue", description: "A cool primary color", value: "#0066ff" },
  { name: "Green", description: "A natural color", value: "#00aa00" },
  { name: "Purple", description: "A regal color", value: "#8a2be2" },
  { name: "Orange", description: "A vibrant color", value: "#ff8c00" },
  { name: "Teal", description: "A calming color", value: "#008080" },
];

function createLayoutElements(rendererInstance: CliRenderer): void {
  renderer = rendererInstance;
  renderer.setBackgroundColor(colors.background);

  const globalState = getGlobalState();
  console.log("Chat: Received global state:", globalState);
  const userName = globalState.name || "Unknown User";
  const apiKey = globalState.apiKey || "No API Key";
  console.log("Chat: Using name:", userName, "API key:", apiKey);

  headerBox = new BoxRenderable("header-box", {
    zIndex: 0,
    width: "auto",
    height: 3,
    backgroundColor: chatColors.headerBackground,
    borderStyle: "single",
    borderColor: chatColors.headerBorder,
    flexGrow: 0,
    flexShrink: 0,
  });

  header = new TextRenderable("header", {
    content: "CHAT INTERFACE",
    fg: chatColors.headerText,
    bg: colors.transparent,
    zIndex: 1,
    flexGrow: 1,
    flexShrink: 1,
  });

  headerBox.add(header);

  userInfoBox = new BoxRenderable("user-info-box", {
    zIndex: 0,
    width: "auto",
    height: 4,
    backgroundColor: chatColors.selectContainerBackground,
    borderStyle: "single",
    borderColor: chatColors.selectContainerBorder,
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 1,
  });

  userInfo = new TextRenderable("user-info", {
    content: `Welcome, ${userName}! API Key: ${apiKey.substring(0, 8)}...`,
    fg: chatColors.chatSelectText,
    bg: colors.transparent,
    zIndex: 1,
    flexGrow: 1,
    flexShrink: 1,
  });

  userInfoBox.add(userInfo);

  selectContainerBox = new BoxRenderable("select-container-box", {
    zIndex: 0,
    width: "auto",
    height: "auto",
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 10,
    backgroundColor: chatColors.selectContainerBackground,
    borderStyle: "single",
    borderColor: chatColors.selectContainerBorder,
    marginTop: 1,
  });

  selectContainer = new GroupRenderable("select-container", {
    zIndex: 1,
    width: "auto",
    height: "auto",
    flexDirection: "row",
    flexGrow: 1,
    flexShrink: 1,
  });

  selectContainerBox.add(selectContainer);

  chatSelectBox = new BoxRenderable("chat-select-box", {
    zIndex: 0,
    width: "auto",
    height: "auto",
    minHeight: 8,
    borderStyle: "single",
    borderColor: chatColors.selectContainerBorder,
    focusedBorderColor: chatColors.focusedBorder,
    title: "Chat Selection",
    titleAlignment: "center",
    flexGrow: 1,
    flexShrink: 1,
    backgroundColor: colors.transparent,
  });

  chatSelect = new SelectRenderable("chat-select", {
    zIndex: 1,
    width: "auto",
    height: "auto",
    minHeight: 6,
    options: colorOptions,
    backgroundColor: chatColors.chatSelectBackground,
    focusedBackgroundColor: chatColors.chatSelectFocusedBackground,
    textColor: chatColors.chatSelectText,
    focusedTextColor: chatColors.chatSelectFocusedText,
    selectedBackgroundColor: chatColors.chatSelectSelectedBackground,
    selectedTextColor: chatColors.chatSelectSelectedText,
    descriptionColor: chatColors.chatSelectDescription,
    selectedDescriptionColor: chatColors.chatSelectSelectedDescription,
    showScrollIndicator: true,
    wrapSelection: true,
    showDescription: true,
    flexGrow: 1,
    flexShrink: 1,
  });

  chatSelectBox.add(chatSelect);

  inputContainerBox = new BoxRenderable("input-container-box", {
    zIndex: 0,
    width: "auto",
    height: 7,
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: chatColors.inputContainerBackground,
    borderStyle: "single",
    borderColor: chatColors.inputContainerBorder,
    marginTop: 1,
  });

  inputContainer = new GroupRenderable("input-container", {
    zIndex: 1,
    width: "auto",
    height: "auto",
    flexDirection: "column",
    flexGrow: 1,
    flexShrink: 1,
  });

  inputContainerBox.add(inputContainer);

  inputLabel = new TextRenderable("input-label", {
    content: "Enter your text:",
    fg: chatColors.inputLabelText,
    bg: chatColors.inputLabelBackground,
    zIndex: 0,
    flexGrow: 0,
    flexShrink: 0,
  });

  textInputBox = new BoxRenderable("text-input-box", {
    zIndex: 0,
    width: "auto",
    height: 3,
    borderStyle: "single",
    borderColor: chatColors.textInputBorder,
    focusedBorderColor: chatColors.textInputFocusedBorder,
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 1,
    // backgroundColor: colors.transparent,
  });

  textInput = new InputRenderable("text-input", {
    zIndex: 1,
    width: "auto",
    height: 1,
    placeholder: "Type something here...",
    // backgroundColor: chatColors.textInputBackground,
    // focusedBackgroundColor: chatColors.textInputFocusedBackground,
    textColor: chatColors.textInputText,
    focusedTextColor: chatColors.textInputFocusedText,
    placeholderColor: chatColors.textInputPlaceholder,
    cursorColor: chatColors.textInputCursor,
    maxLength: 100,
    flexGrow: 1,
    flexShrink: 1,
  });

  textInputBox.add(textInput);

  footerBox = new BoxRenderable("footer-box", {
    zIndex: 0,
    width: "auto",
    height: 3,
    backgroundColor: chatColors.footerBackground,
    borderStyle: "single",
    borderColor: chatColors.footerBorder,
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 1,
  });

  footer = new TextRenderable("footer", {
    content:
      "TAB: focus next | SHIFT+TAB: focus prev | ARROWS/JK: navigate | ESC: return to welcome | Ctrl+C: quit",
    fg: chatColors.footerText,
    bg: colors.transparent,
    zIndex: 1,
    flexGrow: 1,
    flexShrink: 1,
  });

  footerBox.add(footer);

  selectContainer.add(chatSelectBox);
  inputContainer.add(inputLabel);
  inputContainer.add(textInputBox);

  renderer.root.add(headerBox);
  renderer.root.add(userInfoBox);
  renderer.root.add(selectContainerBox);
  renderer.root.add(inputContainerBox);
  renderer.root.add(footerBox);

  focusableElements.push(chatSelect, textInput);
  focusableBoxes.push(chatSelectBox, textInputBox);
  setupEventHandlers();
  updateFocus();

  renderer.on("resize", handleResize);
}

function setupEventHandlers(): void {
  if (!chatSelect || !textInput) return;

  chatSelect.on(
    SelectRenderableEvents.SELECTION_CHANGED,
    (index: number, option: SelectOption) => {
      updateDisplay();
    }
  );

  chatSelect.on(
    SelectRenderableEvents.ITEM_SELECTED,
    (index: number, option: SelectOption) => {
      updateDisplay();
    }
  );

  textInput.on(InputRenderableEvents.INPUT, (value: string) => {
    updateDisplay();
  });

  textInput.on(InputRenderableEvents.CHANGE, (value: string) => {
    updateDisplay();
  });
}

function updateDisplay(): void {
  if (!chatSelect || !textInput || !inputLabel) return;

  const selectedColor = chatSelect.getSelectedOption();
  const inputValue = textInput.value;

  let displayText = "Enter your text:";
  if (inputValue) {
    displayText += ` "${inputValue}"`;
  }
  if (selectedColor) {
    displayText += ` in ${selectedColor.name}`;
  }

  inputLabel.content = displayText;
}

function handleResize(width: number, height: number): void {
  // Root layout is automatically resized by the renderer
}

function updateFocus(): void {
  focusableElements.forEach((element) => element.blur());
  focusableBoxes.forEach((box) => {
    if (box) box.blur();
  });

  if (focusableElements[currentFocusIndex]) {
    focusableElements[currentFocusIndex]!.focus();
  }
  if (focusableBoxes[currentFocusIndex]) {
    focusableBoxes[currentFocusIndex]!.focus();
  }
}

function handleKeyPress(key: ParsedKey): void {
  if (key.name === "tab") {
    if (key.shift) {
      currentFocusIndex =
        (currentFocusIndex - 1 + focusableElements.length) %
        focusableElements.length;
    } else {
      currentFocusIndex = (currentFocusIndex + 1) % focusableElements.length;
    }
    updateFocus();
    return;
  } else if (key.name === "escape") {
    if (onReturnToWelcome) {
      onReturnToWelcome();
    }
    return;
  }
}

export function chat(
  rendererInstance: CliRenderer,
  returnToWelcomeCallback?: () => void
): void {
  onReturnToWelcome = returnToWelcomeCallback || null;
  createLayoutElements(rendererInstance);
  if (!chatKeyHandlerBound) {
    getKeyHandler().on("keypress", handleKeyPress);
    chatKeyHandlerBound = true;
  }
  updateDisplay();
}

export function destroyChat(rendererInstance: CliRenderer): void {
  if (chatKeyHandlerBound) {
    try {
      getKeyHandler().off("keypress", handleKeyPress);
    } catch {}
    chatKeyHandlerBound = false;
  }

  try {
    if (headerBox) {
      rendererInstance.root.remove(headerBox.id);
      headerBox = null;
    }
    if (header) {
      header = null;
    }
    if (userInfoBox) {
      rendererInstance.root.remove(userInfoBox.id);
      userInfoBox = null;
    }
    if (userInfo) {
      userInfo = null;
    }
    if (selectContainerBox) {
      rendererInstance.root.remove(selectContainerBox.id);
      selectContainerBox = null;
    }
    if (selectContainer) {
      selectContainer = null;
    }
    if (chatSelectBox) {
      rendererInstance.root.remove(chatSelectBox.id);
      chatSelectBox = null;
    }
    if (chatSelect) {
      chatSelect = null;
    }
    if (inputContainerBox) {
      rendererInstance.root.remove(inputContainerBox.id);
      inputContainerBox = null;
    }
    if (inputContainer) {
      inputContainer = null;
    }
    if (textInputBox) {
      rendererInstance.root.remove(textInputBox.id);
      textInputBox = null;
    }
    if (textInput) {
      textInput = null;
    }
    if (footerBox) {
      rendererInstance.root.remove(footerBox.id);
      footerBox = null;
    }
    if (footer) {
      footer = null;
    }
  } catch {}

  focusableElements.length = 0;
  focusableBoxes.length = 0;
}
