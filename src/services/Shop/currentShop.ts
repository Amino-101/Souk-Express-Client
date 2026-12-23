import { supabase } from "../../lib/supabase";
import { unwrap } from "../../lib/errors";

let cache: { uid: string; id: string } | null = null;

/**
 * Id of the signed-in owner's shop.
 * Catalogue tables are also readable for published shops (storefront), so
 * back-office reads must filter on it or they would include other shops' rows.
 */
export async function myShopId(): Promise<string> {
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) throw new Error("Not signed in");
  if (cache?.uid === uid) return cache.id;
  const row = unwrap(
    await supabase.from("shops").select("id").eq("owner_id", uid).single()
  ) as { id: string };
  cache = { uid, id: row.id };
  return row.id;
}
