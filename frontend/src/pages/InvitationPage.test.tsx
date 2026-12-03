import { screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { API_ENDPOINTS, ROUTES } from '../constants';
import { httpError, mockApi } from '../test/mockApi';
import { renderWithStore } from '../test/renderWithStore';
import { InvitationPage } from './InvitationPage';

const renderPage = () =>
  renderWithStore(
    <MemoryRouter initialEntries={['/invitations/the-token']}>
      <Routes>
        <Route path={ROUTES.invitation} element={<InvitationPage />} />
        <Route path={ROUTES.workspace} element={<p>Workspace page</p>} />
      </Routes>
    </MemoryRouter>,
  );

describe('InvitationPage', () => {
  it('accepts with the token from the link and opens the workspace', async () => {
    const request = mockApi(() => ({
      workspace: { id: 'workspace-1', name: 'Core' },
      role: 'MEMBER',
    }));
    const { user } = renderPage();

    await user.click(
      screen.getByRole('button', { name: 'Прийняти запрошення' }),
    );

    expect(await screen.findByText('Workspace page')).toBeInTheDocument();
    expect(request.mock.calls[0][0]).toMatchObject({
      url: API_ENDPOINTS.acceptInvitationByToken,
      method: 'POST',
      data: { token: 'the-token' },
    });
  });

  it.each([
    [404, 'Запрошення не знайдено або його вже використано.'],
    [410, 'Термін дії запрошення минув. Попросіть надіслати нове.'],
  ])('explains a %s', async (status, text) => {
    mockApi(() => {
      throw httpError(status, 'Invitation error');
    });
    const { user } = renderPage();

    await user.click(
      screen.getByRole('button', { name: 'Прийняти запрошення' }),
    );

    expect(await screen.findByText(text)).toBeInTheDocument();
  });
});
