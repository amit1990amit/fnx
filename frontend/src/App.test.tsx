import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import type { Ticket } from './interfaces/Ticket';
import { deferred, FakeApi, http, HttpResponse, jsonError, makeTicket, renderWithClient, server } from './testUtils';

function seed(count: number, overrides: (id: number) => Partial<Ticket> = () => ({})): Ticket[] {
  return Array.from({ length: count }, (_, index) => makeTicket(index + 1, overrides(index + 1)));
}

function rowTitles(): string[] {
  const table = screen.queryByRole('table');
  if (!table) return [];
  return within(table)
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[1]!.firstElementChild!.textContent ?? '');
}

function setup(api: FakeApi) {
  api.install();
  const user = userEvent.setup();
  renderWithClient(<App />);
  return {
    user,
    searchInput: () => screen.getByLabelText('חיפוש בכותרת'),
    statusFilter: () => screen.getByLabelText('סינון לפי סטטוס'),
    searchButton: () => screen.getByRole('button', { name: 'חפש' }),
    next: () => screen.getByRole('button', { name: 'הבא' }),
    previous: () => screen.getByRole('button', { name: 'הקודם' }),
  };
}

describe('App: loading and listing', () => {
  it('starts on page 1 with no filters and shows loading first', async () => {
    const api = new FakeApi(seed(25));
    setup(api);
    expect(screen.getByText('טוען פניות…')).toBeInTheDocument();
    expect(await screen.findByText('עמוד 1 מתוך 3')).toBeInTheDocument();
    await waitFor(() => expect(rowTitles()).toHaveLength(10));
    expect(rowTitles()[0]).toBe('פנייה 25');
    expect(api.requestsTo('GET')[0]?.url.search).toBe('');
    expect(screen.getByRole('heading', { name: 'פניות שירות' })).toBeInTheDocument();
  });

  it('shows the loading message while a slow page loads, hiding the previous rows until it arrives', async () => {
    const api = new FakeApi(seed(15));
    const slowPage = deferred();
    const { user, next } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(10));
    server.use(
      http.get('/api/tickets', async ({ request }) => {
        if (new URL(request.url).searchParams.get('page') === '2') await slowPage.promise;
        return undefined;
      }),
    );

    await user.click(next());
    expect(await screen.findByText('טוען פניות…')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    expect(next()).toBeDisabled();

    slowPage.resolve();
    await waitFor(() => expect(rowTitles()).toHaveLength(5));
    expect(screen.queryByText('טוען פניות…')).toBeNull();
    expect(screen.getByText('עמוד 2 מתוך 2')).toBeInTheDocument();
  });

  it('shows the empty state while the form stays usable', async () => {
    const api = new FakeApi([]);
    const { user } = setup(api);
    expect(await screen.findByText('לא נמצאו פניות')).toBeInTheDocument();
    expect(screen.getByText('עמוד 1 מתוך 1')).toBeInTheDocument();
    await user.type(screen.getByLabelText('כותרת'), 'פנייה ראשונה');
    await user.click(screen.getByRole('button', { name: 'צור פנייה' }));
    await waitFor(() => expect(rowTitles()).toEqual(['פנייה ראשונה']));
  });

  it('shows an error with retry that repeats the same request', async () => {
    const api = new FakeApi(seed(3)).install();
    let failures = 1;
    server.use(
      http.get('/api/tickets', ({ request }) => {
        if (failures-- > 0) {
          api.requests.push({ method: 'GET', url: new URL(request.url), body: undefined });
          return jsonError(503, '<html>Service Unavailable</html>');
        }
        return undefined;
      }),
    );
    renderWithClient(<App />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('אירעה שגיאה בשרת');
    expect(alert).not.toHaveTextContent('html');
    expect(screen.getByLabelText('כותרת')).toBeEnabled();
    await userEvent.click(within(alert).getByRole('button', { name: 'נסה שוב' }));
    await waitFor(() => expect(rowTitles()).toHaveLength(3));
    const urls = api.requestsTo('GET').map((request) => request.url.search);
    expect(urls).toEqual(['', '']);
  });

  it('shows loading instead of the old error while a retry runs', async () => {
    const api = new FakeApi(seed(3)).install();
    const retryGate = deferred();
    let reads = 0;
    server.use(
      http.get('/api/tickets', async () => {
        reads += 1;
        if (reads === 1) return jsonError(503, { code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בשרת' });
        await retryGate.promise;
        return undefined;
      }),
    );
    renderWithClient(<App />);
    const alert = await screen.findByRole('alert');

    await userEvent.click(within(alert).getByRole('button', { name: 'נסה שוב' }));
    expect(await screen.findByText('טוען פניות…')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('button', { name: 'נסה שוב' })).toBeNull();

    retryGate.resolve();
    await waitFor(() => expect(rowTitles()).toHaveLength(3));
    expect(api.tickets).toHaveLength(3);
  });
});

describe('App: search, filter and paging', () => {
  it('submits search and status together with Enter or click, and typing alone never requests', async () => {
    const api = new FakeApi([
      makeTicket(1, { title: 'חשבונית חסרה', status: 'open' }),
      makeTicket(2, { title: 'חשבונית כפולה', status: 'closed' }),
      makeTicket(3, { title: 'משלוח מתעכב', status: 'open' }),
    ]);
    const { user, searchInput, statusFilter, searchButton } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(3));

    await user.type(searchInput(), 'חשבונית');
    await user.selectOptions(statusFilter(), 'פתוחה');
    expect(api.requestsTo('GET')).toHaveLength(1);

    await user.click(searchButton());
    await waitFor(() => expect(rowTitles()).toEqual(['חשבונית חסרה']));
    const searchRequest = api.requestsTo('GET')[1]!.url;
    expect(searchRequest.searchParams.get('search')).toBe('חשבונית');
    expect(searchRequest.searchParams.get('status')).toBe('open');
    expect(searchRequest.searchParams.has('page')).toBe(false);

    await user.selectOptions(statusFilter(), 'כל הסטטוסים');
    await user.type(searchInput(), '{Enter}');
    await waitFor(() => expect(rowTitles()).toEqual(['חשבונית כפולה', 'חשבונית חסרה']));
    expect(api.requestsTo('GET')[2]!.url.searchParams.has('status')).toBe(false);
  });

  it('pages with the applied query even after the draft changed, and resets to page 1 on search', async () => {
    const api = new FakeApi(seed(25, (id) => ({ title: id % 2 === 0 ? `זוגי ${id}` : `אי־זוגי ${id}` })));
    const { user, searchInput, next, previous } = setup(api);
    await screen.findByText('עמוד 1 מתוך 3');
    await user.click(next());
    await screen.findByText('עמוד 2 מתוך 3');
    await waitFor(() => expect(rowTitles()).toHaveLength(10));

    await user.type(searchInput(), 'זוגי 2');
    await user.click(next());
    await screen.findByText('עמוד 3 מתוך 3');
    await waitFor(() => expect(rowTitles()).toHaveLength(5));
    const lastRead = api.requestsTo('GET').at(-1)!.url;
    expect(lastRead.searchParams.get('page')).toBe('3');
    expect(lastRead.searchParams.has('search')).toBe(false);
    expect(next()).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'חפש' }));
    await screen.findByText('עמוד 1 מתוך 1');
    expect(api.requestsTo('GET').at(-1)!.url.searchParams.has('page')).toBe(false);
    expect(previous()).toBeDisabled();
  });

  it('ignores a slow response for an older search that arrives after the newer one', async () => {
    const api = new FakeApi([makeTicket(1, { title: 'אלף' }), makeTicket(2, { title: 'בית' })]);
    const slow = deferred();
    const { user, searchInput, searchButton } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    server.use(
      http.get('/api/tickets', async ({ request }) => {
        if (new URL(request.url).searchParams.get('search') === 'אלף') {
          await slow.promise;
          return HttpResponse.json({ items: [makeTicket(1, { title: 'אלף' })], page: 1, pageSize: 10, total: 1 });
        }
        return undefined;
      }),
    );

    await user.type(searchInput(), 'אלף');
    await user.click(searchButton());
    await user.clear(searchInput());
    await user.type(searchInput(), 'בית{Enter}');
    await waitFor(() => expect(rowTitles()).toEqual(['בית']));

    slow.resolve();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(rowTitles()).toEqual(['בית']);
  });

  it('ignores a late error for a superseded search', async () => {
    const api = new FakeApi([makeTicket(1, { title: 'אלף' }), makeTicket(2, { title: 'בית' })]);
    const slow = deferred();
    const { user, searchInput } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    server.use(
      http.get('/api/tickets', async ({ request }) => {
        if (new URL(request.url).searchParams.get('search') === 'אלף') {
          await slow.promise;
          return jsonError(500, { code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר' });
        }
        return undefined;
      }),
    );
    await user.type(searchInput(), 'אלף{Enter}');
    await user.clear(searchInput());
    await user.type(searchInput(), 'בית{Enter}');
    await waitFor(() => expect(rowTitles()).toEqual(['בית']));
    slow.resolve();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('App: creating tickets', () => {
  it('from a filtered later page, clears form, draft and filters, returns to page 1 and shows the new ticket first', async () => {
    const api = new FakeApi(seed(25, () => ({ status: 'open' })));
    const { user, searchInput, statusFilter, next } = setup(api);
    await screen.findByText('עמוד 1 מתוך 3');
    await user.selectOptions(statusFilter(), 'פתוחה');
    await user.type(searchInput(), 'פנייה{Enter}');
    await screen.findByText('עמוד 1 מתוך 3');
    await user.click(next());
    await screen.findByText('עמוד 2 מתוך 3');

    await user.type(screen.getByLabelText('כותרת'), 'פנייה חדשה מהטופס');
    await user.click(screen.getByRole('button', { name: 'צור פנייה' }));

    await screen.findByText('עמוד 1 מתוך 3');
    await waitFor(() => expect(rowTitles()[0]).toBe('פנייה חדשה מהטופס'));
    expect(searchInput()).toHaveValue('');
    expect(statusFilter()).toHaveDisplayValue('כל הסטטוסים');
    expect(screen.getByLabelText('כותרת')).toHaveValue('');
    expect(api.requestsTo('GET').at(-1)!.url.search).toBe('');
  });

  it('refetches when created while already on the unfiltered first page', async () => {
    const api = new FakeApi(seed(3));
    const { user } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(3));
    await user.type(screen.getByLabelText('כותרת'), 'עוד פנייה');
    await user.click(screen.getByRole('button', { name: 'צור פנייה' }));
    await waitFor(() => expect(rowTitles()[0]).toBe('עוד פנייה'));
    expect(rowTitles()).toHaveLength(4);
  });

  // Regression: the create callback used the query from the moment of the click, so a search made while
  // the create was pending stayed applied after success, even though the search box was cleared.
  it('clears a search applied while the create was pending, once the create succeeds', async () => {
    const api = new FakeApi([makeTicket(1, { title: 'חשבונית חסרה' }), makeTicket(2, { title: 'משלוח מתעכב' })]);
    const createGate = deferred();
    const { user, searchInput } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    server.use(
      http.post('/api/tickets', async () => {
        await createGate.promise;
        return undefined;
      }),
    );

    await user.type(screen.getByLabelText('כותרת'), 'פנייה חדשה');
    await user.click(screen.getByRole('button', { name: 'צור פנייה' }));
    await user.type(searchInput(), 'חשבונית{Enter}');
    await waitFor(() => expect(rowTitles()).toEqual(['חשבונית חסרה']));

    createGate.resolve();
    await screen.findByText('הפנייה נוצרה בהצלחה');
    await waitFor(() => expect(rowTitles()).toEqual(['פנייה חדשה', 'משלוח מתעכב', 'חשבונית חסרה']));
    expect(searchInput()).toHaveValue('');
    expect(api.requestsTo('GET').at(-1)!.url.search).toBe('');
  });

  it('never shows an unsaved ticket after a failed create', async () => {
    const api = new FakeApi(seed(2));
    const { user } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    server.use(http.post('/api/tickets', () => jsonError(500, { code: 'INTERNAL_ERROR', message: 'אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר' })));
    await user.type(screen.getByLabelText('כותרת'), 'לא נשמרה');
    await user.click(screen.getByRole('button', { name: 'צור פנייה' }));
    await screen.findByText('אירעה שגיאה בלתי צפויה. נסו שוב מאוחר יותר');
    expect(rowTitles()).not.toContain('לא נשמרה');
    expect(screen.getByLabelText('כותרת')).toHaveValue('לא נשמרה');
  });
});

describe('App: status changes', () => {
  it('removes a closed ticket from an open filter and refreshes the applied view', async () => {
    const api = new FakeApi([makeTicket(1, { title: 'חשבונית חסרה' }), makeTicket(2, { title: 'חשבונית שנייה' })]);
    const { user, statusFilter } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    await user.selectOptions(statusFilter(), 'פתוחה');
    await user.click(screen.getByRole('button', { name: 'חפש' }));
    await waitFor(() => expect(api.requestsTo('GET')).toHaveLength(2));

    await user.selectOptions(screen.getByRole('combobox', { name: 'סטטוס פנייה 1' }), 'סגורה');
    await waitFor(() => expect(rowTitles()).toEqual(['חשבונית שנייה']));
    expect(api.requestsTo('PATCH')[0]?.body).toEqual({ status: 'closed' });
    expect(api.requestsTo('GET').at(-1)!.url.searchParams.get('status')).toBe('open');
  });

  it('falls back to the preceding page when the current page empties', async () => {
    const api = new FakeApi(seed(11, () => ({ status: 'open' })));
    const { user, statusFilter, next } = setup(api);
    await screen.findByText('עמוד 1 מתוך 2');
    await user.selectOptions(statusFilter(), 'פתוחה');
    await user.click(screen.getByRole('button', { name: 'חפש' }));
    await user.click(next());
    await screen.findByText('עמוד 2 מתוך 2');
    await waitFor(() => expect(rowTitles()).toEqual(['פנייה 1']));

    await user.selectOptions(screen.getByRole('combobox', { name: 'סטטוס פנייה 1' }), 'סגורה');
    await screen.findByText('עמוד 1 מתוך 1');
    await waitFor(() => expect(rowTitles()).toHaveLength(10));
    expect(api.requestsTo('GET').at(-1)!.url.searchParams.has('page')).toBe(false);
  });

  it('keeps pending state per row during concurrent updates', async () => {
    const api = new FakeApi(seed(2));
    const gates = new Map([
      ['1', deferred()],
      ['2', deferred()],
    ]);
    setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    server.use(
      http.patch('/api/tickets/:id/status', async ({ params }) => {
        await gates.get(String(params.id))!.promise;
        return undefined;
      }),
    );
    const user = userEvent.setup();
    const first = screen.getByRole('combobox', { name: 'סטטוס פנייה 1' });
    const second = screen.getByRole('combobox', { name: 'סטטוס פנייה 2' });
    await user.selectOptions(first, 'בטיפול');
    await user.selectOptions(second, 'סגורה');
    expect(first).toBeDisabled();
    expect(second).toBeDisabled();

    gates.get('2')!.resolve();
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' })).toBeEnabled());
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 1' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 1' })).toHaveDisplayValue('בטיפול');

    gates.get('1')!.resolve();
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 1' })).toBeEnabled());
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 1' })).toHaveDisplayValue('בטיפול');
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' })).toHaveDisplayValue('סגורה');
  });

  it('shows the committed status after a second change on a row whose first refresh is still in flight', async () => {
    const api = new FakeApi(seed(1));
    const { user } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(1));
    const firstRefresh = deferred();
    const secondWrite = deferred();
    let reads = 0;
    let writes = 0;
    server.use(
      http.get('/api/tickets', async ({ request }) => {
        reads += 1;
        if (reads === 1) {
          // Snapshot taken when the refresh starts (closed), delivered only later.
          const snapshot = api.listResponse(new URL(request.url));
          await firstRefresh.promise;
          return HttpResponse.json(snapshot);
        }
        if (reads === 2) return HttpResponse.error();
        return undefined;
      }),
      http.patch('/api/tickets/:id/status', async () => {
        writes += 1;
        if (writes === 2) await secondWrite.promise;
        return undefined;
      }),
    );
    const select = () => screen.getByRole('combobox', { name: 'סטטוס פנייה 1' });

    await user.selectOptions(select(), 'סגורה');
    await waitFor(() => expect(select()).toBeEnabled());
    await user.selectOptions(select(), 'פתוחה');
    expect(select()).toBeDisabled();

    firstRefresh.resolve();
    secondWrite.resolve();
    await screen.findByRole('alert');
    // The server holds open; the failed second refresh must not leave the stale closed value on screen.
    expect(api.tickets[0]!.status).toBe('open');
    expect(select()).toHaveDisplayValue('פתוחה');
  });

  it('refreshes the list after a write that settles once its row is gone', async () => {
    const api = new FakeApi([makeTicket(1, { title: 'חשבונית חסרה' }), makeTicket(2, { title: 'אחרת' })]);
    const { user, searchInput, searchButton } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    const write = deferred();
    server.use(
      http.patch('/api/tickets/:id/status', async () => {
        await write.promise;
        return undefined;
      }),
    );

    await user.selectOptions(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' }), 'סגורה');
    // Searching away unmounts row 2 while its write is pending.
    await user.type(searchInput(), 'חשבונית');
    await user.click(searchButton());
    await waitFor(() => expect(rowTitles()).toEqual(['חשבונית חסרה']));
    const readsBefore = api.requestsTo('GET').length;

    write.resolve();
    await waitFor(() => expect(api.requestsTo('GET').length).toBeGreaterThan(readsBefore));
  });

  it('hides the refresh error and keeps the rows while its retry runs', async () => {
    const api = new FakeApi(seed(2));
    const { user } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    const retryGate = deferred();
    let reads = 0;
    server.use(
      http.get('/api/tickets', async () => {
        reads += 1;
        if (reads === 1) return HttpResponse.error();
        await retryGate.promise;
        return undefined;
      }),
    );
    await user.selectOptions(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' }), 'סגורה');
    const alert = await screen.findByRole('alert');

    await user.click(within(alert).getByRole('button', { name: 'נסה שוב' }));
    // The retry is visibly running: the stale error and its button are gone, the rows stay.
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(screen.queryByRole('button', { name: 'נסה שוב' })).toBeNull();
    expect(rowTitles()).toHaveLength(2);

    retryGate.resolve();
    await waitFor(() => expect(reads).toBe(2));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the committed status on a row that left the filter when the refresh fails', async () => {
    const api = new FakeApi(seed(2));
    const { user, statusFilter, searchButton } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    await user.selectOptions(statusFilter(), 'פתוחה');
    await user.click(searchButton());
    await waitFor(() => expect(api.requestsTo('GET')).toHaveLength(2));
    server.use(http.get('/api/tickets', () => HttpResponse.error()));

    await user.selectOptions(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' }), 'סגורה');
    await screen.findByRole('alert');
    // The server holds closed; the row must not fall back to the old open value next to the refresh error.
    expect(api.tickets.find((ticket) => ticket.id === 2)!.status).toBe('closed');
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' })).toHaveDisplayValue('סגורה');
  });

  it('distinguishes a committed write from a failed refresh, and retries only the read', async () => {
    const api = new FakeApi(seed(2));
    const { user } = setup(api);
    await waitFor(() => expect(rowTitles()).toHaveLength(2));
    let failNextRead = true;
    server.use(
      http.get('/api/tickets', () => {
        if (failNextRead) {
          failNextRead = false;
          return HttpResponse.error();
        }
        return undefined;
      }),
    );
    await user.selectOptions(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' }), 'סגורה');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('לא ניתן להתחבר לשרת');
    // The row keeps the committed value; no write error is shown for it.
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' })).toHaveDisplayValue('סגורה');

    await user.click(within(alert).getByRole('button', { name: 'נסה שוב' }));
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(api.requestsTo('PATCH')).toHaveLength(1);
    expect(screen.getByRole('combobox', { name: 'סטטוס פנייה 2' })).toHaveDisplayValue('סגורה');
  });
});
