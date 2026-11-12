import React, { useState } from 'react';
import { X, Trash2, FolderPlus } from 'lucide-react';
import { Can, PERMISSIONS } from '../access-control/index.js';

export function CategoryManagerModal({
  isOpen,
  onClose,
  categories,
  onCreateCategory,
  onDeleteCategory
}) {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const parentMap = Object.fromEntries((categories || []).map((c) => [c.id, c.name]));

  async function handleCreate(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await onCreateCategory({
        name: name.trim(),
        parentId: parentId || null,
        description: description.trim() || undefined
      });
      setName('');
      setParentId('');
      setDescription('');
    } catch (err) {
      setError(err.message || 'Failed to create category');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(categoryId) {
    setError(null);
    try {
      await onDeleteCategory(categoryId);
    } catch (err) {
      setError(err.message || 'Unable to delete category');
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-xl border border-slate-800 bg-slate-900 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Manage Categories &amp; Subcategories</h2>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <Can permission={PERMISSIONS.PRODUCTS_CATEGORIES_MANAGE}>
            <form onSubmit={handleCreate} className="space-y-3 p-4 rounded-lg bg-slate-950 border border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <FolderPlus className="w-3.5 h-3.5 text-sky-400" />
                <span>New Category</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Category name"
                  className="px-3 py-2 text-sm bg-slate-900 border border-slate-800 rounded-lg text-white focus:outline-none focus:border-sky-500"
                />
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="px-3 py-2 text-sm bg-slate-900 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-sky-500"
                >
                  <option value="">Top-level Category</option>
                  {(categories || [])
                    .filter((c) => !c.parent_id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        Subcategory of: {c.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 disabled:opacity-50"
                >
                  {submitting ? 'Adding...' : 'Add Category'}
                </button>
              </div>
            </form>
          </Can>

          <div className="space-y-2">
            {(categories || []).length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No categories configured yet.</p>
            ) : (
              categories.map((cat) => (
                <div
                  key={cat.id}
                  className="px-4 py-2.5 rounded-lg border border-slate-800 bg-slate-950/60 flex items-center justify-between text-sm"
                >
                  <div>
                    <span className="font-medium text-white">{cat.name}</span>
                    {cat.parent_id && parentMap[cat.parent_id] && (
                      <span className="ml-2 text-xs text-slate-400">
                        in {parentMap[cat.parent_id]}
                      </span>
                    )}
                  </div>
                  <Can permission={PERMISSIONS.PRODUCTS_CATEGORIES_MANAGE}>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat.id)}
                      title="Delete unused category"
                      className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </Can>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
