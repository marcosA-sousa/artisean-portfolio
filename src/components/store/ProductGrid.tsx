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
    <section id="produtos" className="py-16 px-4 max-w-7xl mx-auto">
      {/* Section Header */}
      <div className="text-center mb-10 animate-fade-in-up">
        <h2
          className="text-2xl md:text-3xl font-bold text-gray-800 tracking-wide uppercase mb-2"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Catálogo de Produtos
        </h2>
        <p className="text-gray-500 text-sm">
          Escolha sua peça exclusiva e peça pelo WhatsApp
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap justify-center gap-2 mb-6 animate-fade-in-up">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-5 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-300 border
              ${
                filter === cat
                  ? "bg-copper text-white border-copper shadow-md"
                  : "bg-white text-gray-500 border-gray-200 hover:border-copper hover:text-copper"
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
            className="w-full pl-11 pr-4 py-3 rounded-full border border-gray-200 bg-white
              text-sm text-gray-700 placeholder:text-gray-400
              focus:outline-none focus:ring-2 focus:ring-copper/30 focus:border-copper
              transition-all duration-300"
          />
        </div>
        <div className="relative">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="appearance-none w-full sm:w-auto px-5 py-3 pr-10 rounded-full border border-gray-200 bg-white
              text-sm text-gray-600 font-medium
              focus:outline-none focus:ring-2 focus:ring-copper/30 focus:border-copper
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
        <p className="text-center text-xs text-gray-400 mb-6">
          {filtered.length} {filtered.length === 1 ? "produto encontrado" : "produtos encontrados"}
          {priceRange.min !== priceRange.max && (
            <span className="ml-2">
              • R$ {priceRange.min.toFixed(0)} — R$ {priceRange.max.toFixed(0)}
            </span>
          )}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-2xl overflow-hidden animate-pulse">
              <div className="aspect-square bg-gray-100" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-gray-100 rounded w-3/4" />
                <div className="h-5 bg-gray-100 rounded w-1/2" />
                <div className="h-10 bg-gray-100 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg">Nenhum produto encontrado</p>
          <button
            onClick={() => {
              setSearch("");
              setFilter("todos");
              setSort("newest");
            }}
            className="mt-3 text-copper text-sm font-medium hover:underline"
          >
            Limpar filtros
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 stagger-children">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} onTrack={trackEvent} />
          ))}
        </div>
      )}
    </section>
  );
}
