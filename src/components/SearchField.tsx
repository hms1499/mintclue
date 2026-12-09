import Form from 'next/form';
import { SearchIcon } from './icons';
import { SlashFocus } from './SlashFocus';

/** The one input of the product. `lg` is the home and error-page field; `bar` sits on the green top bar. */
export function SearchField({ defaultValue = '', size, tone, error, inputId }: { defaultValue?: string; size?: 'lg'; tone?: 'bar'; error?: string; inputId?: string }) {
  const label = 'Paste an address, ticker or link';
  return (
    <div>
      {/* next/form: client-side navigation, so the loading screen shows the moment Check is pressed */}
      <Form className="sl-search" role="search" action="/check" data-size={size} data-tone={tone} data-state={error ? 'error' : undefined}>
        <input
          id={inputId}
          name="q"
          aria-label={label}
          placeholder="Address, ticker or link"
          defaultValue={defaultValue}
          maxLength={400}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'search-hint' : undefined}
        />
        {size !== 'lg' && <kbd aria-hidden>/</kbd>}
        <button className="sl-btn sl-btn-primary" type="submit"><SearchIcon />Check</button>
      </Form>
      {error && <p id="search-hint" className="sl-search-hint" data-state="error">{error}</p>}
      <SlashFocus />
    </div>
  );
}
