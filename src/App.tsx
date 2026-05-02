import { useState, useEffect, useCallback } from 'react';
import { Package, Layers, BarChart2 } from 'lucide-react';
import { supabase, Ingredient, ComboWithIngredients } from './lib/supabase';
import IngredientsManager from './components/IngredientsManager';
import CombosManager from './components/CombosManager';
import SessionSales from './components/SessionSales';

type Tab = 'insumos' | 'combos' | 'ventas';

export default function App() {
  const [tab, setTab] = useState<Tab>('ventas');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [combos, setCombos] = useState<ComboWithIngredients[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    const [{ data: ings }, { data: cmbs }] = await Promise.all([
      supabase.from('ingredients').select('*').order('name'),
      supabase
        .from('combos')
        .select('*, combo_ingredients(*, ingredient:ingredients(*))')
        .order('name'),
    ]);
    setIngredients(ings ?? []);
    setCombos((cmbs as ComboWithIngredients[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'ventas', label: 'Ventas', icon: <BarChart2 size={18} /> },
    { id: 'combos', label: 'Combos', icon: <Layers size={18} /> },
    { id: 'insumos', label: 'Insumos', icon: <Package size={18} /> },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Calculadora de Combos</h1>
            <p className="text-xs text-gray-400 mt-0.5">Control de insumos por turno</p>
          </div>
          <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  tab === t.id
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {t.icon}
                <span className="hidden sm:inline">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {tab === 'insumos' && (
              <IngredientsManager ingredients={ingredients} onRefresh={loadData} />
            )}
            {tab === 'combos' && (
              <CombosManager combos={combos} ingredients={ingredients} onRefresh={loadData} />
            )}
            {tab === 'ventas' && <SessionSales combos={combos} ingredients={ingredients} />}
          </>
        )}
      </main>
    </div>
  );
}
