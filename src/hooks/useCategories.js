import { useEffect, useState } from 'react';
import { categoryService } from '../services/categoryService';

let cache = null;

// Loads the category tree once and shares it between components.
export const useCategories = () => {
  const [tree, setTree] = useState(cache || []);
  useEffect(() => {
    let live = true;
    categoryService.getTree().then((t) => {
      cache = t;
      if (live) setTree(t);
    });
    return () => {
      live = false;
    };
  }, []);
  return tree;
};

export const resetCategoryCache = () => {
  cache = null;
};
