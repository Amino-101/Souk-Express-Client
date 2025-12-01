import { useContext } from "react";
import GeneralSettingsContext from "../context/GeneralSettingsContext";

export default function useGeneralSettings() {
  const ctx = useContext(GeneralSettingsContext);
  if (!ctx) {
    throw new Error(
      "useGeneralSettings must be used within GeneralSettingsProvider"
    );
  }
  return ctx;
}
