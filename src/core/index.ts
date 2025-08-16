import { createCliRenderer } from "@opentui/core";
import { chat } from "./chat";
async function run(): Promise<void> {
  const renderer = await createCliRenderer({
    exitOnCtrlC: true,
  });

  renderer.start();

  chat(renderer);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
