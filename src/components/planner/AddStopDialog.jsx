import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Plus, Search } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { attractions, attractionsFor } from "../../data/attractions";
import { destinations } from "../../data/destinations";
import { duration, inr } from "../../lib/format";
import { apiGet } from "../../lib/api";

/**
 * Add-stop picker. Curated attractions load instantly; typing searches the
 * real places index (OpenStreetMap by default, Google Places when configured)
 * so any Indian town, temple, museum or café can be added.
 */
export default function AddStopDialog({ open, onClose, onAdd, dayLabel, initialDestination }) {
  const [place, setPlace] = useState(initialDestination || "Fort Kochi");
  const [term, setTerm] = useState("");
  const [added, setAdded] = useState([]);
  const [live, setLive] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef(null);

  const curated = useMemo(() => attractionsFor(place), [place]);
  const centre = useMemo(() => {
    const match = destinations.find(
      (d) => d.name.toLowerCase() === String(place).toLowerCase() || d.slug === place,
    );
    return match ? { lat: match.lat, lng: match.lng } : null;
  }, [place]);

  useEffect(() => {
    if (!open) return;
    setAdded([]);
    setTerm("");
    setLive(null);
    setError("");
  }, [open]);

  useEffect(() => {
    const q = term.trim();
    if (!open || q.length < 2) {
      setLive(null);
      setLoading(false);
      return undefined;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError("");
    const timer = setTimeout(() => {
      apiGet(
        "/places/search",
        {
          q,
          lat: centre?.lat,
          lng: centre?.lng,
          radius: centre ? 12000 : undefined,
          limit: 24,
        },
        controller.signal,
      )
        .then((data) => {
          setLive(data.places || []);
          setLoading(false);
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          setError(err.message || "Live place search failed.");
          setLive([]);
          setLoading(false);
        });
    }, 380);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [term, centre, open]);

  const results = useMemo(() => {
    if (term.trim().length >= 2 && live) {
      return live.map((p) => ({
        key: p.id,
        name: p.name,
        category: p.category,
        lat: p.lat,
        lng: p.lng,
        address: p.address,
        fee: null,
        duration: 60,
        source: p.source,
        sourceId: p.sourceId,
        summary: p.address || `${p.category} · found on ${p.source === "google" ? "Google Places" : "OpenStreetMap"}`,
        live: true,
      }));
    }
    const needle = term.trim().toLowerCase();
    const base = needle
      ? curated.filter((a) => `${a.name} ${a.category} ${a.summary}`.toLowerCase().includes(needle))
      : curated;
    return base.map((a) => ({
      key: a.id,
      name: a.name,
      category: a.category,
      lat: a.lat,
      lng: a.lng,
      fee: a.fee,
      duration: a.duration,
      source: "yatrao",
      sourceId: a.id,
      summary: a.summary,
      destination: a.destination,
      live: false,
    }));
  }, [term, live, curated]);

  const close = () => {
    setAdded([]);
    setTerm("");
    onClose();
  };

  const add = (item) => {
    onAdd({
      name: item.name,
      category: item.category,
      lat: item.lat,
      lng: item.lng,
      fee: item.fee,
      duration: item.duration,
      address: item.address,
      source: item.source,
      sourceId: item.sourceId,
      destination: item.destination,
    });
    setAdded((prev) => [...prev, item.key]);
  };

  return (
    <Modal
      open={open}
      onClose={close}
      size="lg"
      title={dayLabel ? `Add a stop to ${dayLabel}` : "Add a stop"}
      description="Search any place in India, or pick from the curated shortlist for this destination."
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11.5px] text-muted">
            {added.length ? `${added.length} added to this day` : "Nothing added yet"}
          </p>
          <Button onClick={close} size="sm">
            Done
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="sm:w-48">
          <label className="label" htmlFor="stop-place">
            Start from
          </label>
          <select
            id="stop-place"
            className="input"
            value={place}
            onChange={(event) => {
              setPlace(event.target.value);
              setTerm("");
              setLive(null);
            }}
          >
            {destinations.map((d) => (
              <option key={d.slug} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex-1">
          <label className="label" htmlFor="stop-search">
            Search places
          </label>
          <div className="relative">
            <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              id="stop-search"
              className="input pr-8 pl-8"
              placeholder="Beach, temple, museum, café…"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              data-autofocus
            />
            {loading && (
              <Loader2 size={14} className="absolute top-1/2 right-3 -translate-y-1/2 animate-spin text-sage" />
            )}
          </div>
        </div>
      </div>

      {error && (
        <p className="mt-2 text-[11.5px] font-medium text-[#a4471f]" role="alert">
          {error} Showing the curated list instead.
        </p>
      )}

      <ul className="mt-4 max-h-[46vh] divide-y divide-line overflow-y-auto rounded-[10px] border border-line">
        {results.map((item) => {
          const isAdded = added.includes(item.key);
          return (
            <li key={item.key} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-ink">{item.name}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {item.category}
                  {item.live
                    ? ""
                    : ` · ${duration(item.duration)} · ${item.fee ? inr(item.fee) : "free"}`}
                  {item.destination ? ` · ${item.destination}` : ""}
                </p>
                <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{item.summary}</p>
              </div>
              <Button
                size="xs"
                variant={isAdded ? "soft" : "secondary"}
                onClick={() => add(item)}
                disabled={isAdded}
                aria-label={`Add ${item.name}`}
              >
                {isAdded ? <Check size={12} /> : <Plus size={12} />}
                {isAdded ? "Added" : "Add"}
              </Button>
            </li>
          );
        })}
        {!results.length && !loading && (
          <li className="p-5 text-center text-[12.5px] text-muted">
            {term.trim().length >= 2
              ? `No places match “${term}” near ${place}. Try a different spelling, or search from another destination.`
              : `No curated places for ${place} yet — search by name to find real places nearby.`}
          </li>
        )}
      </ul>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        {term.trim().length >= 2 && live
          ? `${results.length} places from ${live?.[0]?.source === "google" ? "Google Places" : "OpenStreetMap"}, sorted by relevance. Opening hours, entry fees and visit lengths are often unlisted there — we leave them blank rather than guessing.`
          : `${attractions.length} curated places, with typical visit lengths and entry estimates. Live search covers any Indian destination.`}
      </p>
    </Modal>
  );
}
