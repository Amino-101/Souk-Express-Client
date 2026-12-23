import { useState } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  useCategoriesList,
  useCreateCategory,
  useRenameCategory,
  useDeleteCategory,
} from "../../../hooks/useCategories";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";
import { Card, EmptyState, ErrorBanner, PageHeader, Spinner } from "../../../components/ui";
import { useI18n } from "../../../i18n/context";
import { useToast } from "../../../components/toastContext";

const MAX_NAME = 120;

const Categories = () => {
  const { t } = useI18n();
  const toast = useToast();
  const { data: categories = [], isLoading, error, refetch } = useCategoriesList();
  const createMut = useCreateCategory();
  const renameMut = useRenameCategory();
  const deleteMut = useDeleteCategory();

  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; name: string } | null>(null);

  const fail = (e: unknown) => toast.show(e instanceof Error ? e.message : t("common.error"), "error");

  const create = async () => {
    const name = newName.trim();
    if (!name) return;
    if (categories.some((c) => c.name.trim().toLowerCase() === name.toLowerCase())) {
      toast.show(t("cat.exists"), "error");
      return;
    }
    try {
      await createMut.mutateAsync(name);
      setNewName("");
    } catch (e) {
      fail(e);
    }
  };

  const rename = async () => {
    if (!editing) return;
    const name = editing.name.trim();
    if (!name) return;
    try {
      await renameMut.mutateAsync({ id: editing.id, name });
      setEditing(null);
    } catch (e) {
      fail(e);
    }
  };

  return (
    <div>
      <PageHeader title={t("cat.title")} subtitle={t("cat.subtitle")} />
      <ErrorBanner error={error} onRetry={() => refetch()} />

      <Card className="max-w-2xl">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <input
            aria-label={t("cat.new")}
            className="main-input flex-1"
            maxLength={MAX_NAME}
            placeholder={t("cat.placeholder")}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <button className="main-button btn-disabled inline-flex items-center gap-1" disabled={!newName.trim() || createMut.isPending}>
            <Plus className="h-4 w-4" /> {t("common.add")}
          </button>
        </form>

        <div className="mt-4">
          {isLoading ? (
            <Spinner />
          ) : categories.length === 0 ? (
            <EmptyState title={t("cat.none")}>{t("cat.noneHint")}</EmptyState>
          ) : (
            <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200">
              {categories.map((c) => (
                <li key={c.id} className="flex items-center gap-2 px-3 py-2">
                  {editing?.id === c.id ? (
                    <form
                      className="flex flex-1 items-center gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void rename();
                      }}
                    >
                      <input
                        autoFocus
                        aria-label={t("common.edit")}
                        className="main-input h-9 flex-1"
                        maxLength={MAX_NAME}
                        value={editing.name}
                        onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                        onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                      />
                      <button className="icon-button" aria-label={t("common.save")} disabled={renameMut.isPending}>
                        <Check className="h-4 w-4" />
                      </button>
                      <button type="button" className="icon-button" aria-label={t("common.cancel")} onClick={() => setEditing(null)}>
                        <X className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="flex-1 truncate font-medium">{c.name}</span>
                      <button className="icon-button" aria-label={t("common.edit")} onClick={() => setEditing({ id: c.id, name: c.name })}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button className="icon-button hover:text-rose-600" aria-label={t("common.delete")} onClick={() => setDeleting({ id: c.id, name: c.name })}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={t("cat.deleteTitle", { name: deleting?.name ?? "" })}
        description={t("cat.deleteHint")}
        confirmLabel={t("common.delete")}
        tone="danger"
        busy={deleteMut.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteMut.mutateAsync(deleting.id);
          } catch (e) {
            fail(e);
          }
          setDeleting(null);
        }}
      />
    </div>
  );
};

export default Categories;
