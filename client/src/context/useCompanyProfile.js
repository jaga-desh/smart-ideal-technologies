import { useContext } from 'react';
import { CompanyProfileContext } from './companyProfileContext.js';

export function useCompanyProfile() {
  return useContext(CompanyProfileContext);
}
