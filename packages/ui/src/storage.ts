import { create } from "zustand";

export const useSaveStatus = create(() => ({ failed: false }));

export function readItem(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

export function writeItem(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}
