"use client";
import { books } from "../data";
import { Binding } from "../Shared";
import { useDemo } from "./store";
import { product } from "./domain";
import s from "./Cover.module.css";

/** Small book cover for cart, checkout and order lines; reuses the catalogue Binding so printed artwork is untouched. */
export function Cover({ id, en }: { id: number; en: boolean }) {
  const demo = useDemo();
  if (books[id]) {
    return (
      <span className={s.thumb} data-cover={id}>
        <Binding i={id} />
      </span>
    );
  }
  const p = product(demo, id);
  return (
    <span className={s.thumb} data-cover={id}>
      <span className={s.plain}>
        <b>{p?.title[+en] ?? "№ " + id}</b>
      </span>
    </span>
  );
}
