(function(){// src/preload/encryption.ts
function base64ToUint8Array(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0;i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
function uint8ArrayToBase64(uint8Array) {
  let binary = "";
  for (let i = 0;i < uint8Array.length; i += 32768) {
    binary += String.fromCharCode(...uint8Array.subarray(i, i + 32768));
  }
  return btoa(binary);
}
function toArrayBuffer(bytes) {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}
async function generateKeyFromBytes(rawKey) {
  return await window.crypto.subtle.importKey("raw", toArrayBuffer(rawKey), { name: "AES-GCM" }, true, ["encrypt", "decrypt"]);
}
async function initEncryption() {
  const secretKey = await generateKeyFromBytes(new Uint8Array(window.__electrobunSecretKeyBytes));
  const encryptString = async (plaintext) => {
    const encoder = new TextEncoder;
    const encodedText = encoder.encode(plaintext);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const encryptedBuffer = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, secretKey, toArrayBuffer(encodedText));
    const encryptedData = new Uint8Array(encryptedBuffer.slice(0, -16));
    const tag = new Uint8Array(encryptedBuffer.slice(-16));
    return {
      encryptedData: uint8ArrayToBase64(encryptedData),
      iv: uint8ArrayToBase64(iv),
      tag: uint8ArrayToBase64(tag)
    };
  };
  const decryptString = async (encryptedDataB64, ivB64, tagB64) => {
    const encryptedData = base64ToUint8Array(encryptedDataB64);
    const iv = base64ToUint8Array(ivB64);
    const tag = base64ToUint8Array(tagB64);
    const combinedData = new Uint8Array(encryptedData.length + tag.length);
    combinedData.set(encryptedData);
    combinedData.set(tag, encryptedData.length);
    const decryptedBuffer = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, secretKey, toArrayBuffer(combinedData));
    const decoder = new TextDecoder;
    return decoder.decode(decryptedBuffer);
  };
  window.__electrobun_encrypt = encryptString;
  window.__electrobun_decrypt = decryptString;
}

// src/preload/internalRpc.ts
var pendingRequests = {};
var requestId = 0;
var isProcessingQueue = false;
var sendQueue = [];
function processQueue() {
  if (isProcessingQueue) {
    setTimeout(processQueue);
    return;
  }
  if (sendQueue.length === 0)
    return;
  isProcessingQueue = true;
  const batch = JSON.stringify(sendQueue);
  sendQueue.length = 0;
  window.__electrobunInternalBridge?.postMessage(batch);
  setTimeout(() => {
    isProcessingQueue = false;
  }, 2);
}
function send(type, payload) {
  sendQueue.push(JSON.stringify({ type: "message", id: type, payload }));
  processQueue();
}
function request(type, payload) {
  return new Promise((resolve, reject) => {
    const id = `req_${++requestId}_${Date.now()}`;
    pendingRequests[id] = { resolve, reject };
    sendQueue.push(JSON.stringify({
      type: "request",
      method: type,
      id,
      params: payload,
      hostWebviewId: window.__electrobunWebviewId
    }));
    processQueue();
    setTimeout(() => {
      if (pendingRequests[id]) {
        delete pendingRequests[id];
        reject(new Error(`Request timeout: ${type}`));
      }
    }, 1e4);
  });
}
function handleResponse(msg) {
  if (msg && msg.type === "response" && msg.id) {
    const pending = pendingRequests[msg.id];
    if (pending) {
      delete pendingRequests[msg.id];
      if (msg.success)
        pending.resolve(msg.payload);
      else
        pending.reject(msg.payload);
    }
  }
}

// src/preload/dragRegions.ts
var DRAG_CLASS = "electrobun-webkit-app-region-drag";
var NO_DRAG_CLASS = "electrobun-webkit-app-region-no-drag";
var MIRRORED_PROPERTY = "--electrobun-app-region";
var MIRROR_ATTRIBUTE = "data-electrobun-app-region-mirror";
var APP_REGION_PROPERTIES = [
  MIRRORED_PROPERTY,
  "-webkit-app-region",
  "app-region",
  "window-drag"
];
var DRAG_REGION_COMPATIBILITY_CSS = `
.electrobun-webkit-app-region-drag {
	-webkit-app-region: drag;
	app-region: drag;
}
.electrobun-webkit-app-region-no-drag {
	-webkit-app-region: no-drag;
	app-region: no-drag;
}
`;
var processedSourceSignatures = new WeakMap;
var stylesheetMirrors = new Map;
var pendingLinkSignatures = new WeakMap;
var stylesheetMirroringInitialized = false;
function normalizedRegion(value) {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "drag" || normalized === "no-drag")
    return normalized;
  return null;
}
function previousSignificantCharacter(source, offset) {
  let index = offset - 1;
  while (index >= 0) {
    while (index >= 0 && /\s/.test(source[index] ?? ""))
      index--;
    if (index >= 1 && source[index] === "/" && source[index - 1] === "*") {
      const commentStart = source.lastIndexOf("/*", index - 1);
      if (commentStart < 0)
        return "";
      index = commentStart - 1;
      continue;
    }
    return source[index] ?? "";
  }
  return "";
}
function isIdentifierCharacter(character) {
  return !!character && /[a-zA-Z0-9_-]/.test(character);
}
function rewriteAppRegionDeclarations(source) {
  const propertyNames = ["-webkit-app-region", "window-drag", "app-region"];
  let output = "";
  let cursor = 0;
  let index = 0;
  while (index < source.length) {
    if (source[index] === "/" && source[index + 1] === "*") {
      const commentEnd = source.indexOf("*/", index + 2);
      index = commentEnd < 0 ? source.length : commentEnd + 2;
      continue;
    }
    if (source[index] === '"' || source[index] === "'") {
      const quote = source[index];
      index++;
      while (index < source.length) {
        if (source[index] === "\\") {
          index += 2;
          continue;
        }
        if (source[index] === quote) {
          index++;
          break;
        }
        index++;
      }
      continue;
    }
    let matchedProperty;
    for (const propertyName of propertyNames) {
      if (source.slice(index, index + propertyName.length).toLowerCase() === propertyName && !isIdentifierCharacter(source[index - 1]) && !isIdentifierCharacter(source[index + propertyName.length])) {
        matchedProperty = propertyName;
        break;
      }
    }
    if (matchedProperty) {
      let colonOffset = index + matchedProperty.length;
      while (/\s/.test(source[colonOffset] ?? ""))
        colonOffset++;
      const previous = previousSignificantCharacter(source, index);
      if (source[colonOffset] === ":" && (previous === "{" || previous === ";")) {
        output += source.slice(cursor, index) + MIRRORED_PROPERTY;
        index += matchedProperty.length;
        cursor = index;
        continue;
      }
    }
    index++;
  }
  return output + source.slice(cursor);
}
function nestedRuleContainer(rule) {
  const candidate = rule;
  if (candidate.cssRules && typeof candidate.deleteRule === "function") {
    return candidate;
  }
  return null;
}
function pruneToAppRegionRules(container) {
  let hasAppRegionRule = false;
  for (let index = container.cssRules.length - 1;index >= 0; index--) {
    const rule = container.cssRules[index];
    if (!rule)
      continue;
    const style = rule.style;
    let hasAppRegionDeclaration = false;
    if (style && typeof style.getPropertyValue === "function") {
      for (let propertyIndex = style.length - 1;propertyIndex >= 0; propertyIndex--) {
        const propertyName = style.item(propertyIndex);
        if (propertyName === MIRRORED_PROPERTY) {
          hasAppRegionDeclaration = true;
        } else {
          style.removeProperty(propertyName);
        }
      }
    }
    const nested = nestedRuleContainer(rule);
    const hasNestedAppRegionRule = nested ? pruneToAppRegionRules(nested) : false;
    if (!hasAppRegionDeclaration && !hasNestedAppRegionRule) {
      container.deleteRule(index);
      continue;
    }
    hasAppRegionRule = true;
  }
  return hasAppRegionRule;
}
function serializeRules(rules) {
  let cssText = "";
  for (let index = 0;index < rules.length; index++) {
    const rule = rules[index];
    if (rule)
      cssText += `${rule.cssText}
`;
  }
  return cssText;
}
function removeStylesheetMirror(source) {
  stylesheetMirrors.get(source)?.remove();
  stylesheetMirrors.delete(source);
}
function installStylesheetMirror(source, cssText, signature) {
  if (processedSourceSignatures.get(source) === signature)
    return;
  processedSourceSignatures.set(source, signature);
  removeStylesheetMirror(source);
  const mirroredCss = rewriteAppRegionDeclarations(cssText);
  if (mirroredCss === cssText || !source.parentNode)
    return;
  const mirror = source.ownerDocument.createElement("style");
  mirror.setAttribute(MIRROR_ATTRIBUTE, "");
  mirror.media = "not all";
  if (source.nonce)
    mirror.nonce = source.nonce;
  mirror.textContent = mirroredCss;
  source.parentNode.insertBefore(mirror, source.nextSibling);
  let sheet = mirror.sheet;
  if (!sheet || !pruneToAppRegionRules(sheet)) {
    mirror.remove();
    return;
  }
  mirror.textContent = serializeRules(sheet.cssRules);
  sheet = mirror.sheet;
  if (!sheet) {
    mirror.remove();
    return;
  }
  mirror.media = source.media;
  if (source.sheet?.disabled)
    sheet.disabled = true;
  stylesheetMirrors.set(source, mirror);
}
function isMirroredStyle(element) {
  return element.tagName === "STYLE" && element.hasAttribute(MIRROR_ATTRIBUTE);
}
function isStylesheetSource(element) {
  if (element.tagName === "STYLE")
    return !isMirroredStyle(element);
  return element.tagName === "LINK" && element.relList.contains("stylesheet");
}
function nodeContainsStylesheetSource(node) {
  const element = node;
  if (typeof element.matches !== "function")
    return false;
  return isStylesheetSource(element) || !!element.querySelector("style:not([data-electrobun-app-region-mirror]), link[rel~='stylesheet']");
}
function mutationsAffectStylesheets(mutations) {
  for (const mutation of mutations) {
    if (mutation.type === "attributes") {
      const element = mutation.target;
      if (element.tagName === "LINK" || isStylesheetSource(element))
        return true;
      continue;
    }
    if (mutation.type === "characterData") {
      const parent = mutation.target.parentElement;
      if (parent && isStylesheetSource(parent))
        return true;
      continue;
    }
    const target = mutation.target;
    if (typeof target.matches === "function" && isStylesheetSource(target)) {
      return true;
    }
    for (let index = 0;index < mutation.addedNodes.length; index++) {
      const node = mutation.addedNodes[index];
      if (node && nodeContainsStylesheetSource(node))
        return true;
    }
    for (let index = 0;index < mutation.removedNodes.length; index++) {
      const node = mutation.removedNodes[index];
      if (node && nodeContainsStylesheetSource(node))
        return true;
    }
  }
  return false;
}
function processStyleElement(style) {
  if (isMirroredStyle(style))
    return;
  const cssText = style.textContent ?? "";
  installStylesheetMirror(style, cssText, `${style.media}
${cssText}`);
}
function processLinkElement(link) {
  if (!link.relList.contains("stylesheet") || !link.href) {
    removeStylesheetMirror(link);
    return;
  }
  const signature = `${link.media}
${link.href}`;
  if (processedSourceSignatures.get(link) === signature || pendingLinkSignatures.get(link) === signature) {
    return;
  }
  pendingLinkSignatures.set(link, signature);
  fetch(link.href, { credentials: "same-origin" }).then((response) => {
    if (!response.ok)
      throw new Error(`HTTP ${response.status}`);
    return response.text();
  }).then((cssText) => {
    if (link.isConnected && `${link.media}
${link.href}` === signature) {
      installStylesheetMirror(link, cssText, signature);
    }
  }).catch(() => {}).finally(() => {
    if (pendingLinkSignatures.get(link) === signature) {
      pendingLinkSignatures.delete(link);
    }
  });
}
function scanStylesheetSources() {
  document.querySelectorAll("style, link[rel~='stylesheet']").forEach((element) => {
    if (element.tagName === "STYLE") {
      processStyleElement(element);
    } else {
      processLinkElement(element);
    }
  });
  for (const [source, mirror] of stylesheetMirrors) {
    if (!source.isConnected) {
      mirror.remove();
      stylesheetMirrors.delete(source);
    }
  }
}
function initStylesheetMirroring() {
  if (stylesheetMirroringInitialized)
    return;
  stylesheetMirroringInitialized = true;
  let scanScheduled = false;
  const scheduleScan = () => {
    if (scanScheduled)
      return;
    scanScheduled = true;
    queueMicrotask(() => {
      scanScheduled = false;
      scanStylesheetSources();
    });
  };
  new MutationObserver((mutations) => {
    if (mutationsAffectStylesheets(mutations))
      scheduleScan();
  }).observe(document, {
    attributes: true,
    attributeFilter: ["href", "media", "rel"],
    characterData: true,
    childList: true,
    subtree: true
  });
  document.addEventListener("DOMContentLoaded", scheduleScan, { once: true });
  scheduleScan();
}
function installCompatibilityStyles() {
  if (document.querySelector("style[data-electrobun-drag-region-compat]"))
    return;
  const style = document.createElement("style");
  style.setAttribute("data-electrobun-drag-region-compat", "");
  style.textContent = DRAG_REGION_COMPATIBILITY_CSS;
  const install = () => {
    if (!document.head || style.isConnected)
      return;
    document.head.insertBefore(style, document.head.firstChild);
  };
  if (document.head)
    install();
  else
    document.addEventListener("DOMContentLoaded", install, { once: true });
}
function inlineRegion(element) {
  const style = element.getAttribute?.("style");
  if (!style)
    return null;
  const match = style.match(/(?:^|;)\s*(?:-webkit-app-region|app-region|window-drag)\s*:\s*(no-drag|drag)\b/i);
  return normalizedRegion(match?.[1]);
}
function computedRegion(element, readComputedStyle) {
  try {
    const style = readComputedStyle(element);
    for (const propertyName of APP_REGION_PROPERTIES) {
      const region = normalizedRegion(style.getPropertyValue(propertyName));
      if (region)
        return region;
    }
  } catch {}
  return null;
}
function eventTargetElement(target) {
  if (!target || typeof target.getAttribute !== "function") {
    return target?.parentElement ?? null;
  }
  return target;
}
function isAppRegionDragTarget(target, readComputedStyle = (element) => window.getComputedStyle(element)) {
  let element = eventTargetElement(target);
  let foundDragRegion = false;
  while (element) {
    if (element.classList?.contains(NO_DRAG_CLASS))
      return false;
    if (element.classList?.contains(DRAG_CLASS))
      foundDragRegion = true;
    const region = inlineRegion(element) ?? computedRegion(element, readComputedStyle);
    if (region === "no-drag")
      return false;
    if (region === "drag")
      foundDragRegion = true;
    element = element.parentElement;
  }
  return foundDragRegion;
}
function registerDragRegionListeners(targetDocument, getWindowId, sendMessage = send, readComputedStyle = (element) => window.getComputedStyle(element)) {
  let moving = false;
  targetDocument.addEventListener("mousedown", (event) => {
    moving = false;
    if (event.button === 0 && isAppRegionDragTarget(event.target, readComputedStyle)) {
      moving = true;
      const clock = targetDocument.defaultView?.performance ?? globalThis.performance;
      const mouseDownTimestamp = clock.timeOrigin + event.timeStamp;
      const clickCount = event.detail;
      const hasGesture = Number.isFinite(mouseDownTimestamp) && mouseDownTimestamp > 0 && Number.isFinite(event.timeStamp) && event.timeStamp >= 0 && Number.isInteger(clickCount) && clickCount > 0 && clickCount <= 4294967295;
      sendMessage("startWindowMove", {
        id: getWindowId(),
        ...hasGesture ? { mouseDownTimestamp, clickCount } : {}
      });
    }
  });
  const stopMoving = () => {
    if (moving) {
      moving = false;
      sendMessage("stopWindowMove", { id: getWindowId() });
    }
  };
  targetDocument.addEventListener("mouseup", (event) => {
    if (event.button === 0)
      stopMoving();
  });
  targetDocument.defaultView?.addEventListener("blur", stopMoving);
}
function initDragRegions() {
  installCompatibilityStyles();
  initStylesheetMirroring();
  registerDragRegionListeners(document, () => window.__electrobunWindowId);
}

