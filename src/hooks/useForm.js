import { useState } from 'react';
import { runValidation } from '../utils/validators';

/**
 * Small form helper.
 * rules: { fieldName: (value, allValues) => 'error message' | '' }
 */
export const useForm = (initialValues, rules, onSubmit) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const setValue = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: '' } : e));
  };

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    setValue(name, type === 'checkbox' ? checked : value);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setFormError('');
    const found = runValidation(values, rules);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setFormError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return { values, setValues, setValue, errors, setErrors, handleChange, handleSubmit, submitting, formError, setFormError };
};
