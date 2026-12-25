import browser from "webextension-polyfill";
import { WebExtensionBlocker } from "@ghostery/adblocker-webextension";

const STORAGE_KEY = "keugames-adblocker-enabled";

async function start() {
  const state = await browser.storage.local.get(STORAGE_KEY);
  if (state[STORAGE_KEY] === false) return;

  const blocker = await WebExtensionBlocker.fromPrebuiltAdsAndTracking(fetch);
  blocker.enableBlockingInBrowser(browser);
  await browser.storage.local.set({ [STORAGE_KEY]: true });
}

start().catch((error) => {
  console.error("[KeuGames AdBlock] Não foi possível iniciar o bloqueador:", error);
});
