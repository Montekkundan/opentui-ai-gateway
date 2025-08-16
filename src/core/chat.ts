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

let renderer: CliRenderer | null = null;
let header: TextRenderable | null = null;
let headerBox: BoxRenderable | null = null;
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
  renderer.setBackgroundColor("#001122");

  headerBox = new BoxRenderable("header-box", {
    zIndex: 0,
    width: "auto",
    height: 3,
    backgroundColor: "#3b82f6",
    borderStyle: "single",
    borderColor: "#2563eb",
    flexGrow: 0,
    flexShrink: 0,
  });

  header = new TextRenderable("header", {
    content: "INPUT & SELECT LAYOUT DEMO",
    fg: "#ffffff",
    bg: "transparent",
    zIndex: 1,
    flexGrow: 1,
    flexShrink: 1,
  });

  headerBox.add(header);

  selectContainerBox = new BoxRenderable("select-container-box", {
    zIndex: 0,
    width: "auto",
    height: "auto",
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 10,
    backgroundColor: "#1e293b",
    borderStyle: "single",
    borderColor: "#475569",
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
    borderColor: "#475569",
    focusedBorderColor: "#3b82f6",
    title: "Chat Selection",
    titleAlignment: "center",
    flexGrow: 1,
    flexShrink: 1,
    backgroundColor: "transparent",
  });

  chatSelect = new SelectRenderable("chat-select", {
    zIndex: 1,
    width: "auto",
    height: "auto",
    minHeight: 6,
    options: colorOptions,
    backgroundColor: "#1e293b",
    focusedBackgroundColor: "#2d3748",
    textColor: "#e2e8f0",
    focusedTextColor: "#f7fafc",
    selectedBackgroundColor: "#3b82f6",
    selectedTextColor: "#ffffff",
    descriptionColor: "#94a3b8",
    selectedDescriptionColor: "#cbd5e1",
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
    backgroundColor: "#0f172a",
    borderStyle: "single",
    borderColor: "#334155",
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
    fg: "#f1f5f9",
    bg: "#0f172a",
    zIndex: 0,
    flexGrow: 0,
    flexShrink: 0,
  });

  textInputBox = new BoxRenderable("text-input-box", {
    zIndex: 0,
    width: "auto",
    height: 3,
    borderStyle: "single",
    borderColor: "#475569",
    focusedBorderColor: "#eab308",
    flexGrow: 0,
    flexShrink: 0,
    marginTop: 1,
    backgroundColor: "transparent",
  });

  textInput = new InputRenderable("text-input", {
    zIndex: 1,
    width: "auto",
    height: 1,
    placeholder: "Type something here...",
    backgroundColor: "#1e293b",
    focusedBackgroundColor: "#334155",
    textColor: "#f1f5f9",
    focusedTextColor: "#ffffff",
    placeholderColor: "#64748b",
    cursorColor: "#f1f5f9",
    maxLength: 100,
    flexGrow: 1,
    flexShrink: 1,
  });

  textInputBox.add(textInput);

  footerBox = new BoxRenderable("footer-box", {
    zIndex: 0,
    width: "auto",
    height: 3,
    backgroundColor: "#1e40af",
    borderStyle: "single",
    borderColor: "#1d4ed8",
    flexGrow: 0,
    flexShrink: 0,
  });

  footer = new TextRenderable("footer", {
    content:
      "TAB: focus next | SHIFT+TAB: focus prev | ARROWS/JK: navigate | ESC: quit",
    fg: "#dbeafe",
    bg: "transparent",
    zIndex: 1,
    flexGrow: 1,
    flexShrink: 1,
  });

  footerBox.add(footer);

  selectContainer.add(chatSelectBox);
  inputContainer.add(inputLabel);
  inputContainer.add(textInputBox);

  renderer.root.add(headerBox);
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
  }
}

export function chat(rendererInstance: CliRenderer): void {
  createLayoutElements(rendererInstance);
  getKeyHandler().on("keypress", handleKeyPress);
  updateDisplay();
}
