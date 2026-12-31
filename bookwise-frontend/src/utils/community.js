/** Words for what readers send and how it stands, shared by their pages and the admin portal. */
export const REQUEST_STATUS = {
  BOOK: { NEW: 'Waiting for a reply', PLANNED: 'Looking for it', DONE: 'Added', DECLINED: 'Not possible' },
  SUGGESTION: { NEW: 'Waiting for a reply', PLANNED: 'Planned', DONE: 'Done', DECLINED: 'Not planned' },
};

export const CONTRIBUTION_STATUS = { WAITING: 'Being checked', ACCEPTED: 'Accepted', DECLINED: 'Not accepted' };

export const RIGHTS = {
  OWN: 'I wrote it',
  PERMISSION: 'The author or publisher gave me permission',
  PUBLIC_DOMAIN: 'It is out of copyright',
};

export const LANGUAGES = [
  ['en', 'English'], ['te', 'Telugu'], ['hi', 'Hindi'], ['ta', 'Tamil'], ['kn', 'Kannada'], ['ml', 'Malayalam'],
  ['mr', 'Marathi'], ['bn', 'Bengali'], ['gu', 'Gujarati'], ['pa', 'Punjabi'], ['ur', 'Urdu'], ['sa', 'Sanskrit'],
];
