import { useFocusEffect } from "expo-router";
import Storage from "expo-sqlite/kv-store";
import { useCallback, useState } from "react";
import { Book, Grading } from "./grades";

export function useGrading(code: string) {
  const [book, setBook] = useState<Book>({});
  useFocusEffect(useCallback(() => { Storage.getItem("grades").then((v) => setBook(JSON.parse(v ?? "{}"))); }, []));
  const save = (g: Grading) => {
    const next = { ...book, [code]: g };
    setBook(next);
    Storage.setItem("grades", JSON.stringify(next));
  };
  return [book[code] ?? { pass: "", cats: [] }, save] as const;
}
