import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Search, Building2, Wrench, Package, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface SearchResult {
  id: string;
  name: string;
  type: 'supplier' | 'provider' | 'product';
  category?: string;
  city?: string;
  supplierId?: string;
}

const GlobalSearch = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const searchDatabase = async () => {
      if (searchQuery.trim().length < 2) {
        setResults([]);
        setShowDropdown(false);
        return;
      }

      setIsLoading(true);
      const searchTerm = `%${searchQuery.trim()}%`;

      try {
        // Search suppliers
        const suppliersPromise = supabase
          .from('supplier_profiles')
          .select('id, company_name, city, product_categories')
          .eq('verification_status', 'approved')
          .or(`company_name.ilike.${searchTerm},city.ilike.${searchTerm}`)
          .limit(5);

        // Search service providers
        const providersPromise = supabase
          .from('service_provider_profiles')
          .select('id, company_name, city, service_categories')
          .eq('verification_status', 'approved')
          .or(`company_name.ilike.${searchTerm},city.ilike.${searchTerm}`)
          .limit(5);

        // Search products
        const productsPromise = supabase
          .from('supplier_products')
          .select('id, name, category, supplier_id')
          .or(`name.ilike.${searchTerm},category.ilike.${searchTerm}`)
          .limit(5);

        const [suppliersRes, providersRes, productsRes] = await Promise.all([
          suppliersPromise,
          providersPromise,
          productsPromise
        ]);

        const combinedResults: SearchResult[] = [];

        // Add suppliers
        if (suppliersRes.data) {
          suppliersRes.data.forEach(supplier => {
            combinedResults.push({
              id: supplier.id,
              name: supplier.company_name,
              type: 'supplier',
              category: (supplier.product_categories as string[] | null)?.[0] || 'Supplier',
              city: supplier.city
            });
          });
        }

        // Add providers
        if (providersRes.data) {
          providersRes.data.forEach(provider => {
            combinedResults.push({
              id: provider.id,
              name: provider.company_name,
              type: 'provider',
              category: (provider.service_categories as string[] | null)?.[0] || 'Service Provider',
              city: provider.city
            });
          });
        }

        // Add products
        if (productsRes.data) {
          productsRes.data.forEach(product => {
            combinedResults.push({
              id: product.id,
              name: product.name,
              type: 'product',
              category: product.category,
              supplierId: product.supplier_id
            });
          });
        }

        setResults(combinedResults);
        setShowDropdown(combinedResults.length > 0);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(searchDatabase, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery]);

  const handleResultClick = (result: SearchResult) => {
    setShowDropdown(false);
    setSearchQuery('');
    
    switch (result.type) {
      case 'supplier':
        navigate(`/supplier/${result.id}`);
        break;
      case 'provider':
        navigate(`/provider/${result.id}`);
        break;
      case 'product':
        if (result.supplierId) {
          navigate(`/supplier/${result.supplierId}`);
        }
        break;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowDropdown(false);
      navigate(`/suppliers?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'supplier':
        return <Building2 className="h-4 w-4 text-primary" />;
      case 'provider':
        return <Wrench className="h-4 w-4 text-secondary" />;
      case 'product':
        return <Package className="h-4 w-4 text-accent" />;
      default:
        return <Search className="h-4 w-4" />;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'supplier':
        return 'Supplier';
      case 'provider':
        return 'Service Provider';
      case 'product':
        return 'Product';
      default:
        return type;
    }
  };

  return (
    <div className="relative flex-1 max-w-2xl mx-8" ref={dropdownRef}>
      <form onSubmit={handleSubmit}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            ref={inputRef}
            placeholder="Search products, suppliers, or services..."
            className="pl-10 h-10 pr-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => results.length > 0 && setShowDropdown(true)}
          />
          {isLoading && (
            <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
          )}
        </div>
      </form>

      {showDropdown && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          {results.map((result) => (
            <button
              key={`${result.type}-${result.id}`}
              className="w-full px-4 py-3 flex items-start gap-3 hover:bg-muted/50 transition-colors text-left border-b border-border last:border-b-0"
              onClick={() => handleResultClick(result)}
            >
              <div className="mt-0.5">
                {getIcon(result.type)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">{result.name}</p>
                <p className="text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <span className="text-xs px-1.5 py-0.5 rounded bg-muted">
                      {getTypeLabel(result.type)}
                    </span>
                    {result.category && (
                      <span className="text-xs">• {result.category}</span>
                    )}
                    {result.city && (
                      <span className="text-xs">• {result.city}</span>
                    )}
                  </span>
                </p>
              </div>
            </button>
          ))}
          
          {searchQuery.trim().length >= 2 && (
            <button
              className="w-full px-4 py-3 text-center text-sm text-primary hover:bg-muted/50 transition-colors font-medium"
              onClick={handleSubmit}
            >
              View all results for "{searchQuery}"
            </button>
          )}
        </div>
      )}

      {showDropdown && results.length === 0 && searchQuery.trim().length >= 2 && !isLoading && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-border rounded-lg shadow-lg z-50 p-4 text-center text-muted-foreground">
          No results found for "{searchQuery}"
        </div>
      )}
    </div>
  );
};

export default GlobalSearch;
