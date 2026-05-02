import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Ingredient = {
  id: string;
  name: string;
  unit: string;
  created_at: string;
};

export type Combo = {
  id: string;
  name: string;
  created_at: string;
};

export type ComboIngredient = {
  id: string;
  combo_id: string;
  ingredient_id: string;
  quantity: number;
  ingredient?: Ingredient;
};

export type ComboWithIngredients = Combo & {
  combo_ingredients: ComboIngredient[];
};

export type DailySession = {
  id: string;
  session_date: string;
  cashier_name: string;
  notes: string;
  created_at: string;
};

export type SessionComboSale = {
  id: string;
  session_id: string;
  combo_id: string;
  quantity: number;
  combo?: Combo;
};

export type SessionIndividualSale = {
  id: string;
  session_id: string;
  ingredient_id: string;
  quantity: number;
  ingredient?: Ingredient;
};

export type IngredientTotal = {
  ingredient: Ingredient;
  fromCombos: number;
  fromIndividual: number;
  total: number;
};
