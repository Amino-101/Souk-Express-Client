import React, { useMemo, useState } from "react";
import {
  useCategoriesList,
  useCreateCategory,
  useRenameCategory,
  useDeleteCategory,
} from "../../../hooks/useCategories";
import { Modal } from "../../../components/common/Modal";
import { ConfirmDialog } from "../../../components/common/ConfirmDialog";

type SectionCardProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};
const SectionCard: React.FC<SectionCardProps> = ({
  title,
  subtitle,
  children,
}) => (
  <div className="section-card">
    <div>
      <h2 className="text-xl font-semibold text-bg-main">{title}</h2>
      {subtitle ? (
        <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
      ) : null}
    </div>
    {children}
  </div>
);

function isDefaultName(name: string) {
  return name.trim().toLowerCase() === "default";
}

const MAX_NAME = 120;

const Categories: React.FC = () => {
  const { data, isLoading, isError, error } = useCategoriesList();
  const createMut = useCreateCategory();
  const renameMut = useRenameCategory();
  const deleteMut = useDeleteCategory();

  const categories = data ?? [];

  const [newName, setNewName] = useState("");

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{
    id: string;
    current: string;
  } | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const isSubmitting =
    createMut.isPending || renameMut.isPending || deleteMut.isPending;

  const canCreate = useMemo(() => newName.trim().length > 0, [newName]);

  const onCreate = async () => {
    if (!canCreate) return;
    try {
      await createMut.mutateAsync(newName.trim());
      setNewName("");
    } catch {
      /* handled by mutation error surface below */
    }
  };

  const openRename = (id: string, current: string) => {
    if (isDefaultName(current)) return;
    setRenameTarget({ id, current });
    setRenameDraft(current);
    setRenameOpen(true);
  };

  const submitRename = async () => {
    if (!renameTarget) return;
    const next = renameDraft.trim();
    if (!next || next === renameTarget.current) {
      setRenameOpen(false);
      return;
    }
    try {
      await renameMut.mutateAsync({ id: renameTarget.id, name: next });
      setRenameOpen(false);
      setRenameTarget(null);
      setRenameDraft("");
    } catch {
      /* surfaced below */
    }
  };

  const openDelete = (id: string, name: string) => {
    if (isDefaultName(name)) return;
    setPendingDelete({ id, name });
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteMut.mutateAsync(pendingDelete.id);
    } finally {
      setDeleteOpen(false);
      setPendingDelete(null);
    }
  };

  return (
    <div className="h-fit flex flex-col items-left px-12 py-8">
      <div className="text-left mb-12">
        <h1 className="text-2xl font-semibold text-bg-main mb-1">Categories</h1>
        <p className="text-sm text-gray-500">
          Create, rename, or delete your product categories. The{" "}
          <span className="font-medium">Default</span> category cannot be
          renamed or deleted.
        </p>
        {isError ? (
          <div
            className="mt-3 inline-flex items-center gap-2 rounded bg-red-50 px-3 py-1 text-sm text-red-700"
            role="alert"
          >
            <span>
              {(error as Error)?.message || "Failed to load categories"}
            </span>
          </div>
        ) : null}
      </div>

      <SectionCard
        title="Manage Categories"
        subtitle="Use categories when creating products or filtering the catalog."
      >
        {/* Add new */}
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="flex-1">
            <label htmlFor="newCategory" className="form-label">
              New category
            </label>
            <input
              id="newCategory"
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              disabled={isSubmitting}
              className="mt-1 main-input w-full disabled:opacity-70"
              placeholder='e.g. "Men, Women, Kids ..."'
              onKeyDown={(e) => {
                if (e.key === "Enter" && canCreate) onCreate();
              }}
            />
          </div>
          <div className="pt-2 sm:pt-6">
            <button
              className="main-button disabled:opacity-60"
              onClick={onCreate}
              disabled={!canCreate || isSubmitting}
            >
              {createMut.isPending ? "Adding…" : "Add Category"}
            </button>
          </div>
        </div>

        {/* List */}
        <div className="list-surface">
          {isLoading ? (
            <div className="empty-state">Loading…</div>
          ) : categories.length === 0 ? (
            <div className="empty-state">No categories yet.</div>
          ) : (
            categories.map((c) => {
              const locked = isDefaultName(c.name);
              return (
                <div key={c.id} className="list-row">
                  {/* Left: name */}
                  <div className="flex items-center gap-2 min-w-0">
                    {locked ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="badge-muted">Default</span>
                        <span className="font-medium truncate">{c.name}</span>
                      </span>
                    ) : (
                      <span className="font-medium truncate">{c.name}</span>
                    )}
                  </div>

                  {/* Right: actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {!locked ? (
                      <button
                        className="secondary-button disabled:opacity-60"
                        onClick={() => openRename(c.id, c.name)}
                        disabled={isSubmitting}
                        title="Rename"
                      >
                        Rename
                      </button>
                    ) : null}
                    {!locked ? (
                      <button
                        className="px-3 py-2 text-sm rounded border hover:bg-red-50 text-red-600 border-red-200 transition disabled:opacity-60"
                        onClick={() => openDelete(c.id, c.name)}
                        disabled={isSubmitting}
                        title="Delete"
                      >
                        Delete
                      </button>
                    ) : (
                      <span
                        className="text-xs text-gray-400"
                        title="Default cannot be edited"
                      >
                        locked
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* mutation errors */}
        {(createMut.isError || renameMut.isError || deleteMut.isError) && (
          <div
            className="mt-4 inline-flex items-center gap-2 rounded bg-red-50 px-3 py-1 text-sm text-red-700"
            role="alert"
          >
            <span>
              {(createMut.error as Error)?.message ||
                (renameMut.error as Error)?.message ||
                (deleteMut.error as Error)?.message ||
                "Operation failed"}
            </span>
          </div>
        )}
      </SectionCard>

      {/* Rename modal */}
      <Modal
        open={renameOpen}
        onClose={() => {
          if (renameMut.isPending) return;
          setRenameOpen(false);
          setRenameTarget(null);
          setRenameDraft("");
        }}
        title="Rename category"
        description="Pick a clear, concise name."
        size="sm"
        footer={
          <>
            <button
              className="secondary-button disabled:opacity-60"
              onClick={() => {
                if (renameMut.isPending) return;
                setRenameOpen(false);
                setRenameTarget(null);
                setRenameDraft("");
              }}
              disabled={renameMut.isPending}
            >
              Cancel
            </button>
            <button
              className="main-button disabled:opacity-60"
              onClick={submitRename}
              disabled={
                renameMut.isPending ||
                !renameDraft.trim() ||
                renameDraft.trim().length > MAX_NAME
              }
            >
              {renameMut.isPending ? "Saving…" : "Save"}
            </button>
          </>
        }
      >
        <label htmlFor="renameName" className="text-sm text-gray-700">
          Name
        </label>
        <input
          id="renameName"
          data-autofocus
          type="text"
          value={renameDraft}
          onChange={(e) => setRenameDraft(e.target.value.slice(0, MAX_NAME))}
          className="mt-1 main-input"
          placeholder={renameTarget?.current || "New name"}
          onKeyDown={(e) => {
            if (e.key === "Enter") submitRename();
          }}
        />
        <div className="mt-1 text-xs text-gray-400 ml-auto text-right">
          {renameDraft.length}/{MAX_NAME}
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        open={deleteOpen}
        title="Delete category?"
        description={
          pendingDelete
            ? `“${pendingDelete.name}” will be removed. This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        tone="danger"
        busy={deleteMut.isPending}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (deleteMut.isPending) return;
          setDeleteOpen(false);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};

export default Categories;
