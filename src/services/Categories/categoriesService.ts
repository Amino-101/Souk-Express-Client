import { myShopId } from "../Shop/currentShop";
import { supabase } from "../../lib/supabase";
import { unwrap } from "../../lib/errors";

export { ApiError } from "../../lib/errors";

export type Category = { id: string; name: string };

export class CategoriesService {
  async list(): Promise<Category[]> {
    return unwrap(
      await supabase.from("categories").select("id, name").eq("shop_id", await myShopId()).order("sort").order("name")
    ) as Category[];
  }

  async create(name: string): Promise<Category> {
    return unwrap(
      await supabase.from("categories").insert({ name: name.trim() }).select("id, name").single()
    ) as Category;
  }

  async rename(id: string, name: string): Promise<Category> {
    return unwrap(
      await supabase
        .from("categories")
        .update({ name: name.trim() })
        .eq("id", id)
        .select("id, name")
        .single()
    ) as Category;
  }

  async remove(id: string): Promise<Category> {
    return unwrap(
      await supabase.from("categories").delete().eq("id", id).select("id, name").single()
    ) as Category;
  }
}

const categoriesService = new CategoriesService();
export default categoriesService;
