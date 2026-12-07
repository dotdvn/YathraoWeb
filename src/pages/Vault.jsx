import { useMemo, useRef, useState } from "react";
import {
  BedDouble,
  Check,
  Copy,
  FileText,
  ImagePlus,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Ticket,
  Trash2,
  Upload,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import EmptyState from "../components/ui/EmptyState";
import { useTrip } from "../context/TripContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { uploadTripImage } from "../lib/firebaseStorage";
import { inr } from "../lib/format";
import cx from "../lib/cx";

const TYPES = [
  "Train ticket",
  "Bus ticket",
  "Flight ticket",
  "Hotel confirmation",
  "Booking reference",
  "Travel document",
  "Note",
  "Emergency contact",
];

const ICONS = {
  "Train ticket": Ticket,
  "Bus ticket": Ticket,
  "Flight ticket": Ticket,
  "Hotel confirmation": BedDouble,
  "Booking reference": FileText,
  "Travel document": FileText,
  Note: FileText,
  "Emergency contact": FileText,
};

const GROUPS = [
  { id: "travel", label: "Travel tickets", types: ["Train ticket", "Bus ticket", "Flight ticket"] },
  { id: "stay", label: "Stay confirmations", types: ["Hotel confirmation"] },
  { id: "references", label: "References & documents", types: ["Booking reference", "Travel document"] },
  { id: "notes", label: "Notes & contacts", types: ["Note", "Emergency contact"] },
];

const blank = {
  title: "",
  type: "Hotel confirmation",
  reference: "",
  date: "",
  notes: "",
  fileName: null,
  url: null,
};

export default function Vault() {
  const { trip, setDocuments } = useTrip();
  const { user } = useAuth();
  const toast = useToast();
  const fileRef = useRef(null);
  const [term, setTerm] = useState("");
  const [form, setForm] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState(null);

  const documents = trip.documents || [];

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return documents;
    return documents.filter((item) =>
      `${item.title} ${item.type} ${item.reference} ${item.notes}`.toLowerCase().includes(needle),
    );
  }, [documents, term]);

  const save = async () => {
    if (!form?.title?.trim()) {
      toast("Give the document a title so you can find it later.", "error");
      return;
    }
    let url = form.url;
    let fileName = form.fileName;
    const file = fileRef.current?.files?.[0];
    if (file) {
      if (!user) {
        toast("Sign in to attach a photo of a document. The details can still be saved.", "info");
      } else if (trip.id === "draft") {
        toast("Save the trip to My Trips first, then attach the photo.", "info");
      } else {
        setUploading(true);
        try {
          url = await uploadTripImage(trip.id, file);
          fileName = file.name;
        } catch (error) {
          toast(error.message || "Could not upload that photo.", "error");
          setUploading(false);
          return;
        } finally {
          setUploading(false);
        }
      }
    }

    const next = {
      id: form.id || `doc_${Date.now()}`,
      title: form.title.trim(),
      type: form.type,
      reference: form.reference.trim(),
      date: form.date || null,
      notes: form.notes.trim(),
      fileName,
      url,
      createdAt: form.createdAt || new Date().toISOString(),
    };
    setDocuments((prev) => {
      const list = prev || [];
      return form.id ? list.map((item) => (item.id === form.id ? next : item)) : [next, ...list];
    });
    setForm(null);
    if (fileRef.current) fileRef.current.value = "";
    toast(form.id ? "Document updated." : "Document added to your private vault.");
  };

  const remove = (item) => {
    setDocuments((prev) => (prev || []).filter((entry) => entry.id !== item.id));
    toast(`${item.title} removed.`);
  };

  const copy = async (item) => {
    try {
      await navigator.clipboard.writeText(item.reference);
      setCopied(item.id);
      setTimeout(() => setCopied(null), 1600);
      toast("Reference copied.");
    } catch {
      toast("Could not copy automatically. Select the reference and copy it manually.", "error");
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Travel vault"
        title="Tickets, references and"
        accent="the boring bits"
        description="One place for the confirmation numbers you will actually need at a counter. Stored with the trip; photos are only visible to the signed-in owner."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Travel vault" }]}
        action={
          <>
            <Badge tone={user ? "forest" : "neutral"}>
              <Lock size={9} /> {user ? "Owner-only access" : "Local only until you sign in"}
            </Badge>
            <Button size="sm" onClick={() => setForm({ ...blank })}>
              <Plus size={13} /> Add document
            </Button>
          </>
        }
      />

      <section className="mx-auto max-w-[1360px] px-5 py-7 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[1.6fr_0.8fr]">
          <div>
            <div className="surface flex flex-wrap items-center gap-3 p-3">
              <label className="flex flex-1 items-center gap-2 px-1" htmlFor="vault-search">
                <Search size={14} className="text-muted" />
                <input
                  id="vault-search"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="Search a booking, a hotel or a reference"
                  className="w-full bg-transparent py-1 text-[12.5px] text-ink outline-none placeholder:text-muted/70"
                />
              </label>
              <span className="text-[10.5px] text-muted">
                {documents.length} {documents.length === 1 ? "item" : "items"}
              </span>
            </div>

            {!documents.length ? (
              <div className="mt-4">
                <EmptyState
                  icon={ShieldCheck}
                  title="The vault is empty"
                  action={
                    <Button size="sm" onClick={() => setForm({ ...blank })}>
                      <Plus size={13} /> Add your first document
                    </Button>
                  }
                >
                  Add a train PNR, a hotel confirmation number or the phone number of the homestay. Keep
                  it with the trip instead of in a screenshot folder.
                </EmptyState>
              </div>
            ) : (
              <div className="mt-4 space-y-5">
                {GROUPS.map((group) => {
                  const rows = filtered.filter((item) => group.types.includes(item.type));
                  if (!rows.length) return null;
                  return (
                    <section key={group.id}>
                      <h2 className="text-[12px] font-bold tracking-[0.06em] text-ink uppercase">
                        {group.label}
                      </h2>
                      <ul className="mt-2 space-y-2">
                        {rows.map((item) => {
                          const Icon = ICONS[item.type] || FileText;
                          return (
                            <li key={item.id} className="surface p-3.5">
                              <div className="flex items-start gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-sage-soft text-forest">
                                  <Icon size={15} strokeWidth={1.7} />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-[13px] font-bold text-ink">{item.title}</h3>
                                    <span className="text-[10px] text-muted">{item.type}</span>
                                    {item.date ? (
                                      <span className="text-[10px] text-muted">
                                        · {new Date(item.date).toLocaleDateString("en-IN", {
                                          day: "numeric",
                                          month: "short",
                                        })}
                                      </span>
                                    ) : null}
                                  </div>
                                  {item.reference ? (
                                    <p className="mt-1 flex items-center gap-2 text-[12px]">
                                      <span className="font-mono tracking-wide text-ink">{item.reference}</span>
                                      <button
                                        type="button"
                                        onClick={() => copy(item)}
                                        className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-forest hover:underline"
                                      >
                                        {copied === item.id ? <Check size={10} /> : <Copy size={10} />}
                                        {copied === item.id ? "Copied" : "Copy"}
                                      </button>
                                    </p>
                                  ) : null}
                                  {item.notes ? (
                                    <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.notes}</p>
                                  ) : null}
                                  <div className="mt-2 flex flex-wrap items-center gap-3">
                                    {item.url ? (
                                      <a
                                        href={item.url}
                                        target="_blank"
                                        rel="noreferrer noopener"
                                        className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-forest hover:underline"
                                      >
                                        <ImagePlus size={11} /> Open attached photo
                                      </a>
                                    ) : (
                                      <span className="text-[10px] text-muted">No photo attached</span>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setForm({
                                          id: item.id,
                                          title: item.title,
                                          type: item.type,
                                          reference: item.reference || "",
                                          date: item.date ? String(item.date).slice(0, 10) : "",
                                          notes: item.notes || "",
                                          fileName: item.fileName,
                                          url: item.url,
                                          createdAt: item.createdAt,
                                        })
                                      }
                                      className="text-[10.5px] font-semibold text-forest hover:underline"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => remove(item)}
                                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted hover:text-[#a4471f]"
                                    >
                                      <Trash2 size={11} /> Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  );
                })}
                {!filtered.length ? (
                  <p className="rounded-[10px] border border-dashed border-line-strong bg-shell/60 p-5 text-center text-[12px] text-muted">
                    No document matches “{term}”.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <section className="surface p-4">
              <p className="eyebrow">Trip snapshot</p>
              <p className="mt-1.5 font-serif text-[22px] leading-tight text-ink">
                {trip.destination || "No destination yet"}
              </p>
              <dl className="mt-3 space-y-2 text-[11.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Dates</dt>
                  <dd className="text-right font-semibold text-ink">
                    {trip.startDate || "—"} → {trip.endDate || trip.startDate || "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Travellers</dt>
                  <dd className="font-semibold text-ink">{trip.travellers}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Stay</dt>
                  <dd className="max-w-[60%] text-right font-semibold text-ink">
                    {trip.stay?.name || "Not chosen"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Stay rate</dt>
                  <dd className="font-semibold text-ink">
                    {trip.stay?.pricePerNight ? `${inr(trip.stay.pricePerNight)} / night` : "—"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted">Transport</dt>
                  <dd className="max-w-[60%] text-right font-semibold text-ink">
                    {trip.transport?.service || trip.transport?.operator || "Not chosen"}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-[10px] border border-line bg-sage-soft/45 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-forest">
                <Lock size={12} /> Who can read this
              </p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#3f5748]">
                {user
                  ? "Your Firebase rules scope the trip and its storage path to your user. Nobody else can read the document metadata or the photos."
                  : "Right now the details sit in this browser. Sign in and save the trip to store them against your account."}
              </p>
              <p className="mt-2 text-[10.5px] leading-relaxed text-[#3f5748]">
                Photos are attached as images (PNG, JPEG or WebP, up to 5 MB). PDFs are not accepted
                because the storage rules only allow images.
              </p>
            </section>

            <section className="rounded-[10px] border border-line bg-surface p-4">
              <p className="text-[11.5px] leading-relaxed text-muted">
                <span className="font-bold text-ink">Do not store passwords or card numbers.</span> Keep
                booking references, dates and contact numbers here. Payment happens on the provider&rsquo;s
                site.
              </p>
            </section>
          </aside>
        </div>
      </section>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit document" : "Add a document"}
        description="Only what you type is stored. Nothing is fetched from a booking provider."
        footer={
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] text-muted">Saved with this trip on your next save.</p>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={save} disabled={uploading}>
                {uploading ? "Uploading…" : form?.id ? "Save changes" : "Add to vault"}
              </Button>
            </div>
          </div>
        }
      >
        {form ? (
          <div className="space-y-3">
            <div>
              <label className="label" htmlFor="vault-title">
                Title
              </label>
              <input
                id="vault-title"
                className="input"
                placeholder="Kochi homestay confirmation"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                data-autofocus
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="vault-type">
                  Type
                </label>
                <select
                  id="vault-type"
                  className="input"
                  value={form.type}
                  onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}
                >
                  {TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="vault-date">
                  Date (optional)
                </label>
                <input
                  id="vault-date"
                  type="date"
                  className="input"
                  value={form.date || ""}
                  onChange={(event) => setForm((prev) => ({ ...prev, date: event.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="vault-reference">
                Reference / confirmation number
              </label>
              <input
                id="vault-reference"
                className="input font-mono"
                placeholder="PNR or booking ID"
                value={form.reference}
                onChange={(event) => setForm((prev) => ({ ...prev, reference: event.target.value }))}
              />
            </div>
            <div>
              <label className="label" htmlFor="vault-notes">
                Notes
              </label>
              <textarea
                id="vault-notes"
                rows={3}
                className={cx("input resize-y")}
                placeholder="Check-in after 1 pm, ask for the quiet room…"
                value={form.notes}
                onChange={(event) => setForm((prev) => ({ ...prev, notes: event.target.value }))}
              />
            </div>
            <div>
              <label className="label flex items-center gap-1.5" htmlFor="vault-file">
                <Upload size={11} className="text-sage" /> Photo of the document (optional)
              </label>
              <input
                id="vault-file"
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="block w-full rounded-[8px] border border-line bg-cream/50 px-2.5 py-2 text-[11.5px] text-muted file:mr-2 file:rounded-[6px] file:border-0 file:bg-forest file:px-2 file:py-1 file:text-[11px] file:text-cream"
              />
              {form.url ? (
                <p className="mt-1 text-[10.5px] text-muted">
                  An image is already attached. Choosing another replaces it.
                </p>
              ) : null}
              <p className="mt-1 text-[10px] text-muted">
                Images only, up to 5 MB. {user ? "" : "Sign in to enable uploads."}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
