export function SearchField({ defaultValue = '', compact = false, error }: { defaultValue?: string; compact?: boolean; error?: string }) {
  const label = compact ? 'Check another token' : 'Paste a token address, ticker or link';
  return (
    <div>
      <form className="tc-search" role="search" action="/check" method="get" data-state={error ? 'error' : undefined}>
        <input
          name="q"
          aria-label={label}
          placeholder={label}
          defaultValue={defaultValue}
          maxLength={400}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'search-hint' : undefined}
        />
        <button className="tc-btn tc-btn-primary" type="submit">Check</button>
      </form>
      {error && <p id="search-hint" className="tc-search-hint" data-state="error">{error}</p>}
    </div>
  );
}
