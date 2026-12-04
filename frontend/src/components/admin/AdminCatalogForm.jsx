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
    <form className="grid min-w-0 gap-4" onSubmit={submit}>
      <h2 className="text-xl font-semibold tracking-tight">{item ? (isResource ? 'Edit resource' : 'Rename category') : 'Add ' + type}</h2>
      <div className={isResource ? 'grid min-w-0 gap-4 sm:grid-cols-2' : 'grid min-w-0 max-w-md gap-4'}>
        <label className={labelClass}>
          Name
          <input className="control" defaultValue={item?.name ?? ''} maxLength={isResource ? 150 : 120} name="name" required />
        </label>
        {isResource && (
          <>
            <label className={labelClass}>
              Website URL
              <input className="control" defaultValue={item?.url ?? ''} maxLength={2048} name="url" required type="url" />
            </label>
            <label className={labelClass + ' sm:col-span-2'}>
              Description
              <textarea className="control" defaultValue={item?.description ?? ''} maxLength={2000} name="description" required rows={3} />
            </label>
            <div className={labelClass}>
              <label htmlFor="admin-resource-category">Category</label>
              <select className="control" defaultValue={categoryId} id="admin-resource-category" name="categoryId" required>
                <option disabled value="">Choose a category</option>
                {categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </div>
            <div className={labelClass}>
              <label htmlFor="admin-resource-tags">Tags</label>
              <input aria-describedby="admin-resource-tags-help" className="control" defaultValue={item?.tags.join(', ') ?? ''} id="admin-resource-tags" maxLength={1200} name="tags" />
              <span className="text-xs font-normal text-muted" id="admin-resource-tags-help">Separate tags with commas.</span>
            </div>
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-3">
        <button className="button button-primary" disabled={saving} type="submit">
          {saving ? 'Saving…' : 'Save ' + type}
        </button>
        <button className="button button-secondary" disabled={saving} onClick={onCancel} type="button">
          Cancel
        </button>
      </div>
    </form>
  );
}
