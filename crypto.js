"use strict";

const retreatCrypto = (() => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const rounds = 600_000;

  function encodeBase64(bytes) {
    const chunks = [];
    for (let start = 0; start < bytes.length; start += 16_384) {
      chunks.push(String.fromCharCode(...bytes.subarray(start, start + 16_384)));
    }
    return btoa(chunks.join(""));
  }

  function decodeBase64(value) {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
  }

  function importPassword(password) {
    return crypto.subtle.importKey(
      "raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]
    );
  }

  function deriveKey(material, salt, usage) {
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations: rounds },
      material, { name: "AES-GCM", length: 256 }, false, [usage]
    );
  }

  async function seal(content, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const material = await importPassword(password);
    const key = await deriveKey(material, salt, "encrypt");
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(content))
    );
    return {
      version: 1,
      salt: encodeBase64(salt),
      iv: encodeBase64(iv),
      data: encodeBase64(new Uint8Array(data))
    };
  }

  async function unsealWithKey(bundle, material) {
    if (bundle.version !== 1) throw new Error("Unsupported invitation file.");
    const salt = decodeBase64(bundle.salt);
    const iv = decodeBase64(bundle.iv);
    const key = await deriveKey(material, salt, "decrypt");
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv }, key, decodeBase64(bundle.data)
    );
    return JSON.parse(decoder.decode(plain));
  }

  async function unseal(bundle, password) {
    return unsealWithKey(bundle, await importPassword(password));
  }

  return { seal, unseal, importPassword, unsealWithKey, encodeBase64, decodeBase64 };
})();
