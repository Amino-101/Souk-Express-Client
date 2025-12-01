import { createContext } from "react";
import type {
  User,
  WorkingHours,
  WorkingDays,
  MailingInfo,
} from "../models/GeneralSettingsModels";

export type GeneralSettingsContextValue = {
  user: User | null;
  loading: boolean;
  error: string | null;

  refresh: () => Promise<void>;
  clearError: () => void;

  updateMarketplaceName: (marketplaceName: string) => Promise<void>;
  updateMarketplaceCurrency: (marketplaceCurrency: string) => Promise<void>;
  updateMarketplaceLanguage: (
    marketplaceLanguage: User["marketplaceLanguage"]
  ) => Promise<void>;
  updateWorkingHours: (hours: WorkingHours) => Promise<void>;
  updateIs24_7: (marketplaceWorks24_7: boolean) => Promise<void>;
  updateWorkingDays: (days: WorkingDays) => Promise<void>;
  updateLocation: (location: string) => Promise<void>;
  updateIsOnline: (online: boolean) => Promise<void>;
  updateMailingInfo: (info: MailingInfo) => Promise<void>;
};

const GeneralSettingsContext = createContext<
  GeneralSettingsContextValue | undefined
>(undefined);

export default GeneralSettingsContext;
