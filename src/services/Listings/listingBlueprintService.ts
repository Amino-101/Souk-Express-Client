import { supabase } from "../../lib/supabase";
import { ApiError, unwrap } from "../../lib/errors";
import shopService from "../Shop/shopService";
import type {
  ListingBlueprint,
  EffectiveFieldsPayload,
  PatchHiddenBody,
  DefaultCustomField,
  HideableField,
  EffectiveCustomField,
} from "../../models/BlueprintModels";
import { BlueprintModel } from "../../models/BlueprintModels";

export { ApiError } from "../../lib/errors";

type BlueprintRow = {
  shop_id: string;
  hidden_fields: HideableField[];
  default_availability: ListingBlueprint["defaultAvailability"];
  allow_discounts: boolean;
  default_custom_fields: DefaultCustomField[];
  field_order: string[];
  created_at: string;
  updated_at: string;
};

function rowToBlueprint(r: BlueprintRow): ListingBlueprint {
  return {
    id: r.shop_id,
    user: r.shop_id,
    hiddenFields: r.hidden_fields ?? [],
    defaultAvailability: r.default_availability,
    allowDiscounts: r.allow_discounts,
    defaultCustomFields: r.default_custom_fields ?? [],
    fieldOrder: r.field_order ?? [],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

const REQUIRED_CORE_FIELDS = ["name", "reference", "visible"];

function validateCustomFields(fields: DefaultCustomField[]) {
  const keys = fields.map((f) => f.key.trim());
  if (new Set(keys).size !== keys.length) {
    throw new ApiError("Custom field keys must be unique.");
  }
  for (const f of fields) {
    const key = f.key;
    if (!BlueprintModel.isDefaultCustomField(f)) {
      throw new ApiError(`Custom field "${key}" is not valid.`);
    }
  }
}

export class ListingBlueprintService {
  async get(): Promise<ListingBlueprint> {
    const row = unwrap(
      await supabase.from("listing_blueprints").select("*").maybeSingle()
    ) as BlueprintRow | null;
    if (row) return rowToBlueprint(row);
    const shop = await shopService.getMine();
    return BlueprintModel.emptyBlueprint(shop.id);
  }

  async upsert(
    payload: Partial<
      Pick<
        ListingBlueprint,
        "hiddenFields" | "defaultAvailability" | "allowDiscounts" | "defaultCustomFields" | "fieldOrder"
      >
    >
  ): Promise<ListingBlueprint> {
    const shop = await shopService.getMine();
    const row: Partial<BlueprintRow> = { shop_id: shop.id };
    if (payload.hiddenFields) {
      row.hidden_fields = payload.hiddenFields.filter((f) => BlueprintModel.isHideableField(f));
    }
    if (payload.defaultAvailability) row.default_availability = payload.defaultAvailability;
    if (typeof payload.allowDiscounts === "boolean") row.allow_discounts = payload.allowDiscounts;
    if (payload.defaultCustomFields) {
      validateCustomFields(payload.defaultCustomFields);
      row.default_custom_fields = payload.defaultCustomFields;
    }
    if (payload.fieldOrder) row.field_order = payload.fieldOrder;

    const saved = unwrap(
      await supabase.from("listing_blueprints").upsert(row).select("*").single()
    ) as BlueprintRow;
    return rowToBlueprint(saved);
  }

  async reset(): Promise<{ reset: true }> {
    await this.upsert({
      hiddenFields: [],
      defaultAvailability: "available",
      allowDiscounts: true,
      defaultCustomFields: [],
      fieldOrder: [],
    });
    return { reset: true };
  }

  /** Fields to show in the product form, in order, with defaults. */
  async getEffective(): Promise<EffectiveFieldsPayload> {
    const bp = await this.get();
    const allCore = [...REQUIRED_CORE_FIELDS, ...BlueprintModel.HIDEABLE_FIELDS];
    const hidden = new Set<string>(bp.hiddenFields ?? []);

    const visibleCoreFields = allCore.filter((f) => !hidden.has(f));
    const hiddenCoreFields = allCore.filter((f) => hidden.has(f));

    const customFields: EffectiveCustomField[] = (bp.defaultCustomFields ?? []).map((f) => ({
      key: f.key,
      type: f.type,
      value: f.defaultValue ?? null,
      unit: f.unit || "",
      options: f.options || [],
      scope: f.scope || "product",
      required: Boolean(f.required),
    }));

    const desired = bp.fieldOrder ?? [];
    const coreSet = new Set(allCore);
    const customKeys = customFields.map((c) => `custom:${c.key}`);
    const customSet = new Set(customKeys);

    const fieldOrderResolved = [
      ...desired.filter((t) => (coreSet.has(t) && !hidden.has(t)) || customSet.has(t)),
      ...visibleCoreFields.filter((f) => !desired.includes(f)),
      ...customKeys.filter((t) => !desired.includes(t)),
    ].filter((t) => t !== "customFields");

    return {
      visibleCoreFields,
      hiddenCoreFields,
      customFields,
      fieldOrderResolved,
      formDefaults: {
        name: "",
        reference: "",
        visible: true,
        description: "",
        categories: [],
        images: [],
        price: 0,
        availability: bp.defaultAvailability || "available",
        discount: undefined,
        customFields,
        hiddenFields: [...hidden] as HideableField[],
      },
      blueprint: bp,
    };
  }

  async patchHidden(body: PatchHiddenBody): Promise<ListingBlueprint> {
    const bp = await this.get();
    let next = new Set<HideableField>(bp.hiddenFields ?? []);
    if ("set" in body) {
      next = new Set(body.set.filter((f) => BlueprintModel.isHideableField(f)));
    } else {
      for (const f of body.add ?? []) if (BlueprintModel.isHideableField(f)) next.add(f);
      for (const f of body.remove ?? []) next.delete(f);
    }
    return this.upsert({ hiddenFields: [...next] });
  }

  async createCustomField(field: DefaultCustomField): Promise<ListingBlueprint> {
    if (!field?.key?.trim() || !field.type) throw new ApiError("Key and type are required.");
    const bp = await this.get();
    const arr = [...(bp.defaultCustomFields ?? [])];
    const idx = arr.findIndex((f) => f.key === field.key);
    if (idx >= 0) arr[idx] = { ...arr[idx], ...field };
    else arr.push(field);
    return this.upsert({ defaultCustomFields: arr });
  }

  async updateCustomField(
    key: string,
    patch: Partial<DefaultCustomField> & { key?: never }
  ): Promise<ListingBlueprint> {
    const bp = await this.get();
    const arr = [...(bp.defaultCustomFields ?? [])];
    const idx = arr.findIndex((f) => f.key === key);
    if (idx < 0) throw new ApiError("Custom field not found.", 404);
    arr[idx] = { ...arr[idx], ...patch, key };
    return this.upsert({ defaultCustomFields: arr });
  }

  async deleteCustomField(key: string): Promise<ListingBlueprint> {
    const bp = await this.get();
    return this.upsert({
      defaultCustomFields: (bp.defaultCustomFields ?? []).filter((f) => f.key !== key),
      fieldOrder: (bp.fieldOrder ?? []).filter((t) => t !== `custom:${key}`),
    });
  }

  /** Upload a product image to Supabase Storage. */
  uploadImage(file: File) {
    return shopService.uploadImage(file, "listings");
  }
}

const listingBlueprintService = new ListingBlueprintService();
export default listingBlueprintService;
