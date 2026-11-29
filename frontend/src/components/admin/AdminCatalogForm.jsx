const controlClass = 'w-full rounded-sm border border-line bg-white px-3 py-2 text-sm text-ink';
const labelClass = 'grid gap-1.5 text-sm font-medium text-ink';

export default function AdminCatalogForm({ type, item, categories, saving, onSave, onCancel }) {
  const isResource = type === 'resource';
  const categoryId = categories.find(({ slug }) => slug === item?.category?.slug)?.id ?? '';

  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const data = { name: values.get('name') };
    if (isResource) {
      Object.assign(data, {
        url: values.get('url'),
        description: values.get('description'),
        categoryId: values.get('categoryId'),
        tags: values.get('tags').split(',').map((tag) => tag.trim()).filter(Boolean),
      });
    }
    onSave(data);
  }

  return (
    <form className="grid max-w-2xl gap-4 border-y border-line py-5" onSubmit={submit}>
      <h2 className="text-xl font-semibold tracking-tight">{item ? 'Edit ' : 'Add '}{type}</h2>
      <label className={labelClass}>
        Name
        <input className={controlClass} defaultValue={item?.name ?? ''} maxLength={isResource ? 150 : 120} name="name" required />
      </label>
      {isResource && (
        <>
          <label className={labelClass}>
            Website URL
            <input className={controlClass} defaultValue={item?.url ?? ''} maxLength={2048} name="url" required type="url" />
          </label>
          <label className={labelClass}>
            Description
            <textarea className={controlClass} defaultValue={item?.description ?? ''} maxLength={2000} name="description" required rows={3} />
          </label>
          <div className={labelClass}>
            <label htmlFor="admin-resource-category">Category</label>
            <select className={controlClass} defaultValue={categoryId} id="admin-resource-category" name="categoryId" required>
              <option disabled value="">Choose a category</option>
              {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
          </div>
          <div className={labelClass}>
            <label htmlFor="admin-resource-tags">Tags</label>
            <input aria-describedby="admin-resource-tags-help" className={controlClass} defaultValue={item?.tags.join(', ') ?? ''} id="admin-resource-tags" maxLength={1200} name="tags" />
            <span className="text-xs font-normal text-muted" id="admin-resource-tags-help">Separate tags with commas.</span>
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-3">
        <button className="cursor-pointer rounded-sm bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand/90 disabled:opacity-45" disabled={saving} type="submit">
          {saving ? 'Saving…' : 'Save ' + type}
        </button>
        <button className="cursor-pointer rounded-sm border border-line px-4 py-2 text-sm font-medium hover:bg-field disabled:opacity-45" disabled={saving} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}
