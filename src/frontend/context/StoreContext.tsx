import React, { createContext, useContext, useEffect, useState } from 'react';
import { type Company } from '@/lib/types';
import { companyService } from '@/api/companyService';
import { safeStorage } from '@/lib/storage';
import { applyPalette, cachePalette, resolvePalette } from '@/lib/theme';
import { applySiteStyle, cacheSiteStyle } from '@/lib/siteStyle';

interface StoreContextType {
  companySlug?: string;
  company?: Company | null;
  loading: boolean;
  /** Replace the loaded company (e.g. after the admin saves settings) so the site updates without a reload */
  setCompany?: (company: Company) => void;
}

const StoreContext = createContext<StoreContextType>({
  companySlug: undefined,
  company: null,
  loading: true
});

export const useStore = () => useContext(StoreContext);

export const StoreProvider: React.FC<{ companySlug?: string, company?: Company | null, children: React.ReactNode }> = ({ 
  companySlug: initialSlug, 
  company: initialCompany, 
  children 
}) => {
  const [company, setCompany] = useState<Company | null>(initialCompany || null);
  const [companySlug, setCompanySlug] = useState<string | undefined>(initialSlug);
  const [loading, setLoading] = useState(!initialCompany);

  useEffect(() => {
    if (initialCompany) {
      setCompany(initialCompany);
      setCompanySlug(initialSlug);
      setLoading(false);
      return;
    }

    async function loadCurrentCompany() {
      try {
        const activeCompany = await companyService.getCurrentCompany();
        if (activeCompany) {
          setCompany(activeCompany);
          setCompanySlug(activeCompany.slug || 'eon-technology');
        } else {
          setCompanySlug('eon-technology');
        }
      } catch (error) {
        console.error("Failed to load company:", error);
        setCompanySlug('eon-technology');
      } finally {
        setLoading(false);
      }
    }

    loadCurrentCompany();
  }, [initialCompany, initialSlug]);

  // Site colors: the admin's saved palette (Theme & Colors) recolors every page and card
  useEffect(() => {
    if (!company) return;
    try {
      const colors = resolvePalette(company);
      applyPalette(colors);
      cachePalette(colors);
      applySiteStyle(company.site_style);
      cacheSiteStyle(company.site_style);
    } catch (err) {
      console.error("Failed to apply theme colors:", err);
    }
  }, [company]);

  return (
    <StoreContext.Provider value={{ companySlug, company, loading, setCompany }}>
      {children}
    </StoreContext.Provider>
  );
};
