// Client-side credentials are visible to anyone who inspects the app bundle.
// Fine for this stage of development; before shipping, proxy these calls
// through a backend so the API key/token never ship inside the app.
export const STUMPS_API_BASE_URL = 'https://api.stumpsapp.com';
export const STUMPS_API_KEY = '4492dca4-8723-11f1-8bee-36a5a91fb86c';
export const STUMPS_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjbHViaWQiOiJzcmk1NjciLCJpYXQiOjE3ODQ4NzIzNDZ9.T4A9a5PJlhyOG6rOA4IgeAF4pFYvQv2DyVx9vB4DI4M';

export const CLUB_ID = 'sri567';

// The API doesn't guarantee stable team IDs across seasons (it has changed at
// least once already), so this is only a fallback — screens resolve the
// current ID by matching TEAM_NAME against freshly-fetched match data first.
export const TEAM_NAME = 'Ragama Super Friends';
export const TEAM_ID = 'raga3899';
