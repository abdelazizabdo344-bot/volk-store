/** Renders the store's plain-text page format: "### " headings, "- " lists, blank-line paragraphs. No HTML is ever injected. */
export function Prose({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="prose-volk">
      {blocks.map((b, i) => {
        if (b.startsWith("### ")) return <h2 key={i}>{b.slice(4)}</h2>;
        const lines = b.split("\n");
        if (lines.every((l) => l.startsWith("- "))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        return <p key={i}>{lines.map((l, j) => <span key={j}>{j > 0 ? <br /> : null}{l}</span>)}</p>;
      })}
    </div>
  );
}
