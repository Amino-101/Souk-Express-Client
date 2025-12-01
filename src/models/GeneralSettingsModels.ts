export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

export type WorkingHours = { from: string; to: string };

export type WorkingDays = {
  monday: boolean;
  tuesday: boolean;
  wednesday: boolean;
  thursday: boolean;
  friday: boolean;
  saturday: boolean;
  sunday: boolean;
};

export type MailingInfo = {
  mailingName: string;
  mailingAddress: string;
};

export type User = {
  _id: string;
  email: string;

  mailingName: string;
  marketplaceName: string;
  marketplaceCurrency: string;
  marketplaceLanguage: "ar" | "en" | "fr";

  marketplaceWorkingHours: WorkingHours;
  marketplaceWorks24_7: boolean;
  marketplaceWorkingDays: WorkingDays;

  online: boolean;
  location: string;

  mailingAddress: string;
};

export type NameUpdate = { marketplaceName: string; mailingName: string };
export type CurrencyUpdate = { marketplaceCurrency: string };
export type LanguageUpdate = {
  marketplaceLanguage: User["marketplaceLanguage"];
};
export type HoursUpdate = { marketplaceWorkingHours: WorkingHours };
export type Is247Update = {
  marketplaceWorks24_7: boolean;
  marketplaceWorkingHours: WorkingHours;
};
export type WorkingDaysUpdate = { marketplaceWorkingDays: WorkingDays };
export type LocationUpdate = { location: string };
export type OnlineUpdate = { online: boolean; location: string };