// src/preload/externalDropFocus.ts
function initExternalDropFocusRestoration(targetWindow = window, platform = window.__electrobunPlatform, requestFocus = request, schedule = (callback) => setTimeout(callback)) {
  if (platform !== "windows")
    return;
  targetWindow.addEventListener("drop", (event) => {
    const types = Array.from(event.dataTransfer?.types ?? []);
    if (!types.includes("Files"))
      return;
    const previouslyFocusedElement = targetWindow.document.activeElement;
    schedule(() => {
      requestFocus("restoreWindowFocusAfterExternalDrop", {
        windowId: targetWindow.__electrobunWindowId
      }).catch(() => {
        return;
      }).then(() => {
        targetWindow.focus();
        if (previouslyFocusedElement && "focus" in previouslyFocusedElement && typeof previouslyFocusedElement.focus === "function") {
          previouslyFocusedElement.focus();
        }
      });
    });
  }, true);
}

// src/preload/overlayClip.ts
function overlayParent(element) {
  const slot = element.assignedSlot;
  if (slot)
    return slot;
  if (element.parentElement)
    return element.parentElement;
  const root = element.getRootNode?.();
  return root && "host" in root ? root.host : null;
}
function intersection(a, b) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - x),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - y)
  };
}
function positionedContainingBlock(element, style) {
  if (style.position === "absolute")
    return element.offsetParent;
  if (style.position !== "fixed")
    return;
  for (let parent = overlayParent(element);parent; parent = overlayParent(parent)) {
    const parentStyle = window.getComputedStyle(parent);
    if (parentStyle.transform && parentStyle.transform !== "none" || parentStyle.perspective && parentStyle.perspective !== "none" || parentStyle.filter && parentStyle.filter !== "none" || /(^|\s)(paint|layout|strict|content)(\s|$)/.test(parentStyle.contain) || /(^|[,\s])(transform|perspective|filter)([,\s]|$)/.test(parentStyle.willChange))
      return parent;
  }
  return null;
}
function overlayClipMasks(element, frame, masks) {
  const bounds = { x: 0, y: 0, width: frame.width, height: frame.height };
  let visible = bounds;
  const clip = (rect) => {
    visible = intersection(visible, rect);
  };
  if (Number.isFinite(window.innerWidth) && Number.isFinite(window.innerHeight)) {
    clip({
      x: -frame.x,
      y: -frame.y,
      width: element.ownerDocument?.documentElement.clientWidth ?? window.innerWidth,
      height: element.ownerDocument?.documentElement.clientHeight ?? window.innerHeight
    });
  }
  if (typeof window.getComputedStyle === "function") {
    let containingBlock = positionedContainingBlock(element, window.getComputedStyle(element));
    for (let parent = overlayParent(element);parent; parent = overlayParent(parent)) {
      if (containingBlock === null)
        break;
      if (containingBlock && parent !== containingBlock)
        continue;
      containingBlock = undefined;
      const style = window.getComputedStyle(parent);
      if (style.display === "contents" || style.display === "inline")
        continue;
      const paintContainment = /(^|\s)(paint|strict|content)(\s|$)/.test(style.contain);
      const document2 = element.ownerDocument;
      const rootStyle = parent === document2?.body ? window.getComputedStyle(document2.documentElement) : undefined;
      const viewportOverflow = parent === document2?.documentElement || parent === document2?.body && rootStyle?.overflowX === "visible" && rootStyle?.overflowY === "visible";
      const clipsX = paintContainment || !viewportOverflow && /^(hidden|clip|auto|scroll)$/.test(style.overflowX);
      const clipsY = paintContainment || !viewportOverflow && /^(hidden|clip|auto|scroll)$/.test(style.overflowY);
      containingBlock = positionedContainingBlock(parent, style);
      if (!clipsX && !clipsY)
        continue;
      const rect = parent.getBoundingClientRect();
      const htmlParent = parent;
      const scaleX = htmlParent.offsetWidth > 0 ? rect.width / htmlParent.offsetWidth : 1;
      const scaleY = htmlParent.offsetHeight > 0 ? rect.height / htmlParent.offsetHeight : 1;
      clip({
        x: clipsX ? rect.x + parent.clientLeft * scaleX - frame.x : visible.x,
        y: clipsY ? rect.y + parent.clientTop * scaleY - frame.y : visible.y,
        width: clipsX ? parent.clientWidth * scaleX : visible.width,
        height: clipsY ? parent.clientHeight * scaleY : visible.height
      });
    }
  }
  if (visible.width <= 0 || visible.height <= 0)
    return [bounds];
  if (visible.x === 0 && visible.y === 0 && visible.width === bounds.width && visible.height === bounds.height) {
    return masks;
  }
  const clippedMasks = masks.map((mask) => intersection(mask, visible)).filter((mask) => mask.width > 0 && mask.height > 0);
  const right = visible.x + visible.width;
  const bottom = visible.y + visible.height;
  if (visible.y > 0)
    clippedMasks.push({ x: 0, y: 0, width: bounds.width, height: visible.y });
  if (bottom < bounds.height)
    clippedMasks.push({ x: 0, y: bottom, width: bounds.width, height: bounds.height - bottom });
  if (visible.x > 0)
    clippedMasks.push({ x: 0, y: visible.y, width: visible.x, height: visible.height });
  if (right < bounds.width)
    clippedMasks.push({ x: right, y: visible.y, width: bounds.width - right, height: visible.height });
  return clippedMasks;
}

