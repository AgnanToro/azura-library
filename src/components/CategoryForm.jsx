import { useEffect, useState } from 'react';

const initialValues = {
  name: '',
};

export function CategoryForm({ initialData, saving, onCancel, onSubmit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setValues({ name: initialData?.name ?? '' });
    setErrors({});
  }, [initialData]);

  function validate() {
    const nextErrors = {};

    if (!values.name.trim()) {
      nextErrors.name = 'Category name is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!validate()) {
      return;
    }

    onSubmit({ name: values.name.trim() });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="category-name" className="label">
          Category name
        </label>
        <input
          id="category-name"
          className="input"
          value={values.name}
          placeholder="e.g. Business, Fiction, Technology"
          disabled={saving}
          onChange={(event) => setValues({ name: event.target.value })}
        />
        {errors.name ? <p className="error-text">{errors.name}</p> : null}
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? 'Saving...' : initialData ? 'Save changes' : 'Create category'}
        </button>
      </div>
    </form>
  );
}
