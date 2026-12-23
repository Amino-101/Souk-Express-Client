import shopService from "../Shop/shopService";
import type { Shop } from "../../models/ShopModels";
import type {
  User,
  WorkingHours,
  WorkingDays,
  MailingInfo,
} from "../../models/GeneralSettingsModels";

export { ApiError } from "../../lib/errors";

/** The settings pages were written against a "User" shape; map the shop row to it. */
export function shopToUser(s: Shop): User {
  return {
    _id: s.id,
    email: s.email,
    mailingName: s.mailing_name || s.name,
    mailingAddress: s.mailing_address || s.email,
    marketplaceName: s.name,
    marketplaceCurrency: s.currency,
    marketplaceLanguage: s.language,
    marketplaceWorkingHours: s.working_hours,
    marketplaceWorks24_7: s.works_24_7,
    marketplaceWorkingDays: s.working_days,
    online: s.online,
    location: s.location,
  };
}

export class GeneralSettingsService {
  async getShop(): Promise<Shop> {
    return shopService.getMine();
  }

  async getMe(): Promise<User> {
    return shopToUser(await shopService.getMine());
  }

  updateMarketplaceName(marketplaceName: string) {
    return shopService.update({ name: marketplaceName.trim() });
  }

  updateMarketplaceCurrency(marketplaceCurrency: string) {
    return shopService.update({ currency: marketplaceCurrency });
  }

  updateMarketplaceLanguage(marketplaceLanguage: User["marketplaceLanguage"]) {
    return shopService.update({ language: marketplaceLanguage });
  }

  updateWorkingHours(hours: WorkingHours) {
    return shopService.update({ working_hours: hours });
  }

  updateIs24_7(marketplaceWorks24_7: boolean) {
    return shopService.update(
      marketplaceWorks24_7
        ? { works_24_7: true, working_hours: { from: "00:00", to: "00:00" } }
        : { works_24_7: false }
    );
  }

  updateWorkingDays(days: WorkingDays) {
    return shopService.update({ working_days: days });
  }

  updateLocation(location: string) {
    return shopService.update({ location });
  }

  updateIsOnline(online: boolean) {
    return shopService.update(online ? { online: true, location: "" } : { online: false });
  }

  updateMailingInfo(info: MailingInfo) {
    return shopService.update({
      mailing_name: info.mailingName,
      mailing_address: info.mailingAddress,
    });
  }
}

const generalSettingsService = new GeneralSettingsService();
export default generalSettingsService;
