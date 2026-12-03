"use strict";

const form = document.querySelector("#unlock");
const input = document.querySelector("#password");
const unlockButton = document.querySelector("#unlock-button");
const homeLink = document.querySelector("#home-link");
const gate = document.querySelector("#gate");
const retreat = document.querySelector("#retreat");
const notice = document.querySelector("#notice");
const photoURLs = [];
let unlocking = false;
let attempt = 0;

function rememberedKey(key) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("maine-branch-invitation", 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore("keys");
    opening.onerror = () => reject(opening.error);
    opening.onblocked = () => reject(new Error("Invitation storage is unavailable."));
    opening.onsuccess = () => {
      const database = opening.result;
      try {
        const transaction = database.transaction("keys", key ? "readwrite" : "readonly");
        const store = transaction.objectStore("keys");
        const request = key ? store.put(key, "invitation") : store.get("invitation");
        transaction.oncomplete = () => {
          database.close();
          resolve(request.result);
        };
        transaction.onabort = () => {
          database.close();
          reject(transaction.error);
        };
      } catch (error) {
        database.close();
        reject(error);
      }
    };
  });
}

function clearRetreat() {
  retreat.replaceChildren();
  photoURLs.forEach(url => URL.revokeObjectURL(url));
  photoURLs.length = 0;
}

function openRetreat(content) {
  const template = document.createElement("template");
  template.innerHTML = content.html;
  for (const caption of template.content.querySelectorAll("figcaption")) {
    if (caption.textContent.trim().toLowerCase() === "illustrative image") caption.remove();
  }
  for (const photo of template.content.querySelectorAll("img")) {
    const image = content.images[photo.getAttribute("src")];
    if (!image) throw new Error("Missing invitation photo.");
    const blob = new Blob([retreatCrypto.decodeBase64(image.data)], { type: image.type });
    const url = URL.createObjectURL(blob);
    photoURLs.push(url);
    photo.src = url;
  }

  retreat.replaceChildren(template.content);
  mountInquiryForm(retreat.querySelector(".invite-footer .frame") ?? retreat);
  retreat.hidden = false;
  gate.hidden = true;
  homeLink.hidden = true;
  document.title = "The Barn | Maine Branch";
  window.scrollTo(0, 0);
  retreat.querySelector("h1")?.focus({ preventScroll: true });
}

function closeRetreat() {
  attempt += 1;
  unlocking = false;
  unlockButton.disabled = false;
  input.value = "";
  notice.textContent = "";
  clearRetreat();
  retreat.hidden = true;
  gate.hidden = false;
  homeLink.hidden = false;
  document.title = "Barn Details | Maine Branch";
}

async function openRememberedRetreat() {
  const currentAttempt = attempt;
  try {
    const key = await rememberedKey();
    if (!key || attempt !== currentAttempt) return;
    const content = await retreatCrypto.unsealWithKey(window.retreatData, key);
    if (attempt === currentAttempt) openRetreat(content);
  } catch {
    // The password form stays available if storage fails or the password changes.
    if (attempt === currentAttempt) clearRetreat();
  }
}

if (!globalThis.crypto?.subtle) {
  notice.textContent = "Open this page over HTTPS or preview it on localhost.";
} else if (!window.retreatData) {
  notice.textContent = "The invitation page is unavailable right now. Try reloading.";
} else {
  form.hidden = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (unlocking) return;
    unlocking = true;
    const currentAttempt = ++attempt;
    unlockButton.disabled = true;
    notice.textContent = "";

    try {
      const key = await retreatCrypto.importPassword(input.value);
      const content = await retreatCrypto.unsealWithKey(window.retreatData, key);
      if (attempt !== currentAttempt) return;
      openRetreat(content);
      input.value = "";
      rememberedKey(key).catch(() => {});
    } catch (error) {
      if (attempt !== currentAttempt) return;
      clearRetreat();
      notice.textContent = error.name === "OperationError"
        ? "That password didn’t match. Try again."
        : "The invitation page couldn’t open. Try reloading.";
      input.focus();
      input.select();
    } finally {
      if (attempt === currentAttempt) {
        unlocking = false;
        unlockButton.disabled = false;
      }
    }
  });

  window.addEventListener("pagehide", closeRetreat);
  window.addEventListener("pageshow", event => {
    if (event.persisted) openRememberedRetreat();
  });
  openRememberedRetreat();
}
