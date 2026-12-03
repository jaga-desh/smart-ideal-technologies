import { useCallback, useEffect, useState } from 'react';
import { CompanyProfileContext } from './companyProfileContext.js';

export function CompanyProfileProvider({ children }) {
  const [data, setData] = useState({ profile: null, profileConfigured: false, businessHours: [] });

  const refresh = useCallback(async () => {
    try {
      const response = await fetch('/api/company-profile', { cache: 'no-store' });
      if (!response.ok) return;
      const result = await response.json();
      setData({
        profile: result.profile ?? null,
        profileConfigured: Boolean(result.profileConfigured),
        businessHours: result.businessHours ?? [],
      });
    } catch {
      // Existing approved copy and placeholders remain visible if the API is unavailable.
    }
  }, []);

  useEffect(() => {
    refresh();
    function onProfileUpdate(event) {
      if (event.key === 'sit-company-profile-updated') refresh();
    }
    window.addEventListener('storage', onProfileUpdate);
    return () => window.removeEventListener('storage', onProfileUpdate);
  }, [refresh]);

  return (
    <CompanyProfileContext.Provider value={{ ...data, refresh }}>
      {children}
    </CompanyProfileContext.Provider>
  );
}