// src/preload/overlaySync.ts
class OverlaySyncController {
  element;
  options;
  lastRect = { x: 0, y: 0, width: 0, height: 0 };
  lastMasksJson = "[]";
  resizeObserver = null;
  intersectionObserver = null;
  mutationObserver = null;
  layoutAncestors = [];
  positionLoop = null;
  activityHandler = null;
  burstUntil = 0;
  running = false;
  constructor(element, options) {
    this.element = element;
    this.options = {
      onSync: options.onSync,
      getMasks: options.getMasks ?? (() => []),
      burstIntervalMs: options.burstIntervalMs ?? 50,
      baseIntervalMs: options.baseIntervalMs ?? 1000,
      burstDurationMs: options.burstDurationMs ?? 500
    };
  }
  start() {
    if (this.running)
      return;
    this.running = true;
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.running)
        return;
      this.sync();
      this.scheduleNext();
    });
    if (typeof IntersectionObserver !== "undefined") {
      this.intersectionObserver = new IntersectionObserver(() => {
        if (this.running)
          this.forceSync();
      });
      this.intersectionObserver.observe(this.element);
    }
    if (typeof MutationObserver !== "undefined") {
      this.mutationObserver = new MutationObserver(() => {
        if (!this.running)
          return;
        this.observeLayoutAncestors();
        this.forceSync();
      });
    }
    this.observeLayoutAncestors();
    this.activityHandler = () => this.forceSync();
    window.addEventListener("resize", this.activityHandler);
    window.addEventListener("scroll", this.activityHandler, true);
    window.addEventListener("transitionrun", this.activityHandler, true);
    window.addEventListener("animationstart", this.activityHandler, true);
    this.scheduleNext();
  }
  stop() {
    this.running = false;
    if (this.resizeObserver)
      this.resizeObserver.disconnect();
    if (this.intersectionObserver)
      this.intersectionObserver.disconnect();
    if (this.mutationObserver)
      this.mutationObserver.disconnect();
    if (this.positionLoop !== null)
      clearTimeout(this.positionLoop);
    if (this.activityHandler) {
      window.removeEventListener("resize", this.activityHandler);
      window.removeEventListener("scroll", this.activityHandler, true);
      window.removeEventListener("transitionrun", this.activityHandler, true);
      window.removeEventListener("animationstart", this.activityHandler, true);
    }
    this.resizeObserver = null;
    this.intersectionObserver = null;
    this.mutationObserver = null;
    this.layoutAncestors = [];
    this.positionLoop = null;
    this.activityHandler = null;
  }
  forceSync() {
    this.sync(true);
    this.scheduleNext();
  }
  observeLayoutAncestors() {
    const ancestors = [];
    for (let current = this.element;current; current = overlayParent(current)) {
      ancestors.push(current);
    }
    if (ancestors.length === this.layoutAncestors.length && ancestors.every((ancestor, i) => ancestor === this.layoutAncestors[i]))
      return;
    this.mutationObserver?.disconnect();
    this.resizeObserver?.disconnect();
    this.layoutAncestors = ancestors;
    for (const ancestor of ancestors) {
      this.resizeObserver?.observe(ancestor);
      this.mutationObserver?.observe(ancestor, {
        attributes: true,
        attributeFilter: ["class", "style", "hidden", "slot", "name"],
        childList: true
      });
    }
  }
  scheduleNext() {
    if (!this.running)
      return;
    if (this.positionLoop !== null)
      clearTimeout(this.positionLoop);
    const interval = performance.now() < this.burstUntil ? this.options.burstIntervalMs : this.options.baseIntervalMs;
    this.positionLoop = setTimeout(() => {
      this.positionLoop = null;
      this.sync();
      this.scheduleNext();
    }, interval);
  }
  setLastRect(rect) {
    this.lastRect = rect;
  }
  sync(force = false) {
    const rect = this.element.getBoundingClientRect();
    const newRect = {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    };
    if (newRect.width === 0 && newRect.height === 0) {
      return;
    }
    const masksJson = JSON.stringify(overlayClipMasks(this.element, newRect, this.options.getMasks()));
    if (!force && newRect.x === this.lastRect.x && newRect.y === this.lastRect.y && newRect.width === this.lastRect.width && newRect.height === this.lastRect.height && masksJson === this.lastMasksJson) {
      return;
    }
    this.burstUntil = performance.now() + this.options.burstDurationMs;
    this.lastRect = newRect;
    this.lastMasksJson = masksJson;
    this.options.onSync(newRect, masksJson);
  }
}

