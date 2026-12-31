import { bestEffort } from "@boro/logging/best-effort";

/** Where this Android build came from, or null when the installer is unknown. */
export async function androidInstallSource(): Promise<"play" | "apk" | null> {
  const { requireOptionalNativeModule } = await import("expo-modules-core");
  const native = requireOptionalNativeModule<{
    getInstallSource(): Promise<"play" | "apk" | null>;
  }>("BoroInstallSource");
  return (await bestEffort("read Android install source", native?.getInstallSource())) ?? null;
}
