"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, Edit3, X, Tag, ToggleLeft, ToggleRight } from "lucide-react";
import type { Coupon } from "@/types";

function CouponForm({
  coupon,
  onClose,
  onSaved,
}: {
  coupon?: Coupon | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [code, setCode] = useState(coupon?.code || "");
  const [discount, setDiscount] = useState(coupon?.discount?.toString() || "");
  const [maxUses, setMaxUses] = useState(coupon?.maxUses?.toString() || "");
  const [expiresAt, setExpiresAt] = useState(
    coupon?.expiresAt ? new Date(coupon.expiresAt).toISOString().split("T")[0] : ""
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const body = { code, discount, maxUses: maxUses || null, expiresAt: expiresAt || null };
    const url = coupon ? `/api/coupons/${coupon.id}` : "/api/coupons";
    const method = coupon ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const data = await res.json();
        alert(data.error || "Erro ao salvar");
      }
    } catch {
      alert("Erro de conexão");
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-800">
            {coupon ? "Editar Cupom" : "Novo Cupom"}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
              Código *
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper uppercase"
              placeholder="EX: VENDA20"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
              Desconto (%) *
            </label>
            <input
              type="number"
              min="1"
              max="100"
              step="1"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper"
              placeholder="10"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
              Limite de Usos (opcional)
            </label>
            <input
              type="number"
              min="1"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper"
              placeholder="Ilimitado"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1 block">
              Data de Expiração (opcional)
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-copper/20 focus:border-copper"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-lg bg-copper text-white text-sm font-semibold hover:bg-copper-light transition-colors disabled:opacity-50"
            >
              {saving ? "Salvando..." : coupon ? "Salvar" : "Criar Cupom"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);

  const loadCoupons = useCallback(async () => {
    const res = await fetch("/api/coupons");
    const data = await res.json();
    setCoupons(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const handleDelete = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir este cupom?")) return;
    await fetch(`/api/coupons/${id}`, { method: "DELETE" });
    loadCoupons();
  };

  const handleToggle = async (coupon: Coupon) => {
    await fetch(`/api/coupons/${coupon.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !coupon.active }),
    });
    loadCoupons();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Cupons</h1>
          <p className="text-sm text-gray-400">
            {coupons.length} cupons cadastrados
          </p>
        </div>
        <button
          onClick={() => {
            setEditingCoupon(null);
            setFormOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-copper text-white rounded-xl text-sm font-semibold hover:bg-copper-light transition-colors shadow-sm"
        >
          <Plus size={16} />
          Novo Cupom
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Carregando...</div>
        ) : coupons.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <Tag size={40} className="mx-auto mb-3 opacity-30" />
            <p>Nenhum cupom cadastrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100 bg-gray-50/50">
                  <th className="text-left py-3 px-4">Código</th>
                  <th className="text-center py-3 px-4">Desconto</th>
                  <th className="text-center py-3 px-4 hidden sm:table-cell">Usos</th>
                  <th className="text-center py-3 px-4 hidden md:table-cell">Expira</th>
                  <th className="text-center py-3 px-4">Status</th>
                  <th className="text-right py-3 px-4">Ações</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => {
                  const expired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
                  const exhausted = coupon.maxUses && coupon.usedCount >= coupon.maxUses;

                  return (
                    <tr
                      key={coupon.id}
                      className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <span className="font-mono font-semibold text-gray-800 bg-gray-100 px-2 py-0.5 rounded">
                          {coupon.code}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-copper">
                        {coupon.discount}%
                      </td>
                      <td className="py-3 px-4 text-center hidden sm:table-cell text-gray-600">
                        {coupon.usedCount}
                        {coupon.maxUses ? ` / ${coupon.maxUses}` : " / ∞"}
                      </td>
                      <td className="py-3 px-4 text-center hidden md:table-cell text-gray-500 text-xs">
                        {coupon.expiresAt
                          ? new Date(coupon.expiresAt).toLocaleDateString("pt-BR")
                          : "Sem limite"}
                        {expired && (
                          <span className="ml-1 text-red-500 font-medium">(expirado)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button onClick={() => handleToggle(coupon)}>
                          {coupon.active && !expired && !exhausted ? (
                            <ToggleRight size={22} className="text-green-500" />
                          ) : (
                            <ToggleLeft size={22} className="text-gray-300" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingCoupon(coupon);
                              setFormOpen(true);
                            }}
                            className="p-1.5 rounded-lg hover:bg-blue-50 text-gray-400 hover:text-blue-500 transition-colors"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            onClick={() => handleDelete(coupon.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formOpen && (
        <CouponForm
          coupon={editingCoupon}
          onClose={() => {
            setFormOpen(false);
            setEditingCoupon(null);
          }}
          onSaved={loadCoupons}
        />
      )}
    </div>
  );
}