// src/preload/webviewTagNavigation.ts
class WebviewTagNavigationQueue {
  pending = null;
  beginInitialization() {
    this.pending = null;
  }
  defer(navigation) {
    this.pending = navigation;
  }
  take() {
    const navigation = this.pending;
    this.pending = null;
    return navigation;
  }
}

// src/preload/webviewTag.ts
var webviewRegistry = {};

class ElectrobunWebviewTag extends HTMLElement {
  webviewId = null;
  maskSelectors = new Set;
  _sync = null;
  _navigationQueue = new WebviewTagNavigationQueue;
  _initializationStarted = false;
  transparent = false;
  passthroughEnabled = false;
  spellCheckEnabled = false;
  hidden = false;
  sandboxed = false;
  _eventListeners = {};
  static get observedAttributes() {
    return ["src", "html", "spellcheck"];
  }
  constructor() {
    super();
  }
  connectedCallback() {
    requestAnimationFrame(() => this.initWebview());
  }
  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue)
      return;
    if (name === "src" && newValue !== null) {
      this.navigate({ kind: "url", value: newValue });
    } else if (name === "html" && newValue !== null) {
      this.navigate({ kind: "html", value: newValue });
    } else if (name === "spellcheck" && this.webviewId !== null) {
      this.setSpellCheck(newValue !== null && newValue.toLowerCase() !== "false");
    }
  }
  disconnectedCallback() {
    if (this.webviewId !== null) {
      send("webviewTagRemove", { id: this.webviewId });
      delete webviewRegistry[this.webviewId];
    }
    if (this._sync)
      this._sync.stop();
  }
  getInitialNavigationRules() {
    const rawRules = this.getAttribute("navigation-rules");
    if (rawRules === null) {
      return null;
    }
    const trimmed = rawRules.trim();
    if (!trimmed) {
      return [];
    }
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed) || !parsed.every((rule) => typeof rule === "string")) {
        throw new Error("navigation-rules must be a JSON string array");
      }
      return parsed;
    } catch (error) {
      console.error("Invalid navigation-rules attribute:", error);
      return ["^*"];
    }
  }
  async initWebview() {
    this._initializationStarted = true;
    this._navigationQueue.beginInitialization();
    const rect = this.getBoundingClientRect();
    const initialRect = {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    };
    const url = this.getAttribute("src");
    const html = this.getAttribute("html");
    const preload = this.getAttribute("preload");
    const partition = this.getAttribute("partition");
    const renderer = this.getAttribute("renderer") || "native";
    const masks = this.getAttribute("masks");
    const navigationRules = this.getInitialNavigationRules();
    const sandbox = this.hasAttribute("sandbox");
    this.sandboxed = sandbox;
    const transparent = this.hasAttribute("transparent");
    const passthrough = this.hasAttribute("passthrough");
    const spellCheckAttribute = this.getAttribute("spellcheck");
    const spellCheck = spellCheckAttribute !== null && spellCheckAttribute.toLowerCase() !== "false";
    this.transparent = transparent;
    this.passthroughEnabled = passthrough;
    this.spellCheckEnabled = spellCheck;
    if (transparent)
      this.style.opacity = "0";
    if (passthrough)
      this.style.pointerEvents = "none";
    if (masks) {
      masks.split(",").forEach((s) => this.maskSelectors.add(s.trim()));
    }
    try {
      const webviewInitParams = {
        hostWebviewId: window.__electrobunWebviewId,
        windowId: window.__electrobunWindowId,
        renderer,
        url,
        html,
        preload,
        partition,
        frame: initialRect,
        sandbox,
        transparent,
        passthrough,
        spellCheck,
        ...navigationRules === null ? {} : { navigationRules }
      };
      const webviewId = await request("webviewTagInit", webviewInitParams);
      this.webviewId = webviewId;
      this.id = `electrobun-webview-${webviewId}`;
      webviewRegistry[webviewId] = this;
      const pendingNavigation = this._navigationQueue.take();
      if (pendingNavigation)
        this.navigate(pendingNavigation);
      this.setupObservers(initialRect);
      this.syncDimensions(true);
      requestAnimationFrame(() => {
        Object.values(webviewRegistry).forEach((webview) => {
          if (webview !== this && webview.webviewId !== null) {
            webview.syncDimensions(true);
          }
        });
      });
    } catch (err) {
      console.error("Failed to init webview:", err);
    }
  }
  setupObservers(initialRect) {
    const getMasks = () => {
      const rect = this.getBoundingClientRect();
      const masks = [];
      this.maskSelectors.forEach((selector) => {
        try {
          document.querySelectorAll(selector).forEach((el) => {
            const mr = el.getBoundingClientRect();
            masks.push({
              x: mr.x - rect.x,
              y: mr.y - rect.y,
              width: mr.width,
              height: mr.height
            });
          });
        } catch (_e) {}
      });
      return masks;
    };
    this._sync = new OverlaySyncController(this, {
      onSync: (rect, masksJson) => {
        if (this.webviewId === null)
          return;
        send("webviewTagResize", {
          id: this.webviewId,
          frame: rect,
          masks: masksJson
        });
      },
      getMasks
    });
    this._sync.setLastRect(initialRect);
    this._sync.start();
  }
  syncDimensions(force = false) {
    if (!this._sync)
      return;
    if (force) {
      this._sync.forceSync();
    }
  }
  navigate(navigation) {
    if (this.webviewId === null) {
      this._navigationQueue.defer(navigation);
      return;
    }
    if (navigation.kind === "url") {
      send("webviewTagUpdateSrc", {
        id: this.webviewId,
        url: navigation.value
      });
    } else {
      send("webviewTagUpdateHtml", {
        id: this.webviewId,
        html: navigation.value
      });
    }
  }
  loadURL(url) {
    if (this.getAttribute("src") === url) {
      this.navigate({ kind: "url", value: url });
    } else {
      this.setAttribute("src", url);
    }
  }
  loadHTML(html) {
    if (this.webviewId === null && !this._initializationStarted) {
      this.setAttribute("html", html);
      return;
    }
    this.navigate({ kind: "html", value: html });
  }
  reload() {
    if (this.webviewId !== null)
      send("webviewTagReload", { id: this.webviewId });
  }
  goBack() {
    if (this.webviewId !== null)
      send("webviewTagGoBack", { id: this.webviewId });
  }
  goForward() {
    if (this.webviewId !== null)
      send("webviewTagGoForward", { id: this.webviewId });
  }
  async canGoBack() {
    if (this.webviewId === null)
      return false;
    return await request("webviewTagCanGoBack", {
      id: this.webviewId
    });
  }
  async canGoForward() {
    if (this.webviewId === null)
      return false;
    return await request("webviewTagCanGoForward", {
      id: this.webviewId
    });
  }
  async setSpellCheck(enabled) {
    this.spellCheckEnabled = enabled;
    if (this.webviewId === null)
      return false;
    return await request("webviewTagSetSpellCheck", {
      id: this.webviewId,
      enabled
    });
  }
  toggleTransparent(value) {
    if (this.webviewId === null)
      return;
    this.transparent = value !== undefined ? value : !this.transparent;
    this.style.opacity = this.transparent ? "0" : "";
    send("webviewTagSetTransparent", {
      id: this.webviewId,
      transparent: this.transparent
    });
  }
  togglePassthrough(value) {
    if (this.webviewId === null)
      return;
    this.passthroughEnabled = value !== undefined ? value : !this.passthroughEnabled;
    this.style.pointerEvents = this.passthroughEnabled ? "none" : "";
    send("webviewTagSetPassthrough", {
      id: this.webviewId,
      enablePassthrough: this.passthroughEnabled
    });
  }
  toggleHidden(value) {
    if (this.webviewId === null)
      return;
    this.hidden = value !== undefined ? value : !this.hidden;
    send("webviewTagSetHidden", { id: this.webviewId, hidden: this.hidden });
  }
  addMaskSelector(selector) {
    this.maskSelectors.add(selector);
    this.syncDimensions(true);
  }
  removeMaskSelector(selector) {
    this.maskSelectors.delete(selector);
    this.syncDimensions(true);
  }
  setNavigationRules(rules) {
    if (this.webviewId !== null) {
      send("webviewTagSetNavigationRules", { id: this.webviewId, rules });
    }
  }
  findInPage(searchText, options) {
    if (this.webviewId === null)
      return;
    const forward = options?.forward !== false;
    const matchCase = options?.matchCase || false;
    send("webviewTagFindInPage", {
      id: this.webviewId,
      searchText,
      forward,
      matchCase
    });
  }
  stopFindInPage() {
    if (this.webviewId !== null)
      send("webviewTagStopFind", { id: this.webviewId });
  }
  openDevTools() {
    if (this.webviewId !== null)
      send("webviewTagOpenDevTools", { id: this.webviewId });
  }
  closeDevTools() {
    if (this.webviewId !== null)
      send("webviewTagCloseDevTools", { id: this.webviewId });
  }
  toggleDevTools() {
    if (this.webviewId !== null)
      send("webviewTagToggleDevTools", { id: this.webviewId });
  }
  executeJavascript(js) {
    if (this.webviewId === null)
      return;
    send("webviewTagExecuteJavascript", { id: this.webviewId, js });
  }
  on(event, listener) {
    if (!this._eventListeners[event])
      this._eventListeners[event] = [];
    this._eventListeners[event].push(listener);
  }
  off(event, listener) {
    if (!this._eventListeners[event])
      return;
    const idx = this._eventListeners[event].indexOf(listener);
    if (idx !== -1)
      this._eventListeners[event].splice(idx, 1);
  }
  emit(event, detail) {
    const listeners = this._eventListeners[event];
    if (listeners) {
      const customEvent = new CustomEvent(event, { detail });
      listeners.forEach((fn) => fn(customEvent));
    }
  }
  get src() {
    return this.getAttribute("src");
  }
  set src(value) {
    if (value) {
      this.setAttribute("src", value);
    } else {
      this.removeAttribute("src");
    }
  }
  get html() {
    return this.getAttribute("html");
  }
  set html(value) {
    if (value) {
      this.setAttribute("html", value);
    } else {
      this.removeAttribute("html");
    }
  }
  get preload() {
    return this.getAttribute("preload");
  }
  set preload(value) {
    if (value)
      this.setAttribute("preload", value);
    else
      this.removeAttribute("preload");
  }
  get renderer() {
    return this.getAttribute("renderer") || "native";
  }
  set renderer(value) {
    this.setAttribute("renderer", value);
  }
  get sandbox() {
    return this.sandboxed;
  }
}
function initWebviewTag() {
  if (!customElements.get("electrobun-webview")) {
    customElements.define("electrobun-webview", ElectrobunWebviewTag);
  }
  const injectStyles = () => {
    const style = document.createElement("style");
    style.textContent = `
electrobun-webview {
	display: block;
	width: 800px;
	height: 300px;
	background: #fff;
	background-repeat: no-repeat !important;
	overflow: hidden;
}
`;
    if (document.head?.firstChild) {
      document.head.insertBefore(style, document.head.firstChild);
    } else if (document.head) {
      document.head.appendChild(style);
    }
  };
  if (document.head) {
    injectStyles();
  } else {
    document.addEventListener("DOMContentLoaded", injectStyles);
  }
}

