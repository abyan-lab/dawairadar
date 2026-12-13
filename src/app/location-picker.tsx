"use client";

import { ChevronDown, MapPin, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useClinicalLanguage } from "./clinical";
import { locationOptions, suggestLocations, type Place } from "./peshawar-location";

export function LocationPicker({ value, onChange, neighborhoods }: { value: string; onChange: (value: string) => void; neighborhoods: string[] }) {
  const { language, tr } = useClinicalLanguage();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState(false);
  const [active, setActive] = useState(-1);
  const matches = suggestLocations(locationOptions(neighborhoods), filterOptions ? value : "");
  const listId = `${id}-locations`;
  useEffect(() => {
    if (open && active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId, open]);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  function openList() {
    setOpen(true);
    setFilterOptions(false);
    setActive(-1);
  }

  function select(place: Place) {
    onChange(language === "ur" ? place.ur : place.name);
    setOpen(false);
  }

  return <div ref={root} className="relative mt-3"
    onBlur={(event) => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    onKeyDown={(event) => {
      if (event.key === "Escape") { setOpen(false); return; }
      if (event.target !== input.current) return;
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!open) { openList(); setActive(0); }
        else if (matches.length) setActive((index) => index < 0 ? event.key === "ArrowDown" ? 0 : matches.length - 1
          : (index + matches.length + (event.key === "ArrowDown" ? 1 : -1)) % matches.length);
      }
      if (event.key === "Enter" && open && matches[active]) {
        event.preventDefault();
        select(matches[active]);
      }
    }}>
    <label className="clinical-label" htmlFor={id}>{tr("Area / Neighborhood", "علاقہ یا محلہ")}</label>
    <div className="location-field mt-1">
      <input id={id} ref={input} className="clinical-input" role="combobox" aria-autocomplete="list" aria-expanded={open}
        aria-controls={listId} aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
        autoComplete="off" maxLength={100} value={value} dir="auto" placeholder={tr("Type an area, street, or landmark", "علاقہ، گلی یا قریبی جگہ لکھیں")}
        onClick={openList} onFocus={openList}
        onChange={(event) => { onChange(event.target.value); setFilterOptions(true); setActive(-1); setOpen(true); }} />
      <div className="location-field-actions">
        {value && <button type="button" className="field-icon-button" aria-label={tr("Clear location", "علاقہ صاف کریں")}
          onClick={() => { onChange(""); openList(); }}><X size={17} aria-hidden="true" /></button>}
        <button type="button" className="field-icon-button" aria-label={tr("Show Peshawar areas and landmarks", "پشاور کے علاقے اور مقامات دکھائیں")}
          aria-expanded={open} aria-controls={listId} onClick={() => { if (open) setOpen(false); else openList(); }}>
          <ChevronDown size={19} className={open ? "rotate-180" : ""} aria-hidden="true" />
        </button>
      </div>
    </div>
    {open && <div className="location-popover">
      <ul role="listbox" id={listId} aria-label={tr("Peshawar areas and landmarks", "پشاور کے علاقے اور مقامات")}>
        {matches.map((place, index) => <li key={place.name} role="presentation">
          <button type="button" role="option" tabIndex={-1} id={`${listId}-${index}`} aria-selected={index === active}
            className="location-option" onClick={() => select(place)}>
            <MapPin size={16} aria-hidden="true" /><span>{language === "ur" ? place.ur : place.name}</span>
            {place.district && <small>{language === "ur" ? locationOptions([]).find(({ name }) => name === place.district)?.ur ?? place.district : place.district}</small>}
          </button>
        </li>)}
      </ul>
      {!matches.length && <p className="p-3 text-sm text-slate-600">{tr("Use the street or landmark you typed.", "آپ اپنی لکھی ہوئی گلی یا جگہ استعمال کر سکتے ہیں۔")}</p>}
    </div>}
  </div>;
}
