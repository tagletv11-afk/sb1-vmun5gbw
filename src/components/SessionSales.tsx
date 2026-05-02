import { useState, useEffect, useCallback } from 'react';
import { Plus, Calculator, ChevronDown } from 'lucide-react';
import { supabase, Ingredient, ComboWithIngredients, DailySession, IngredientTotal } from '../lib/supabase';

type Props = {
  combos: ComboWithIngredients[];
  ingredients: Ingredient[];
};

type ComboSaleEntry = {
  comboId: string;
  comboName: string;
  quantity: string;
};

type IndividualSaleEntry = {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  quantity: string;
};

export default function SessionSales({ combos, ingredients }: Props) {
  const [sessions, setSessions] = useState<DailySession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [cashierName, setCashierName] = useState('');
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().split('T')[0]);
  const [creatingSession, setCreatingSession] = useState(false);

  const [comboSales, setComboSales] = useState<ComboSaleEntry[]>([]);
  const [individualSales, setIndividualSales] = useState<IndividualSaleEntry[]>([]);
  const [totals, setTotals] = useState<IngredientTotal[]>([]);
  const [saving, setSaving] = useState(false);

  const loadSessions = useCallback(async () => {
    const { data } = await supabase
      .from('daily_sessions')
      .select('*')
      .order('session_date', { ascending: false })
      .order('created_at', { ascending: false });
    setSessions(data ?? []);
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const loadSessionData = useCallback(
    async (sessionId: string) => {
      const { data: comboData } = await supabase
        .from('session_combo_sales')
        .select('*, combo:combos(name)')
        .eq('session_id', sessionId);

      const { data: individualData } = await supabase
        .from('session_individual_sales')
        .select('*, ingredient:ingredients(name, unit)')
        .eq('session_id', sessionId);

      const existingCombos = new Set((comboData ?? []).map((r) => r.combo_id));
      const existingIngredients = new Set((individualData ?? []).map((r) => r.ingredient_id));

      const comboEntries: ComboSaleEntry[] = combos.map((c) => ({
        comboId: c.id,
        comboName: c.name,
        quantity: existingCombos.has(c.id)
          ? String(comboData!.find((r) => r.combo_id === c.id)!.quantity)
          : '0',
      }));

      const ingEntries: IndividualSaleEntry[] = ingredients.map((ing) => ({
        ingredientId: ing.id,
        ingredientName: ing.name,
        unit: ing.unit,
        quantity: existingIngredients.has(ing.id)
          ? String(individualData!.find((r) => r.ingredient_id === ing.id)!.quantity)
          : '0',
      }));

      setComboSales(comboEntries);
      setIndividualSales(ingEntries);
      setTotals([]);
    },
    [combos, ingredients]
  );

  useEffect(() => {
    if (selectedSessionId) {
      loadSessionData(selectedSessionId);
    } else {
      setComboSales(combos.map((c) => ({ comboId: c.id, comboName: c.name, quantity: '0' })));
      setIndividualSales(
        ingredients.map((ing) => ({
          ingredientId: ing.id,
          ingredientName: ing.name,
          unit: ing.unit,
          quantity: '0',
        }))
      );
      setTotals([]);
    }
  }, [selectedSessionId, combos, ingredients, loadSessionData]);

  async function handleCreateSession() {
    if (!cashierName.trim()) return;
    setCreatingSession(true);
    const { data } = await supabase
      .from('daily_sessions')
      .insert({ session_date: sessionDate, cashier_name: cashierName.trim() })
      .select()
      .single();
    if (data) {
      await loadSessions();
      setSelectedSessionId(data.id);
    }
    setCreatingSession(false);
  }

  async function handleSave() {
    if (!selectedSessionId) return;
    setSaving(true);

    for (const entry of comboSales) {
      const qty = Number(entry.quantity) || 0;
      await supabase.from('session_combo_sales').upsert(
        { session_id: selectedSessionId, combo_id: entry.comboId, quantity: qty },
        { onConflict: 'session_id,combo_id' }
      );
    }

    for (const entry of individualSales) {
      const qty = Number(entry.quantity) || 0;
      await supabase.from('session_individual_sales').upsert(
        { session_id: selectedSessionId, ingredient_id: entry.ingredientId, quantity: qty },
        { onConflict: 'session_id,ingredient_id' }
      );
    }

    calculateTotals();
    setSaving(false);
  }

  function calculateTotals() {
    const map = new Map<
      string,
      { ingredient: Ingredient; fromCombos: number; fromIndividual: number }
    >();

    for (const ing of ingredients) {
      map.set(ing.id, { ingredient: ing, fromCombos: 0, fromIndividual: 0 });
    }

    for (const sale of comboSales) {
      const qty = Number(sale.quantity) || 0;
      if (qty === 0) continue;
      const combo = combos.find((c) => c.id === sale.comboId);
      if (!combo) continue;
      for (const ci of combo.combo_ingredients) {
        const entry = map.get(ci.ingredient_id);
        if (entry) {
          entry.fromCombos += qty * ci.quantity;
        }
      }
    }

    for (const sale of individualSales) {
      const qty = Number(sale.quantity) || 0;
      if (qty === 0) continue;
      const entry = map.get(sale.ingredientId);
      if (entry) {
        entry.fromIndividual += qty;
      }
    }

    const result: IngredientTotal[] = [];
    for (const [, v] of map) {
      const total = v.fromCombos + v.fromIndividual;
      if (total > 0) {
        result.push({ ...v, total });
      }
    }

    setTotals(result);
  }

  const selectedSession = sessions.find((s) => s.id === selectedSessionId);

  return (
    <div className="space-y-6">
      {/* Session selector */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Turno / Caja</h2>
        <div className="space-y-4">
          <div className="flex gap-3 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Nombre cajero</label>
              <input
                type="text"
                value={cashierName}
                onChange={(e) => setCashierName(e.target.value)}
                placeholder="Nombre del cajero"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">Fecha</label>
              <input
                type="date"
                value={sessionDate}
                onChange={(e) => setSessionDate(e.target.value)}
                className="border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <button
              onClick={handleCreateSession}
              disabled={creatingSession || !cashierName.trim()}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 transition-colors"
            >
              <Plus size={16} />
              Nuevo turno
            </button>
          </div>

          {sessions.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">
                Cargar turno existente
              </label>
              <div className="relative">
                <select
                  value={selectedSessionId}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none pr-10"
                >
                  <option value="">-- Seleccionar turno --</option>
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.session_date} — {s.cashier_name || 'Sin nombre'}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3 top-3 text-gray-400 pointer-events-none" />
              </div>
            </div>
          )}
        </div>
      </div>

      {(selectedSessionId || combos.length > 0) && (
        <>
          {selectedSession && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl px-5 py-3 text-sm text-blue-700 font-medium">
              Turno: {selectedSession.cashier_name} — {selectedSession.session_date}
            </div>
          )}

          {/* Combo sales */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Combos Vendidos</h2>
            {combos.length === 0 ? (
              <p className="text-sm text-gray-400">No hay combos configurados. Ve a la seccion de Combos.</p>
            ) : (
              <div className="space-y-3">
                {comboSales.map((entry) => (
                  <div key={entry.comboId} className="flex items-center gap-4">
                    <label className="flex-1 text-sm font-medium text-gray-700">{entry.comboName}</label>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setComboSales((prev) =>
                            prev.map((e) =>
                              e.comboId === entry.comboId
                                ? { ...e, quantity: String(Math.max(0, Number(e.quantity) - 1)) }
                                : e
                            )
                          )
                        }
                        className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors font-bold text-lg leading-none flex items-center justify-center"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={entry.quantity}
                        onChange={(e) =>
                          setComboSales((prev) =>
                            prev.map((ent) =>
                              ent.comboId === entry.comboId ? { ...ent, quantity: e.target.value } : ent
                            )
                          )
                        }
                        className="w-20 border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        onClick={() =>
                          setComboSales((prev) =>
                            prev.map((e) =>
                              e.comboId === entry.comboId
                                ? { ...e, quantity: String(Number(e.quantity) + 1) }
                                : e
                            )
                          )
                        }
                        className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors font-bold text-lg leading-none flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Individual sales */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Ventas Individuales de Insumos</h2>
            {ingredients.length === 0 ? (
              <p className="text-sm text-gray-400">No hay insumos configurados. Ve a la seccion de Insumos.</p>
            ) : (
              <div className="space-y-3">
                {individualSales.map((entry) => (
                  <div key={entry.ingredientId} className="flex items-center gap-4">
                    <label className="flex-1 text-sm font-medium text-gray-700">
                      {entry.ingredientName}
                      <span className="text-xs text-gray-400 ml-1.5">({entry.unit})</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setIndividualSales((prev) =>
                            prev.map((e) =>
                              e.ingredientId === entry.ingredientId
                                ? { ...e, quantity: String(Math.max(0, Number(e.quantity) - 1)) }
                                : e
                            )
                          )
                        }
                        className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors font-bold text-lg leading-none flex items-center justify-center"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={entry.quantity}
                        onChange={(e) =>
                          setIndividualSales((prev) =>
                            prev.map((ent) =>
                              ent.ingredientId === entry.ingredientId
                                ? { ...ent, quantity: e.target.value }
                                : ent
                            )
                          )
                        }
                        className="w-20 border border-gray-200 rounded-lg px-3 py-1.5 text-sm text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        onClick={() =>
                          setIndividualSales((prev) =>
                            prev.map((e) =>
                              e.ingredientId === entry.ingredientId
                                ? { ...e, quantity: String(Number(e.quantity) + 1) }
                                : e
                            )
                          )
                        }
                        className="w-8 h-8 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors font-bold text-lg leading-none flex items-center justify-center"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={handleSave}
            disabled={saving || !selectedSessionId}
            className="w-full bg-blue-600 text-white py-3.5 rounded-2xl font-semibold text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors shadow-sm"
          >
            <Calculator size={18} />
            {saving ? 'Guardando...' : selectedSessionId ? 'Guardar y Calcular Totales' : 'Selecciona o crea un turno primero'}
          </button>

          {/* Totals */}
          {totals.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 bg-gray-800">
                <h2 className="text-lg font-semibold text-white">Resumen del Turno</h2>
                <p className="text-xs text-gray-400 mt-0.5">Total de insumos usados en la operacion</p>
              </div>
              <div className="divide-y divide-gray-50">
                {totals.map(({ ingredient, fromCombos, fromIndividual, total }) => (
                  <div key={ingredient.id} className="px-6 py-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-gray-800">{ingredient.name}</p>
                        <div className="flex gap-4 mt-1.5">
                          <span className="text-xs text-gray-500">
                            De combos:{' '}
                            <span className="font-medium text-gray-700">
                              {fromCombos} {ingredient.unit}
                            </span>
                          </span>
                          <span className="text-xs text-gray-500">
                            Individual:{' '}
                            <span className="font-medium text-gray-700">
                              {fromIndividual} {ingredient.unit}
                            </span>
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl font-bold text-blue-600">{total}</span>
                        <span className="text-sm text-gray-400 ml-1">{ingredient.unit}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