// src/preload/wgpuTag.ts
var wgpuTagRegistry = {};

class ElectrobunWgpuTag extends HTMLElement {
  wgpuViewId = null;
  maskSelectors = new Set;
  _sync = null;
  transparent = false;
  passthroughEnabled = false;
  hidden = false;
  _ready = false;
  _initializing = false;
  _eventListeners = {};
  constructor() {
    super();
  }
  connectedCallback() {
    requestAnimationFrame(() => {
      if (this.isConnected)
        this.initWgpuView();
    });
  }
  disconnectedCallback() {
    if (this.wgpuViewId !== null) {
      send("wgpuTagRemove", { id: this.wgpuViewId });
      delete wgpuTagRegistry[this.wgpuViewId];
      this.wgpuViewId = null;
    }
    if (this._sync)
      this._sync.stop();
    this._sync = null;
    this._ready = false;
  }
  async initWgpuView() {
    if (this._initializing || this.wgpuViewId !== null)
      return;
    this._initializing = true;
    const rect = this.getBoundingClientRect();
    const initialRect = {
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height
    };
    const transparent = this.hasAttribute("transparent");
    const passthrough = this.hasAttribute("passthrough");
    const hidden = this.hasAttribute("hidden");
    const masks = this.getAttribute("masks");
    this.transparent = transparent;
    this.passthroughEnabled = passthrough;
    this.hidden = hidden;
    if (masks) {
      masks.split(",").forEach((s) => this.maskSelectors.add(s.trim()));
    }
    if (transparent)
      this.style.opacity = "0";
    if (passthrough)
      this.style.pointerEvents = "none";
    try {
      const wgpuViewId = await request("wgpuTagInit", {
        windowId: window.__electrobunWindowId,
        frame: initialRect,
        transparent,
        passthrough
      });
      if (!this.isConnected) {
        send("wgpuTagRemove", { id: wgpuViewId });
        return;
      }
      this.wgpuViewId = wgpuViewId;
      if (!this.id) {
        this.id = `electrobun-wgpu-${wgpuViewId}`;
      }
      wgpuTagRegistry[wgpuViewId] = this;
      this.setupObservers(initialRect);
      this.syncDimensions(true);
      if (hidden) {
        this.toggleHidden(true);
      }
      requestAnimationFrame(() => {
        Object.values(wgpuTagRegistry).forEach((view) => {
          if (view !== this && view.wgpuViewId !== null) {
            view.syncDimensions(true);
          }
        });
      });
      this._ready = true;
      this.emit("ready", { id: wgpuViewId });
    } catch (err) {
      console.error("Failed to init WGPU view:", err);
    } finally {
      this._initializing = false;
    }
  }
  setupObservers(initialRect) {
    const getMasks = () => {
      const rect = this.getBoundingClientRect();
      const masks = [];
      this.maskSelectors.forEach((selector) => {
        try {
          document.querySelectorAll(selector).forEach((el) => {
            const mr = el.getBoundingClientRect();
            masks.push({
              x: mr.x - rect.x,
              y: mr.y - rect.y,
              width: mr.width,
              height: mr.height
            });
          });
        } catch (_e) {}
      });
      return masks;
    };
    this._sync = new OverlaySyncController(this, {
      onSync: (rect, masksJson) => {
        if (this.wgpuViewId === null)
          return;
        send("wgpuTagResize", {
          id: this.wgpuViewId,
          frame: rect,
          masks: masksJson
        });
      },
      getMasks
    });
    this._sync.setLastRect(initialRect);
    this._sync.start();
  }
  syncDimensions(force = false) {
    if (!this._sync)
      return;
    if (force) {
      this._sync.forceSync();
    }
  }
  toggleTransparent(value) {
    if (this.wgpuViewId === null)
      return;
    this.transparent = value !== undefined ? value : !this.transparent;
    this.style.opacity = this.transparent ? "0" : "";
    send("wgpuTagSetTransparent", {
      id: this.wgpuViewId,
      transparent: this.transparent
    });
  }
  togglePassthrough(value) {
    if (this.wgpuViewId === null)
      return;
    this.passthroughEnabled = value !== undefined ? value : !this.passthroughEnabled;
    this.style.pointerEvents = this.passthroughEnabled ? "none" : "";
    send("wgpuTagSetPassthrough", {
      id: this.wgpuViewId,
      passthrough: this.passthroughEnabled
    });
  }
  toggleHidden(value) {
    if (this.wgpuViewId === null)
      return;
    this.hidden = value !== undefined ? value : !this.hidden;
    send("wgpuTagSetHidden", { id: this.wgpuViewId, hidden: this.hidden });
  }
  runTest() {
    if (this.wgpuViewId === null)
      return;
    send("wgpuTagRunTest", { id: this.wgpuViewId });
  }
  addMaskSelector(selector) {
    this.maskSelectors.add(selector);
    this.syncDimensions(true);
  }
  removeMaskSelector(selector) {
    this.maskSelectors.delete(selector);
    this.syncDimensions(true);
  }
  on(event, listener) {
    if (!this._eventListeners[event])
      this._eventListeners[event] = [];
    this._eventListeners[event].push(listener);
    if (event === "ready" && this._ready && this.wgpuViewId !== null) {
      const readyEvent = new CustomEvent(event, {
        detail: { id: this.wgpuViewId }
      });
      queueMicrotask(() => {
        if (this._eventListeners[event]?.includes(listener)) {
          listener(readyEvent);
        }
      });
    }
  }
  off(event, listener) {
    if (!this._eventListeners[event])
      return;
    const idx = this._eventListeners[event].indexOf(listener);
    if (idx !== -1)
      this._eventListeners[event].splice(idx, 1);
  }
  emit(event, detail) {
    const listeners = this._eventListeners[event];
    if (listeners) {
      const customEvent = new CustomEvent(event, { detail });
      listeners.forEach((fn) => fn(customEvent));
    }
  }
}
function initWgpuTag() {
  if (!customElements.get("electrobun-wgpu")) {
    customElements.define("electrobun-wgpu", ElectrobunWgpuTag);
  }
  const injectStyles = () => {
    const style = document.createElement("style");
    style.textContent = `
electrobun-wgpu {
	display: block;
	width: 800px;
	height: 300px;
	background: #000;
	overflow: hidden;
}
`;
    if (document.head?.firstChild) {
      document.head.insertBefore(style, document.head.firstChild);
    } else if (document.head) {
      document.head.appendChild(style);
    }
  };
  if (document.head) {
    injectStyles();
  } else {
    document.addEventListener("DOMContentLoaded", injectStyles);
  }
}

