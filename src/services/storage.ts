import type { WardrobeItem, OutfitCombination } from '@/types/types';

const WARDROBE_KEY = 'stylesync_wardrobe';
const OUTFITS_KEY = 'stylesync_outfits';

export const wardrobeStorage = {
  getAll: (): WardrobeItem[] => {
    try {
      const data = localStorage.getItem(WARDROBE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error reading wardrobe from localStorage:', error);
      return [];
    }
  },

  getById: (id: string): WardrobeItem | null => {
    const items = wardrobeStorage.getAll();
    return items.find(item => item.id === id) || null;
  },

  add: (item: WardrobeItem): void => {
    try {
      const items = wardrobeStorage.getAll();
      items.push(item);
      localStorage.setItem(WARDROBE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
      throw new Error('Failed to save item. Storage might be full.');
    }
  },

  update: (id: string, updates: Partial<WardrobeItem>): void => {
    try {
      const items = wardrobeStorage.getAll();
      const index = items.findIndex(item => item.id === id);
      if (index !== -1) {
        items[index] = { ...items[index], ...updates };
        localStorage.setItem(WARDROBE_KEY, JSON.stringify(items));
      }
    } catch (error) {
      console.error('Error updating item in localStorage:', error);
      throw new Error('Failed to update item');
    }
  },

  delete: (id: string): void => {
    try {
      const items = wardrobeStorage.getAll();
      const filtered = items.filter(item => item.id !== id);
      localStorage.setItem(WARDROBE_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error deleting item from localStorage:', error);
      throw new Error('Failed to delete item');
    }
  },

  clear: (): void => {
    localStorage.removeItem(WARDROBE_KEY);
  }
};

export const outfitStorage = {
  getAll: (): OutfitCombination[] => {
    try {
      const data = localStorage.getItem(OUTFITS_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error reading outfits from localStorage:', error);
      return [];
    }
  },

  add: (outfit: OutfitCombination): void => {
    try {
      const outfits = outfitStorage.getAll();
      outfits.push(outfit);
      localStorage.setItem(OUTFITS_KEY, JSON.stringify(outfits));
    } catch (error) {
      console.error('Error saving outfit to localStorage:', error);
      throw new Error('Failed to save outfit');
    }
  },

  delete: (id: string): void => {
    try {
      const outfits = outfitStorage.getAll();
      const filtered = outfits.filter(outfit => outfit.id !== id);
      localStorage.setItem(OUTFITS_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Error deleting outfit from localStorage:', error);
      throw new Error('Failed to delete outfit');
    }
  },

  clear: (): void => {
    localStorage.removeItem(OUTFITS_KEY);
  }
};
