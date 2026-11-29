import { del, get, set } from "idb-keyval";
import type { PersistStorage, StorageValue } from "zustand/middleware";

/**
 * Sauvegarde dans IndexedDB.
 *
 * Une partie pèse plusieurs Mo dès le premier trimestre (600 élèves et
 * toutes leurs notes) et dépasse vite la limite d'environ 5 Mo du
 * localStorage : la sauvegarde échouait alors sans prévenir. IndexedDB
 * accepte des centaines de Mo et stocke l'objet tel quel, sans JSON.
 *
 * Les anciennes sauvegardes du localStorage sont reprises au premier
 * chargement, puis supprimées.
 */
export function idbStorage<S>(): PersistStorage<S> {
  return {
    async getItem(name) {
      const valeur = await get<StorageValue<S>>(name);
      if (valeur) return valeur;
      const ancien = typeof localStorage !== "undefined" ? localStorage.getItem(name) : null;
      if (!ancien) return null;
      try {
        const parse = JSON.parse(ancien) as StorageValue<S>;
        await set(name, parse);
        localStorage.removeItem(name);
        return parse;
      } catch {
        return null;
      }
    },
    async setItem(name, value) {
      try {
        await set(name, value);
      } catch (e) {
        console.error("Sauvegarde impossible :", e);
      }
    },
    async removeItem(name) {
      await del(name);
    },
  };
}
