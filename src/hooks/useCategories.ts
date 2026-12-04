import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { categoryService } from '@/api/categoryService';
import { type Category } from '@/lib/types';
import { useStore } from '@/frontend/context/StoreContext';

export const useCategories = () => {
  const { companySlug } = useStore();
  
  const { data: dbCategories = [], isLoading: loading } = useQuery({
    queryKey: ['categories', companySlug],
    queryFn: () => categoryService.getAll({ company: companySlug }),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const allCategories = useMemo(() => {
    if (!Array.isArray(dbCategories)) return [];
    return dbCategories;
  }, [dbCategories]);

  return { categories: allCategories, loading };
};

export const useCategoryTree = () => {
  const { companySlug } = useStore();

  const { data: treeData = [], isLoading: loading } = useQuery({
    queryKey: ['category-tree', companySlug],
    queryFn: () => categoryService.getTree({ company: companySlug }),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const treeCategories = useMemo(() => {
    if (!Array.isArray(treeData)) return [];
    return treeData;
  }, [treeData]);

  return { treeCategories, loading };
};

