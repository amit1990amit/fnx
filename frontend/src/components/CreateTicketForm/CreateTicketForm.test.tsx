import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MESSAGES } from '../../validation/ticketForm';
import { deferred, FakeApi, http, HttpResponse, jsonError, renderWithClient, server } from '../../testUtils';
import { CreateTicketForm } from './CreateTicketForm';

function setup() {
  const onCreated = vi.fn();
  const user = userEvent.setup();
  renderWithClient(<CreateTicketForm onCreated={onCreated} />);
  return {
    user,
    onCreated,
    title: screen.getByLabelText('כותרת'),
    description: screen.getByLabelText('תיאור'),
    submit: screen.getByRole('button', { name: 'צור פנייה' }),
  };
}

describe('CreateTicketForm', () => {
  it('blocks invalid input with zero requests, shows all errors and focuses the first invalid field', async () => {
    const api = new FakeApi().install();
    const { user, title, description, submit } = setup();
    await user.type(title, '  ab  ');
    await user.click(description);
    await user.paste('x'.repeat(2001));
    await user.click(submit);

    // waitFor: under CPU load the submit errors can render after user.click() resolves; a direct expect was flaky.
    await waitFor(() => expect(title).toHaveAttribute('aria-invalid', 'true'));
    expect(api.requests).toHaveLength(0);
    expect(description).toHaveAttribute('aria-invalid', 'true');
    expect(title).toHaveAccessibleDescription(MESSAGES.titleLength);
    expect(description).toHaveAccessibleDescription(MESSAGES.descriptionLength);
    expect(title).toHaveFocus();
  });

  it('validates on blur and clears only the corrected field while typing', async () => {
    const { user, title, description } = setup();
    await user.click(title);
    await user.tab();
    // waitFor: under CPU load the blur error can render after user.tab() resolves; a direct expect was flaky.
    await waitFor(() => expect(title).toHaveAccessibleDescription(MESSAGES.titleRequired));

    await user.click(description);
    await user.paste('x'.repeat(2001));
    await user.tab();
    expect(description).toHaveAccessibleDescription(MESSAGES.descriptionLength);

    await user.type(title, 'ab');
    expect(title).toHaveAccessibleDescription(MESSAGES.titleLength);
    await user.type(title, 'c');
    expect(title).not.toHaveAttribute('aria-invalid');
    expect(description).toHaveAttribute('aria-invalid', 'true');
  });

  it('sends one request on rapid double submit and disables the button while pending', async () => {
    const gate = deferred();
    let posts = 0;
    server.use(
      http.post('/api/tickets', async () => {
        posts += 1;
        await gate.promise;
        return HttpResponse.json({ id: 1, title: 'abc', description: null, status: 'open', created_at: '2026-12-13T10:00:00.000Z' }, { status: 201 });
      }),
    );
    const { user, title, submit, onCreated } = setup();
    await user.type(title, 'abc');
    await user.dblClick(submit);
    await user.keyboard('{Enter}');
    // waitFor: TanStack Query publishes isPending on a later tick, so a direct expect failed under CPU load.
    await waitFor(() => expect(submit).toBeDisabled());
    gate.resolve();
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(posts).toBe(1);
  });

  it('clears the form after success', async () => {
    const api = new FakeApi().install();
    const { user, title, description, submit, onCreated } = setup();
    await user.type(title, '  חשבונית חסרה ');
    await user.type(description, 'לא קיבלתי חשבונית');
    await user.click(submit);
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(api.requestsTo('POST')[0]?.body).toEqual({ title: '  חשבונית חסרה ', description: 'לא קיבלתי חשבונית' });
    expect(title).toHaveValue('');
    expect(description).toHaveValue('');
    expect(screen.getByText('הפנייה נוצרה בהצלחה')).toBeInTheDocument();
  });

  it('keeps input after a failure and allows resubmission', async () => {
    let attempt = 0;
    server.use(
      http.post('/api/tickets', () => {
        attempt += 1;
        return attempt === 1
          ? jsonError(500, { code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר' })
          : HttpResponse.json({ id: 9, title: 'abc', description: 'd', status: 'open', created_at: '2026-12-13T10:00:00.000Z' }, { status: 201 });
      }),
    );
    const { user, title, description, submit, onCreated } = setup();
    await user.type(title, 'abc');
    await user.type(description, 'd');
    await user.click(submit);
    expect(await screen.findByText('אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר')).toBeInTheDocument();
    expect(title).toHaveValue('abc');
    expect(description).toHaveValue('d');
    expect(submit).toBeEnabled();
    expect(onCreated).not.toHaveBeenCalled();

    await user.click(submit);
    await waitFor(() => expect(onCreated).toHaveBeenCalledOnce());
    expect(attempt).toBe(2);
  });

  it('warns that an ambiguous network failure may have saved the ticket, without retrying', async () => {
    let posts = 0;
    server.use(
      http.post('/api/tickets', () => {
        posts += 1;
        return HttpResponse.error();
      }),
    );
    const { user, title, submit } = setup();
    await user.type(title, 'abc');
    await user.click(submit);
    expect(await screen.findByText(/ייתכן שהפנייה נשמרה/)).toBeInTheDocument();
    expect(posts).toBe(1);
    expect(title).toHaveValue('abc');
  });

  it('attaches server-only field errors to the matching input', async () => {
    server.use(
      http.post('/api/tickets', () =>
        jsonError(400, { code: 'VALIDATION_ERROR', message: 'יש לתקן את השדות המסומנים', fieldErrors: { title: 'כותרת זו אינה מותרת' } }),
      ),
    );
    const { user, title, submit } = setup();
    await user.type(title, 'abc');
    await user.click(submit);
    await waitFor(() => expect(title).toHaveAccessibleDescription('כותרת זו אינה מותרת'));
    expect(title).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('יש לתקן את השדות המסומנים')).toBeInTheDocument();
  });

  it('ignores a server field error for a value edited after submission', async () => {
    const gate = deferred();
    server.use(
      http.post('/api/tickets', async () => {
        await gate.promise;
        return jsonError(400, { code: 'VALIDATION_ERROR', message: 'יש לתקן את השדות המסומנים', fieldErrors: { title: 'כותרת זו אינה מותרת' } });
      }),
    );
    const { user, title, submit } = setup();
    await user.type(title, 'abc');
    await user.click(submit);
    await user.type(title, 'd');
    gate.resolve();
    expect(await screen.findByText('יש לתקן את השדות המסומנים')).toBeInTheDocument();
    expect(title).not.toHaveAttribute('aria-invalid');
    expect(title).toHaveValue('abcd');
  });
});
