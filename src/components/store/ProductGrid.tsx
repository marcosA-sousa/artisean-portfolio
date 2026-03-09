"use client";

import { useState, useEffect, useMemo } from "react";
import { Search, SlidersHorizontal, ChevronDown } from "lucide-react";
import ProductCard from "./ProductCard";
import type { Product } from "@/types";

export default function ProductGrid() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState("todos");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((data) => {
        setProducts(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const trackEvent = async (type: string, productId: number) => {
    try {
      await fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, productId }),
      });
    } catch {
      // Silent fail for analytics
    }
  };

  const categories = ["todos", ...new Set(products.map((p) => p.category))];

  const priceRange = useMemo(() => {
    if (products.length === 0) return { min: 0, max: 100 };
    const prices = products.map((p) => p.price);
    return { min: Math.min(...prices), max: Math.max(...prices) };
  }, [products]);

  const filtered = useMemo(() => {
    let result = products.filter((p) => {
      const matchCat = filter === "todos" || p.category === filter;
      const matchSearch =
        !search ||
        p.name
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .includes(
            search
              .toLowerCase()
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
          );
      return matchCat && matchSearch;
    });

    // Sort
    switch (sort) {
      case "price_asc":
        result = [...result].sort((a, b) => a.price - b.price);
        break;
      case "price_desc":
        result = [...result].sort((a, b) => b.price - a.price);
        break;
      case "name":
        result = [...result].sort((a, b) => a.name.localeCompare(b.name));
        break;
      // newest = default order from API (createdAt desc)
    }

    return result;
  }, [products, filter, search, sort]);

  return (
    <section id="produtos" className="py-20 px-4 max-w-7xl mx-auto">
      {/* Section Header */}
      <div className="text-center mb-12 animate-fade-in-up">
        <span className="inline-block text-wine text-xs font-semibold uppercase tracking-[0.25em] mb-3">
          Nossa Coleção
        </span>
        <h2
          className="text-2xl md:text-4xl font-bold text-wine-deep tracking-wide mb-3"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Peças Exclusivas
        </h2>
        <div className="w-12 h-0.5 bg-wine/30 mx-auto mb-4" />
        <p className="text-gray-500 text-sm max-w-md mx-auto">
          Cada joia é feita à mão com carinho e dedicação. Escolha a sua e peça pelo WhatsApp.
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap justify-center gap-2 mb-8 animate-fade-in-up">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-5 py-2.5 rounded-full text-xs font-medium uppercase tracking-wider transition-all duration-300
              ${
                filter === cat
                  ? "bg-wine-deep text-white shadow-md shadow-wine-deep/20"
                  : "bg-surface text-gray-500 border border-wine/10 hover:border-wine/40 hover:text-wine hover:shadow-sm"
              }`}
          >
            {cat === "todos" ? "Todos" : cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {/* Search + Sort */}
      <div className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto mb-10 animate-fade-in-up">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="O que você procura?"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-full border border-wine/10 bg-surface
              text-sm text-gray-700 placeholder:text-gray-400
              focus:outline-none focus:ring-2 focus:ring-wine/20 focus:border-wine
              transition-all duration-300"
          />
        </div>
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="appearance-none w-full sm:w-auto px-5 py-3 pr-10 rounded-full border border-wine/10 bg-surface
              text-sm text-gray-600 font-medium
              focus:outline-none focus:ring-2 focus:ring-wine/20 focus:border-wine
              transition-all duration-300 cursor-pointer"
          >
            <option value="newest">Mais Recentes</option>
            <option value="price_asc">Menor Preço</option>
            <option value="price_desc">Maior Preço</option>
            <option value="name">A-Z</option>
          </select>
          <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Results count */}
      {!loading && (
        <p className="text-center text-xs text-gray-400 mb-8">
          {filtered.length} {filtered.length === 1 ? "produto encontrado" : "produtos encontrados"}
          {priceRange.min !== priceRange.max && (
            <span className="ml-2 text-wine/60">
              • R$ {priceRange.min.toFixed(0)} — R$ {priceRange.max.toFixed(0)}
            </span>
          )}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-7">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="bg-surface rounded-2xl overflow-hidden">
              <div className="aspect-square animate-shimmer" />
              <div className="p-4 space-y-3">
                <div className="h-4 animate-shimmer rounded w-3/4" />
                <div className="h-5 animate-shimmer rounded w-1/2" />
                <div className="h-10 animate-shimmer rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24 text-gray-400">
          <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-4">
            <Search size={24} className="text-gray-300" />
          </div>
          <p className="text-base font-medium text-gray-500">Nenhum produto encontrado</p>
          <p className="text-sm text-gray-400 mt-1">Tente ajustar os filtros ou busca</p>
          <button
            onClick={() => {
              setSearch("");
              setFilter("todos");
              setSort("newest");
            }}
            className="mt-4 text-wine text-sm font-semibold hover:underline underline-offset-4"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-7 stagger-children">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} onTrack={trackEvent} />
          ))}
        </div>
      )}
    </section>
  );
}