// src/preload/uiTag.ts
class ElectrobunUiTag extends ElectrobunWgpuTag {
  async initWgpuView() {
    await super.initWgpuView();
    if (this.wgpuViewId !== null) {
      send("uiTagMount", {
        id: this.wgpuViewId,
        name: this.getAttribute("name") ?? ""
      });
    }
  }
}
function initUiTag() {
  if (!customElements.get("electrobun-ui")) {
    customElements.define("electrobun-ui", ElectrobunUiTag);
  }
  const injectStyles = () => {
    const style = document.createElement("style");
    style.textContent = `
electrobun-ui {
	display: block;
	width: 400px;
	height: 300px;
}
`;
    document.head.appendChild(style);
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectStyles);
  } else {
    injectStyles();
  }
}

// src/preload/events.ts
function emitWebviewEvent(eventName, detail) {
  setTimeout(() => {
    const bridge = window.__electrobunEventBridge || window.__electrobunInternalBridge;
    bridge?.postMessage(JSON.stringify({
      id: "webviewEvent",
      type: "message",
      payload: {
        id: window.__electrobunWebviewId,
        eventName,
        detail
      }
    }));
  });
}
function initHostMessageBridge(targetWindow = window, emit = emitWebviewEvent) {
  targetWindow.__electrobunSendToHost = (message) => {
    emit("host-message", JSON.stringify(message));
  };
}
function initLifecycleEvents() {
  window.addEventListener("load", () => {
    if (window === window.top) {
      emitWebviewEvent("dom-ready", document.location.href);
    }
  });
  window.addEventListener("popstate", () => {
    emitWebviewEvent("did-navigate-in-page", window.location.href);
  });
  window.addEventListener("hashchange", () => {
    emitWebviewEvent("did-navigate-in-page", window.location.href);
  });
}
var cmdKeyHeld = false;
var cmdKeyTimestamp = 0;
var CMD_KEY_THRESHOLD_MS = 500;
function isCmdHeld() {
  if (cmdKeyHeld)
    return true;
  return Date.now() - cmdKeyTimestamp < CMD_KEY_THRESHOLD_MS && cmdKeyTimestamp > 0;
}
function initCmdClickHandling() {
  window.addEventListener("keydown", (event) => {
    if (event.key === "Meta" || event.metaKey) {
      cmdKeyHeld = true;
      cmdKeyTimestamp = Date.now();
    }
  }, true);
  window.addEventListener("keyup", (event) => {
    if (event.key === "Meta") {
      cmdKeyHeld = false;
      cmdKeyTimestamp = Date.now();
    }
  }, true);
  window.addEventListener("blur", () => {
    cmdKeyHeld = false;
  });
  window.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey) {
      const anchor = event.target?.closest?.("a");
      if (anchor && anchor.href) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        emitWebviewEvent("new-window-open", JSON.stringify({
          url: anchor.href,
          isCmdClick: true,
          isSPANavigation: false
        }));
      }
    }
  }, true);
}
function initSPANavigationInterception() {
  const originalPushState = history.pushState;
  const originalReplaceState = history.replaceState;
  history.pushState = function(state, title, url) {
    if (isCmdHeld() && url) {
      const resolvedUrl = new URL(String(url), window.location.href).href;
      emitWebviewEvent("new-window-open", JSON.stringify({
        url: resolvedUrl,
        isCmdClick: true,
        isSPANavigation: true
      }));
      return;
    }
    return originalPushState.apply(this, [state, title, url]);
  };
  history.replaceState = function(state, title, url) {
    if (isCmdHeld() && url) {
      const resolvedUrl = new URL(String(url), window.location.href).href;
      emitWebviewEvent("new-window-open", JSON.stringify({
        url: resolvedUrl,
        isCmdClick: true,
        isSPANavigation: true
      }));
      return;
    }
    return originalReplaceState.apply(this, [state, title, url]);
  };
}
function shouldApplyOverscrollPrevention(platform) {
  return platform !== "linux";
}
function initOverscrollPrevention(targetDocument = document, platform = window.__electrobunPlatform) {
  if (!shouldApplyOverscrollPrevention(platform))
    return;
  targetDocument.addEventListener("DOMContentLoaded", () => {
    const style = targetDocument.createElement("style");
    style.type = "text/css";
    style.appendChild(targetDocument.createTextNode("html, body { overscroll-behavior: none; }"));
    targetDocument.head.appendChild(style);
  });
}

