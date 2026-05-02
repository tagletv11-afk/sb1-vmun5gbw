import { useState } from 'react';
import { Plus, Trash2, CreditCard as Edit2, Check, X } from 'lucide-react';
import { supabase, Ingredient } from '../lib/supabase';

type Props = {
  ingredients: Ingredient[];
  onRefresh: () => void;
};

export default function IngredientsManager({ ingredients, onRefresh }: Props) {
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleAdd() {
    if (!newName.trim()) return;
    setLoading(true);
    await supabase.from('ingredients').insert({
      name: newName.trim(),
      unit: newUnit.trim() || 'unidad',
    });
    setNewName('');
    setNewUnit('');
    setLoading(false);
    onRefresh();
  }

  async function handleDelete(id: string) {
    await supabase.from('ingredients').delete().eq('id', id);
    onRefresh();
  }

  function startEdit(ing: Ingredient) {
    setEditingId(ing.id);
    setEditName(ing.name);
    setEditUnit(ing.unit);
  }

  async function handleSaveEdit(id: string) {
    await supabase
      .from('ingredients')
      .update({ name: editName.trim(), unit: editUnit.trim() || 'unidad' })
      .eq('id', id);
    setEditingId(null);
    onRefresh();
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Agregar Insumo</h2>
        <div className="flex gap-3">
          <input
            type="text"
            placeholder="Nombre del insumo (ej: Canastilla)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <input
            type="text"
            placeholder="Unidad (ej: pza)"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            className="w-32 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={handleAdd}
            disabled={loading || !newName.trim()}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
          >
            <Plus size={16} />
            Agregar
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">
            Insumos ({ingredients.length})
          </h2>
        </div>
        {ingredients.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-400 text-sm">
            No hay insumos registrados. Agrega el primero arriba.
          </div>
        ) : (
          <ul className="divide-y divide-gray-50">
            {ingredients.map((ing) => (
              <li key={ing.id} className="px-6 py-4 flex items-center gap-4">
                {editingId === ing.id ? (
                  <>
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      value={editUnit}
                      onChange={(e) => setEditUnit(e.target.value)}
                      className="w-28 border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      onClick={() => handleSaveEdit(ing.id)}
                      className="text-green-600 hover:text-green-700 p-1 rounded-lg hover:bg-green-50 transition-colors"
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium text-gray-800">{ing.name}</span>
                    <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
                      {ing.unit}
                    </span>
                    <button
                      onClick={() => startEdit(ing)}
                      className="text-gray-400 hover:text-blue-600 p-1 rounded-lg hover:bg-blue-50 transition-colors"
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(ing.id)}
                      className="text-gray-400 hover:text-red-500 p-1 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
