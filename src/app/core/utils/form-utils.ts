export function cloneFormData(formData: FormData): FormData {
  const newFormData = new FormData();
  formData.forEach((value, key) => {
    newFormData.append(key, value);
  });
  return newFormData;
}
export const formDataToObject = (formData: FormData): Record<string, FormDataEntryValue> => {
  return Object.fromEntries(formData.entries());
};