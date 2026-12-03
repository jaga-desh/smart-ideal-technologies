import { createContext } from 'react';

export const CompanyProfileContext = createContext({
  profile: null,
  profileConfigured: false,
  businessHours: [],
  refresh: async () => {},
});
