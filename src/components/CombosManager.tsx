import { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronUp, X } from 'lucide-react';
import { supabase, Ingredient, ComboWithIngredients } from '../lib/supabase';

type Props = {
  combos: ComboWithIngredients[];
  ingredients: Ingredient[];
  onRefresh: () => void;
};

export default function CombosManager({ combos, ingredients, onRefresh }: Props) {
  const [newComboName, setNewComboName] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [addIngredientState, setAddIngredientState] = useState<{
    comboId: string;
    ingredientId: string;
    quantity: string;
  } | null>(null);

  async function handleAddCombo() {
    if (!newComboName.trim()) return;
    await supabase.from('combos').insert({ name: newComboName.trim() });
    setNewComboName('');
    onRefresh();
  }

  async function handleDeleteCombo(id: string) {
    await supabase.from('combos').delete().eq('id', id);
    onRefresh();
  }

  async function handleAddIngredientToCombo() {
    if (!addIngredientState) return;
    const { comboId, ingredientId, quantity } = addIngredientState;
    if (!ingredientId || !quantity || Number(quantity) <= 0) return;

    await supabase.from('combo_ingredients').upsert(
      {
        combo_id: comboId,
        ingredient_id: ingredientId,
        quantity: Number(quantity),
      },
      { onConflict: 'combo_id,ingredient_id' }
    );
    setAddIngredientState(null);
    onRefresh();
  }

  async function handleRemoveIngredient(id: string) {
    await supabase.from('combo_ingredients').delete().eq('id', id);
    onRefresh();
  }

  function toggleExpand(id: string) {
    setExpanded(expanded === id ? null : id);
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Agregar Combo</h2>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Nombre del combo (ej: Combo Familiar)"
            value={newComboName}
            onChange={(e) => setNewComboName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAddCombo()}
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleAddCombo}
            disabled={!newComboName.trim()}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
          >
            <Plus size={16} />
            Agregar
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {combos.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 px-6 py-12 text-center text-gray-400 text-sm">
            No hay combos registrados. Crea el primero arriba.
          </div>
        ) : (
          combos.map((combo) => {
            const isExpanded = expanded === combo.id;
            const availableIngredients = ingredients.filter(
              (ing) => !combo.combo_ingredients.find((ci) => ci.ingredient_id === ing.id)
            );

            return (
              <div key={combo.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div
                  className="px-6 py-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => toggleExpand(combo.id)}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-gray-800">{combo.name}</span>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                      {combo.combo_ingredients.length} insumo{combo.combo_ingredients.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCombo(combo.id);
                      }}
                      className="text-gray-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                    {isExpanded ? (
                      <ChevronUp size={18} className="text-gray-400" />
                    ) : (
                      <ChevronDown size={18} className="text-gray-400" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-gray-100 px-6 py-4 space-y-4">
                    {combo.combo_ingredients.length === 0 ? (
                      <p className="text-sm text-gray-400 text-center py-2">
                        Sin insumos asignados todavia.
                      </p>
                    ) : (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-xs text-gray-400 uppercase">
                            <th className="text-left pb-2">Insumo</th>
                            <th className="text-right pb-2">Cantidad</th>
                            <th className="pb-2 w-10"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {combo.combo_ingredients.map((ci) => (
                            <tr key={ci.id}>
                              <td className="py-2 text-gray-700">{ci.ingredient?.name}</td>
                              <td className="py-2 text-right text-gray-700 font-medium">
                                {ci.quantity} {ci.ingredient?.unit}
                              </td>
                              <td className="py-2 text-right">
                                <button
                                  onClick={() => handleRemoveIngredient(ci.id)}
                                  className="text-gray-300 hover:text-red-500 transition-colors"
                                >
                                  <X size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}

                    {addIngredientState?.comboId === combo.id ? (
                      <div className="flex gap-2 pt-2">
                        <select
                          value={addIngredientState.ingredientId}
                          onChange={(e) =>
                            setAddIngredientState({ ...addIngredientState, ingredientId: e.target.value })
                          }
                          className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Seleccionar insumo</option>
                          {availableIngredients.map((ing) => (
                            <option key={ing.id} value={ing.id}>
                              {ing.name} ({ing.unit})
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          placeholder="Cantidad"
                          value={addIngredientState.quantity}
                          onChange={(e) =>
                            setAddIngredientState({ ...addIngredientState, quantity: e.target.value })
                          }
                          className="w-28 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <button
                          onClick={handleAddIngredientToCombo}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                        >
                          Guardar
                        </button>
                        <button
                          onClick={() => setAddIngredientState(null)}
                          className="border border-gray-200 text-gray-500 px-3 py-2 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() =>
                          setAddIngredientState({ comboId: combo.id, ingredientId: '', quantity: '' })
                        }
                        disabled={availableIngredients.length === 0}
                        className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 disabled:text-gray-300 disabled:cursor-not-allowed font-medium transition-colors"
                      >
                        <Plus size={14} />
                        {availableIngredients.length === 0 ? 'Todos los insumos asignados' : 'Agregar insumo'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
