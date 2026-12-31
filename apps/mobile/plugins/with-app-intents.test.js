import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

const mobile = join(import.meta.dirname, "..");
const read = (file) => readFileSync(join(mobile, file), "utf8");
const constant = (file, name) => read(file).match(new RegExp(`${name} = "([^"]+)"`))?.[1];

describe("BoroIntents", () => {
  // The intents read what the app saved; renaming a key on one side would break them silently.
  it("reads the secure-store keys the app writes", () => {
    const swift = read("ios-intents/BoroIntents.swift");
    for (const [file, name] of [
      ["lib/api/session.ts", "SESSION_KEY"],
      ["lib/api/server-config.ts", "API_BASE_STORAGE_KEY"],
      ["lib/api/api.ts", "SPACE_KEY"],
      ["lib/inbox/last-bot.ts", "LAST_BOT_KEY"],
      ["lib/api/server-headers.ts", "SERVER_HEADERS_KEY"],
    ]) {
      const key = constant(file, name);
      expect(key, `${name} in ${file}`).toBeTruthy();
      expect(swift).toContain(`secureStoreItem("${key}")`);
    }
  });

  it("hands a voice chat to the module that reads it", () => {
    const swift = read("ios-intents/BoroIntents.swift");
    const module = read("modules/boro-voice-chat/ios/BoroVoiceChatModule.swift");
    expect(swift).toContain('"boro.pending_voice_chat"');
    expect(module).toContain('"boro.pending_voice_chat"');
    for (const source of [swift, module]) {
      expect(source).toContain('Notification.Name("BoroPendingVoiceChat")');
    }
  });

  it("falls back to the app's own default server", () => {
    const local = constant("lib/api/server-config.ts", "LOCAL_API");
    expect(read("plugins/with-app-intents.js")).toContain(`"${local}"`);
  });
});

describe("withAppIntents prebuild", () => {
  it("refreshes the sources without duplicating their build references", () => {
    const files = new Set();
    const copied = [];
    const added = [];
    const widgetSettings = { PRODUCT_NAME: '"BoroWidgets"' };
    const config = {
      version: "2.0.0",
      ios: { bundleIdentifier: "com.example.app", buildNumber: "7" },
      modRequest: { projectRoot: "/project", platformProjectRoot: "/project/ios" },
      modResults: {
        hasFile: (file) => files.has(file),
        pbxTargetByName: (name) => (name === "BoroWidgets" ? {} : undefined),
        pbxNativeTargetSection: () => ({
          "app-target": { name: "Boro" },
          "app-target_comment": "Boro",
          "widget-target": { name: '"BoroWidgets"' },
        }),
        pbxXCBuildConfigurationSection: () => ({ widget: { buildSettings: widgetSettings } }),
      },
    };
    const plist = { modResults: { UIBackgroundModes: ["audio"] } };
    const module = { exports: {} };
    runInNewContext(read("plugins/with-app-intents.js"), {
      module,
      __dirname: join(mobile, "plugins"),
      process: { env: { EXPO_PUBLIC_API_URL: "https://api.example.test" } },
      require: (name) => {
        if (name === "node:fs")
          return {
            copyFileSync: (...args) => copied.push(args),
            cpSync: (...args) => copied.push(args.slice(0, 2)),
          };
        if (name === "node:path") return { join };
        if (name === "./pbx-group") return createRequire(import.meta.url)("./pbx-group.js");
        if (name === "expo/config-plugins")
          return {
            withInfoPlist: (value, mod) => {
              mod(plist);
              return value;
            },
            withXcodeProject: (value, mod) => mod(value),
            IOSConfig: {
              XcodeUtils: {
                getProjectName: () => "Boro",
                addBuildSourceFileToGroup: (input) => {
                  // Like the real helper, a file already in its group is skipped.
                  const key = `${input.groupName}/${input.filepath}`;
                  if (!files.has(key)) added.push(input);
                  files.add(key);
                  files.add(input.filepath);
                },
              },
            },
          };
        throw new Error(`Unexpected module: ${name}`);
      },
    });
    module.exports(config);
    config.ios.bundleIdentifier = "com.example.rebuilt";
    module.exports(config);
    expect(plist.modResults.BoroDefaultApiBase).toBe("https://api.example.test");
    expect(plist.modResults.UIBackgroundModes).toEqual(["audio"]);
    expect(copied).toContainEqual([
      join(mobile, "ios-intents/BoroIntents.swift"),
      "/project/ios/Boro/BoroIntents.swift",
    ]);
    expect(added.map((input) => input.filepath)).toEqual([
      "Boro/BoroIntents.swift",
      "Boro/VoiceMessageRecorder.swift",
      "Boro/VoiceMessageActivity.swift",
      "BoroWidgets.swift",
      "HomeBots.swift",
      "PageWidget.swift",
      "PageWidgetStore.swift",
      "WorkLiveActivity.swift",
      "VoiceMessageActivity.swift",
      "WorkActivityAttributes.swift",
    ]);
    // An existing widget target still gets every source, in its own group and build phase.
    expect(added.slice(3).every((input) => input.targetUuid === "widget-target")).toBe(true);
    expect(added.slice(3).every((input) => input.groupName === "BoroWidgets")).toBe(true);
    expect(widgetSettings).toMatchObject({
      CODE_SIGN_ENTITLEMENTS: "BoroWidgets/BoroWidgets.entitlements",
      BORO_APP_ID: "com.example.rebuilt",
      PRODUCT_BUNDLE_IDENTIFIER: '"com.example.rebuilt.widgets"',
      CURRENT_PROJECT_VERSION: "7",
      MARKETING_VERSION: "2.0.0",
    });
  });
});

describe("widget extension", () => {
  // EAS signs only the extensions app.json lists, under the bundle id the plugin gives them.
  it("lists the widget extension for EAS signing", () => {
    const app = JSON.parse(read("app.json")).expo;
    const extension = app.extra.eas.build.experimental.ios.appExtensions.find(
      ({ targetName }) => targetName === "BoroWidgets",
    );
    expect(read("plugins/with-app-intents.js")).toContain(`"${extension.targetName}"`);
    expect(extension.bundleIdentifier).toBe(`${app.ios.bundleIdentifier}.widgets`);
    expect(extension.entitlements["com.apple.security.application-groups"]).toEqual([
      `group.${app.ios.bundleIdentifier}`,
    ]);
  });
});
