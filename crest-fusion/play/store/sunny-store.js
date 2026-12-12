/*!
 * SunnyStore v1 - shared, dependency-free store module for Sunny Side Studios web games.
 * Sunny Side Studios, a brand of MOA RAMOS INC.
 *
 * What it does
 *   - iOS wrapper present  -> backend "storekit" (talks to the Swift bridge: SunnyIAPBridge.swift, StoreKit 2)
 *   - plain web (itch etc.) -> backend "code"     (unlock code redeemed offline against salted PBKDF2 hashes,
 *                                                  optional Gumroad license verify)
 *   - neither / portal build (CrazyGames, Poki) -> backend null; available() === false; the shop stays hidden.
 *
 * Rules baked in (do not remove):
 *   - Only fixed-price, known-content products. No random rewards, no loot boxes, no countdown timers.
 *   - Only non-consumable, one-time products are accepted; consumables and subscriptions are dropped at init (no currency, no passes, no pay-to-skip).
 *   - Catalog items are sold on web only when flagged `web: true` (we flag just the Supporter bundle); consumables never sell on web.
 *   - Inside the iOS wrapper the code backend is NEVER enabled (App Review 3.1.1: no license keys/own unlock mechanisms).
 *   - Prices shown to the player come from the store (StoreKit displayPrice) or the catalog's real price label.
 *
 * Public API: init, available, backend, owns, ownedIds, list, buy, restore, redeem, on, applyVisibility
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.SunnyStore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (root) {
  "use strict";

  var VERSION = 1;
  var S = {
    cfg: null,
    backendName: null,
    owned: {},          // id -> { src: "storekit" | "code" | "gumroad", at: ms }
    products: {},       // id -> { price, title, desc } (native only)
    listeners: [],
    memStore: null,
    failedRedeems: 0,
    lockedUntil: 0
  };

  // ---------- storage ----------
  function key() { return "sunnyStore.v" + VERSION + "." + S.cfg.gameId; }
  function load() {
    try {
      var raw = (root.localStorage ? root.localStorage.getItem(key()) : S.memStore);
      var o = raw ? JSON.parse(raw) : null;
      S.owned = (o && o.owned) || {};
    } catch (e) { S.owned = {}; }
  }
  function save() {
    var raw = JSON.stringify({ v: VERSION, owned: S.owned });
    try { if (root.localStorage) root.localStorage.setItem(key(), raw); else S.memStore = raw; }
    catch (e) { S.memStore = raw; }
  }
  function emit(why) {
    S.listeners.slice().forEach(function (fn) { try { fn(why); } catch (e) {} });
  }

  // ---------- catalog helpers ----------
  function item(id) {
    var c = S.cfg.catalog;
    for (var i = 0; i < c.length; i++) if (c[i].id === id) return c[i];
    return null;
  }
  function owns(id) {
    if (S.owned[id]) return true;
    var c = S.cfg.catalog;
    for (var i = 0; i < c.length; i++) {
      var b = c[i];
      if (S.owned[b.id] && b.includes && b.includes.indexOf(id) >= 0) return true;
    }
    return false;
  }

  // ---------- environment ----------
  function nativeHandler() {
    try {
      var h = root.webkit && root.webkit.messageHandlers && root.webkit.messageHandlers[S.cfg.nativeHandler];
      return h && typeof h.postMessage === "function" ? h : null;
    } catch (e) { return null; }
  }
  function nativeCall(msg) {
    var h = nativeHandler();
    if (!h) return Promise.reject(new Error("no_native"));
    return Promise.resolve(h.postMessage(msg)); // WKScriptMessageHandlerWithReply returns a Promise
  }
  function portalBlocksShop() {
    try {
      var P = root.Portal;
      if (P && (P.noShop || P.enabled)) return true;       // portal adapters in our games set these
      if (root.CrazyGames || root.PokiSDK) return true;      // host SDK present
      var q = root.location && root.location.search ? root.location.search : "";
      if (/[?&](portal=|nostore)/.test(q)) return true;
    } catch (e) {}
    return false;
  }

  // ---------- native entitlements ----------
  function applyNative(ids) {
    var next = {}, changed = false, now = Date.now();
    (ids || []).forEach(function (id) { next[id] = S.owned[id] && S.owned[id].src === "storekit" ? S.owned[id] : { src: "storekit", at: now }; });
    var a = Object.keys(next).sort().join("|"), b = Object.keys(S.owned).sort().join("|");
    changed = a !== b;
    S.owned = next; // StoreKit is the source of truth: refunds/revocations drop out here
    save();
    if (changed) emit("entitlements");
  }
  function refreshNative() {
    return nativeCall({ op: "entitlements" }).then(function (ids) { applyNative(ids); return ids; });
  }
  function onNativePush(payload) {
    // Swift pushes: window.__sunnyStoreNative.onUpdate({entitlements:[...], pending:[{id,txId}]})
    if (!payload) return;
    if (payload.entitlements) applyNative(payload.entitlements);
    if (payload.pending && S.cfg.onGrant) payload.pending.forEach(grantConsumable);
  }
  function grantConsumable(p) {
    return Promise.resolve(S.cfg.onGrant(p.id)).then(function () {
      return nativeCall({ op: "finish", txId: p.txId });
    });
  }

  // ---------- code backend ----------
  var CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  function normalize(code) {
    return String(code || "").toUpperCase().replace(/[\s-]/g, "")
      .replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V");
  }
  function hex(buf) {
    var a = new Uint8Array(buf), s = "";
    for (var i = 0; i < a.length; i++) s += (a[i] < 16 ? "0" : "") + a[i].toString(16);
    return s;
  }
  function pbkdf2Hex(code, salt, iterations, nBytes) {
    var enc = new TextEncoder(), subtle = root.crypto && root.crypto.subtle;
    if (!subtle) return Promise.reject(new Error("no_webcrypto"));
    return subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: iterations }, k, nBytes * 8);
    }).then(hex);
  }
  function redeemLocal(code) {
    var C = S.cfg.codes;
    if (!C || !C.items) return Promise.resolve([]);
    var ids = Object.keys(C.items);
    return Promise.all(ids.map(function (pid) {
      return pbkdf2Hex(code, S.cfg.gameId + "|" + pid, C.iterations, C.hashBytes).then(function (h) {
        return C.items[pid].indexOf(h) >= 0 ? pid : null;
      });
    })).then(function (r) { return r.filter(Boolean); });
  }
  function redeemGumroad(code) {
    var G = S.cfg.gumroad;
    if (!G || !root.fetch) return Promise.resolve([]);
    var body = "product_id=" + encodeURIComponent(G.productId) + "&license_key=" + encodeURIComponent(code.trim()) + "&increment_uses_count=false";
    return root.fetch("https://api.gumroad.com/v2/licenses/verify", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: body
    }).then(function (r) { return r.json(); }).then(function (j) {
      var p = j && j.purchase;
      if (j && j.success && p && !p.refunded && !p.disputed && !p.chargebacked) return [G.itemId];
      return [];
    }).catch(function () { return []; });
  }

  // ---------- public API ----------
  function init(cfg) {
    S.cfg = Object.assign({ nativeHandler: "sunnyiap", enableWeb: true, codes: root.SunnyStoreCodes || null, gumroad: null, onGrant: null, buyUrls: {} }, cfg);
    if (!S.cfg.gameId || !Array.isArray(S.cfg.catalog)) throw new Error("SunnyStore.init needs gameId and catalog");
    // Standing rule: only one-time, fixed-price non-consumables (remove ads, cosmetics, content packs, supporter packs).
    // Consumables (currency packs) and subscriptions/passes are dropped from the catalog, so they can never be listed or bought.
    S.cfg.catalog = S.cfg.catalog.filter(function (c) {
      var ok = (c.type || "nonconsumable") === "nonconsumable";
      if (!ok && typeof console !== "undefined" && console.warn) console.warn("SunnyStore: dropped non-permanent product " + c.id + " (" + c.type + ")");
      return ok;
    });
    S.backendName = null; S.products = {};
    load();
    root.__sunnyStoreNative = { onUpdate: onNativePush };

    if (nativeHandler()) {
      S.backendName = "storekit"; // inside the iOS wrapper: StoreKit only, code backend stays off
      return Promise.all([
        nativeCall({ op: "products" }).then(function (rows) {
          (rows || []).forEach(function (p) { S.products[p.id] = p; });
        }),
        refreshNative()
      ]).then(function () { return S.backendName; }, function () { return S.backendName; }); // offline: keep cached entitlements
    }
    var hasCodes = !!(S.cfg.codes && S.cfg.codes.items && Object.keys(S.cfg.codes.items).length) || !!S.cfg.gumroad;
    if (S.cfg.enableWeb && hasCodes && !portalBlocksShop()) S.backendName = "code";
    return Promise.resolve(S.backendName);
  }
  function available() { return S.backendName !== null; }
  function backend() { return S.backendName; }
  function ownedIds() { return S.cfg ? S.cfg.catalog.filter(function (c) { return owns(c.id); }).map(function (c) { return c.id; }) : []; }

  function list() {
    if (!available()) return [];
    return S.cfg.catalog.map(function (c) {
      var p = S.products[c.id];
      var price = S.backendName === "storekit" ? (p ? p.price : null) : (c.webPrice || null);
      return {
        id: c.id, type: c.type, title: (p && p.title) || c.title, blurb: c.blurb || (p && p.desc) || "",
        price: price, owned: owns(c.id),
        purchasable: !owns(c.id) && (S.backendName === "code" ? c.type !== "consumable" : !!p)
      };
    }).filter(function (r) {
      if (S.backendName === "storekit") return S.products[r.id] || r.owned;
      return item(r.id).web === true && r.type !== "consumable"; // web sells only items flagged web:true (the supporter bundle)
    });
  }

  function buy(id) {
    if (!available()) return Promise.resolve({ ok: false, status: "unavailable" });
    var c = item(id);
    if (!c) return Promise.resolve({ ok: false, status: "unknown_product" });
    if (S.backendName === "code") {
      // Web: send the player to the page that sells the unlock code; they paste it into redeem().
      var url = S.cfg.buyUrls[id] || S.cfg.buyUrls["*"] || null;
      return Promise.resolve({ ok: false, status: "external", url: url });
    }
    return nativeCall({ op: "buy", id: id }).then(function (r) {
      if (r && r.status === "purchased") {
        if (c.type === "consumable") {
          return grantConsumable({ id: id, txId: r.txId }).then(function () { return { ok: true, status: "purchased" }; });
        }
        if (r.entitlements) applyNative(r.entitlements); else return refreshNative().then(function () { return { ok: true, status: "purchased" }; });
        return { ok: true, status: "purchased" };
      }
      return { ok: false, status: (r && r.status) || "error" };
    }, function (e) { return { ok: false, status: "error", message: String(e && e.message || e) }; });
  }

  function restore() {
    if (S.backendName !== "storekit") return Promise.resolve({ ok: true, status: "nothing_to_restore", owned: ownedIds() });
    return nativeCall({ op: "restore" }).then(function (ids) { applyNative(ids); return { ok: true, status: "restored", owned: ownedIds() }; },
      function (e) { return { ok: false, status: "error", message: String(e && e.message || e) }; });
  }

  function redeem(code) {
    if (S.backendName !== "code") return Promise.resolve({ ok: false, status: "unavailable" });
    var now = Date.now();
    if (now < S.lockedUntil) return Promise.resolve({ ok: false, status: "slow_down", retryMs: S.lockedUntil - now });
    var norm = normalize(code);
    if (norm.length < 8) return Promise.resolve({ ok: false, status: "bad_format" });
    return redeemLocal(norm).then(function (ids) { return ids.length ? ids : redeemGumroad(code); }).then(function (ids) {
      if (!ids.length) {
        S.failedRedeems++;
        if (S.failedRedeems >= 5) S.lockedUntil = Date.now() + 15000 * (S.failedRedeems - 4);
        return { ok: false, status: "invalid" };
      }
      S.failedRedeems = 0;
      ids.forEach(function (id) { S.owned[id] = { src: "code", at: Date.now() }; });
      save(); emit("redeem");
      return { ok: true, status: "redeemed", ids: ids };
    }, function (e) { return { ok: false, status: "error", message: String(e && e.message || e) }; });
  }

  function on(fn) {
    S.listeners.push(fn);
    return function () { S.listeners = S.listeners.filter(function (f) { return f !== fn; }); };
  }

  // Declarative hiding for UI. Markup contract:
  //   data-store             -> hidden unless available()
  //   data-store-backend="code|storekit" -> hidden unless that backend is active
  //   data-store-owned="id"  -> shown only if owned;  data-store-unowned="id" -> shown only if NOT owned
  function applyVisibility(rootEl) {
    var el = rootEl || (root.document && root.document);
    if (!el || !el.querySelectorAll) return;
    function set(n, show) { n.hidden = !show; }
    Array.prototype.forEach.call(el.querySelectorAll("[data-store]"), function (n) { set(n, available()); });
    Array.prototype.forEach.call(el.querySelectorAll("[data-store-backend]"), function (n) { set(n, S.backendName === n.getAttribute("data-store-backend")); });
    Array.prototype.forEach.call(el.querySelectorAll("[data-store-owned]"), function (n) { set(n, owns(n.getAttribute("data-store-owned"))); });
    Array.prototype.forEach.call(el.querySelectorAll("[data-store-unowned]"), function (n) { set(n, available() && !owns(n.getAttribute("data-store-unowned"))); });
  }

  return { init: init, available: available, backend: backend, owns: function (id) { return !!S.cfg && owns(id); },
           ownedIds: ownedIds, list: list, buy: buy, restore: restore, redeem: redeem, on: on, applyVisibility: applyVisibility,
           _normalize: normalize, _pbkdf2Hex: pbkdf2Hex, CROCKFORD: CROCKFORD };
});
