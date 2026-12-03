import data from '../../content/resume.creative.json';

export type Resume = typeof data;
/** Public resume. The phone number lives in content/resume.private.json (gitignored, PDF/DOCX builds only). */
export function getPublicResume(): Resume {
  return data;
}
export const RESUME_FILES = {
  pdf: '/resume/Jason_Ereso_Video_Editor_Resume.pdf',
  docx: '/resume/Jason_Ereso_Video_Editor_Resume.docx',
};
