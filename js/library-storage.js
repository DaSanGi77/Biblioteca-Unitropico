(function (global) {
  "use strict";

  var KEYS = Object.freeze({
    reservations: "utrp_reservas_v2",
    circulation: "utrp_circulation_v1",
    session: "utrp_session_v1",
    favorites: "utrp_favorites_v1",
    recent: "utrp_recent_v1",
    theme: "utrp_theme_v1",
    webpSupport: "bu_webp_support_v1",
  });

  var PREFIXES = Object.freeze({
    readerResume: "bu_resume_",
  });

  var MANAGED_KEYS = Object.keys(KEYS).map(function (name) {
    return KEYS[name];
  });

  function readText(key, fallbackValue) {
    try {
      var value = localStorage.getItem(key);
      return value === null ? fallbackValue : value;
    } catch (error) {
      return fallbackValue;
    }
  }

  function writeText(key, value) {
    try {
      localStorage.setItem(key, String(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function readJson(key, fallbackValue) {
    try {
      var storedValue = readText(key, "");
      return storedValue ? JSON.parse(storedValue) : fallbackValue;
    } catch (error) {
      return fallbackValue;
    }
  }

  function writeJson(key, value) {
    try {
      return writeText(key, JSON.stringify(value));
    } catch (error) {
      return false;
    }
  }

  function remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      /* El almacenamiento puede estar bloqueado en modo privado o file://. */
    }
  }

  function isManagedKey(key) {
    return MANAGED_KEYS.indexOf(key) !== -1 || key.indexOf(PREFIXES.readerResume) === 0;
  }

  function getManagedKeys() {
    var managedKeys = [];

    try {
      for (var index = 0; index < localStorage.length; index++) {
        var key = localStorage.key(index);
        if (key && isManagedKey(key)) managedKeys.push(key);
      }
    } catch (error) {
      return [];
    }

    return managedKeys;
  }

  function exportData() {
    var items = {};

    getManagedKeys().forEach(function (key) {
      var value = readText(key, null);
      if (value !== null) items[key] = value;
    });

    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      items: items,
    };
  }

  function importData(data) {
    if (!data || data.version !== 1 || !data.items || typeof data.items !== "object") {
      return false;
    }

    var keys = Object.keys(data.items);
    var containsInvalidItem = keys.some(function (key) {
      return !isManagedKey(key) || typeof data.items[key] !== "string";
    });

    if (containsInvalidItem) return false;

    return keys.every(function (key) {
      return writeText(key, data.items[key]);
    });
  }

  function clear() {
    getManagedKeys().forEach(remove);
  }

  global.LibraryStorage = Object.freeze({
    keys: KEYS,
    prefixes: PREFIXES,
    readText: readText,
    writeText: writeText,
    readJson: readJson,
    writeJson: writeJson,
    remove: remove,
    exportData: exportData,
    importData: importData,
    clear: clear,
  });
})(window);
