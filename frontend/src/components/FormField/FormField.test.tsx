import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormField } from './FormField';
import { fieldErrorId } from '../../functions/aria';

describe('FormField', () => {
  it('associates the label with the control', () => {
    render(
      <FormField inputId="title" label="כותרת" error={undefined}>
        <input id="title" />
      </FormField>,
    );
    expect(screen.getByLabelText('כותרת')).toBeInTheDocument();
    expect(screen.queryByText(/./, { selector: 'p' })).toBeNull();
  });

  it('shows the error under an id the control can describe itself with', () => {
    render(
      <FormField inputId="title" label="כותרת" error="שגיאה בכותרת">
        <input id="title" aria-describedby={fieldErrorId('title')} />
      </FormField>,
    );
    expect(screen.getByLabelText('כותרת')).toHaveAccessibleDescription('שגיאה בכותרת');
  });
});
