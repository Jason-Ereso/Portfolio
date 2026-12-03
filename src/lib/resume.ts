import data from '../../content/resume.creative.json';

export type Resume = typeof data;
/** Public copy: drops contact entries marked private (phone number). */
export function getPublicResume(): Resume {
  return { ...data, contact: data.contact.filter((c) => !data.private.includes(c)) };
}
export const RESUME_FILES = {
  pdf: '/resume/Jason_Ereso_Video_Editor_Resume.pdf',
  docx: '/resume/Jason_Ereso_Video_Editor_Resume.docx',
};
