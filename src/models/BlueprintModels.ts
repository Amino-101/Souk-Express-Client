export type Availability = "available" | "out_of_stock" | "coming_soon";
export type CustomFieldType =
  | "string"
  | "number"
  | "boolean"
  | "date"
  | "enum"
  | "json";
export type HideableField =
  | "description"
  | "categories"
  | "images"
  | "price"
  | "availability"
  | "discount"
  | "customFields";

export type CustomFieldScope = "product" | "variant";

export type DefaultCustomField = {
  key: string;
  type: CustomFieldType;
  defaultValue?: unknown;
  unit?: string;
  options?: string[];
  scope?: CustomFieldScope;
  required?: boolean;
};

export type EffectiveCustomField = {
  key: string;
  type: CustomFieldType;
  value: unknown;
  unit: string;
  options: string[];
  scope: CustomFieldScope;
  required: boolean;
};

export type ListingBlueprint = {
  id: string | null;
  user: string;
  hiddenFields: HideableField[];
  defaultAvailability: Availability;
  allowDiscounts: boolean;
  defaultCustomFields: DefaultCustomField[];
  fieldOrder: string[];
  createdAt: string | null;
  updatedAt: string | null;
};

export type EffectiveFieldsPayload = {
  visibleCoreFields: string[];
  hiddenCoreFields: string[];
  customFields: EffectiveCustomField[];
  fieldOrderResolved: string[];
  formDefaults: {
    name: string;
    reference: string;
    visible: boolean;
    description: string;
    categories: string[];
    images: Array<{ url?: string; key?: string; alt?: string; sort?: number }>;
    price: number;
    availability: Availability;
    discount?: unknown;
    customFields: EffectiveCustomField[];
    hiddenFields: HideableField[];
  };
  blueprint: ListingBlueprint;
};

export type PatchHiddenBody =
  | { set: HideableField[] }
  | { add?: HideableField[]; remove?: HideableField[] };

export type ImagePresign = {
  url: string;
  fields: Record<string, string>;
  key: string;
  contentType: string;
  expiresIn: number;
  prefix?: string;
};

export class BlueprintModel {
  static readonly AVAILABILITY: Availability[] = [
    "available",
    "out_of_stock",
    "coming_soon",
  ];

  static readonly CUSTOM_FIELD_TYPES: CustomFieldType[] = [
    "string",
    "number",
    "boolean",
    "date",
    "enum",
    "json",
  ];

  static readonly HIDEABLE_FIELDS: HideableField[] = [
    "description",
    "categories",
    "images",
    "price",
    "availability",
    "discount",
    "customFields",
  ];

  static isHideableField(x: unknown): x is HideableField {
    return (
      typeof x === "string" && this.HIDEABLE_FIELDS.includes(x as HideableField)
    );
  }

  static isCustomFieldType(x: unknown): x is CustomFieldType {
    return (
      typeof x === "string" &&
      this.CUSTOM_FIELD_TYPES.includes(x as CustomFieldType)
    );
  }

  static isAvailability(x: unknown): x is Availability {
    return (
      typeof x === "string" && this.AVAILABILITY.includes(x as Availability)
    );
  }

  static isDefaultCustomField(v: unknown): v is DefaultCustomField {
    if (typeof v !== "object" || v === null) return false;
    const o = v as Record<string, unknown>;
    if (typeof o.key !== "string" || !o.key.trim()) return false;
    if (!this.isCustomFieldType(o.type)) return false;
    if (o.type === "enum") {
      const opts = o.options;
      if (!Array.isArray(opts) || opts.length === 0) return false;
      if (!opts.every((s) => typeof s === "string")) return false;
    }
    if (o.scope && !(o.scope === "product" || o.scope === "variant"))
      return false;
    return true;
  }

  static emptyBlueprint(user: string): ListingBlueprint {
    return {
      id: null,
      user,
      hiddenFields: [],
      defaultAvailability: "available",
      allowDiscounts: true,
      defaultCustomFields: [],
      fieldOrder: [],
      createdAt: null,
      updatedAt: null,
    };
  }

  static patchHiddenSet(values: HideableField[]): PatchHiddenBody {
    const set = (values ?? []).filter((v): v is HideableField =>
      this.isHideableField(v)
    );
    return { set };
  }
}
