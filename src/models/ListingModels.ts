export type ObjectId = string;

export type Availability = "available" | "out_of_stock" | "coming_soon";

export type ListingImage = {
  url: string;
  key?: string;
  alt?: string;
  sort?: number;
};

export type Discount = {
  type: "PERCENT" | "AMOUNT";
  value: number;
  startsAt?: string; // ISO
  endsAt?: string; // ISO
};

export type CustomField = {
  key: string;
  type: "string" | "number" | "boolean" | "date" | "enum" | "json";
  value: unknown;
  unit?: string;
  options?: string[];
  scope?: "product" | "variant";
  required?: boolean;
};

export type Listing = {
  id: ObjectId;
  user: ObjectId;
  name: string;
  reference: string;
  description?: string;
  categories: ObjectId[];
  images: ListingImage[];
  price: number;
  /** null: stock not tracked */
  stock?: number | null;
  /** null: shop default VAT rate */
  vatRate?: number | null;
  availability: Availability;
  discount?: Discount;
  customFields: CustomField[];
  visible: boolean;
  hiddenFields: string[];
  createdAt: string;
  updatedAt: string;
};

export type CreateListingPayload = Partial<
  Omit<Listing, "id" | "user" | "createdAt" | "updatedAt">
>;
export type UpdateListingPayload = Partial<CreateListingPayload>;

export type ListQuery = {
  q?: string;
  page?: number;
  limit?: number;
  category?: string | string[];
  availability?: Availability;
  visible?: boolean;
};

export type ListResponse = {
  items: Listing[];
  total: number;
  page: number;
  limit: number;
};