// src/preload/index.ts
initEncryption().catch((err) => console.error("Failed to initialize encryption:", err));
var internalMessageHandler = (msg) => {
  handleResponse(msg);
};
var defaultUserMessageHandler = (msg) => {
  if (!window.__electrobunPendingHostMessages) {
    window.__electrobunPendingHostMessages = [];
  }
  window.__electrobunPendingHostMessages.push(msg);
};
if (!window.__electrobun) {
  window.__electrobun = {
    receiveInternalMessageFromHost: internalMessageHandler,
    receiveMessageFromHost: defaultUserMessageHandler,
    receiveInternalMessageFromBun: internalMessageHandler,
    receiveMessageFromBun: defaultUserMessageHandler
  };
} else {
  window.__electrobun.receiveInternalMessageFromHost = internalMessageHandler;
  window.__electrobun.receiveMessageFromHost = defaultUserMessageHandler;
  window.__electrobun.receiveInternalMessageFromBun = internalMessageHandler;
  window.__electrobun.receiveMessageFromBun = defaultUserMessageHandler;
}
initHostMessageBridge();
initLifecycleEvents();
initCmdClickHandling();
initSPANavigationInterception();
initOverscrollPrevention();
initDragRegions();
initExternalDropFocusRestoration();
initWebviewTag();
initWgpuTag();
initUiTag();
})();