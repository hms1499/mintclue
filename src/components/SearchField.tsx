import { SlashFocus } from './SlashFocus';

export function SearchField({ defaultValue = '', size, error }: { defaultValue?: string; size?: 'lg'; error?: string }) {
  const label = size === 'lg' ? 'Paste a token address, ticker or link' : 'Paste an address, ticker or link';
  return (
    <div>
      <form className="sl-search" role="search" action="/check" method="get" data-size={size} data-state={error ? 'error' : undefined}>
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
        {size !== 'lg' && <kbd aria-hidden>/</kbd>}
        <button className="sl-btn sl-btn-primary" type="submit">Check</button>
      </form>
      {error && <p id="search-hint" className="sl-search-hint" data-state="error">{error}</p>}
      <SlashFocus />
    </div>
  );
}
