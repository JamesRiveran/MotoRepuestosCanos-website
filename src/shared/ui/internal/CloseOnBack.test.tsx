import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { createMemoryRouter, Link, RouterProvider, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Drawer } from '../Drawer/Drawer';
import { Modal } from '../Modal/Modal';
import { DialogHistoryCleanup } from './DialogHistoryCleanup';
import { dialogAwareNavigation, dialogMark } from './dialog-history';

function Page({ dismissible = true }: { dismissible?: boolean }) {
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="url">{location.pathname + location.search}</output>
      <button onClick={() => setOpen(true)}>Abrir panel</button>
      <button onClick={() => setModal(true)}>Abrir aviso</button>
      <Drawer open={open} onClose={() => setOpen(false)} title="Filtros" closeOnBack>
        <button
          onClick={() => void navigate('/?marca=ngk', { ...dialogAwareNavigation(location.state) })}
        >
          Filtrar
        </button>
        <Link to="/otra" onClick={() => setOpen(false)}>
          Otra página
        </Link>
      </Drawer>
      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Antes de continuar"
        dismissible={dismissible}
        closeOnBack
      >
        <p>Condiciones</p>
      </Modal>
      <DialogHistoryCleanup />
    </>
  );
}

function setup(props: { dismissible?: boolean } = {}) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <Page {...props} /> },
      { path: '/otra', element: <DialogHistoryCleanup /> },
    ],
    { initialEntries: ['/anterior', '/'], initialIndex: 1 },
  );
  render(<RouterProvider router={router} />);
  const firstKey = router.state.location.key;
  const back = () => act(() => router.navigate(-1));
  return { router, firstKey, back };
}

describe('diálogos que se cierran con el «atrás» (RF-52)', () => {
  it('al abrir agrega una entrada con la misma URL; el «atrás» la quita y cierra el panel', async () => {
    const { router, firstKey, back } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir panel' }));
    await waitFor(() => expect(dialogMark(router.state.location.state)).toBeDefined());
    expect(screen.getByTestId('url')).toHaveTextContent(/^\/$/);

    await back();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.state.location.key).toBe(firstKey);
    expect(router.state.location.pathname).toBe('/');
  });

  it('cerrar con la X quita su entrada: el siguiente «atrás» sale de la página, no reabre nada', async () => {
    const { router, firstKey } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir panel' }));
    await waitFor(() => expect(dialogMark(router.state.location.state)).toBeDefined());
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));

    await waitFor(() => expect(router.state.location.key).toBe(firstKey));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('con los filtros cambiados en el panel, el «atrás» lo cierra y los conserva', async () => {
    const { router, back } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir panel' }));
    await waitFor(() => expect(dialogMark(router.state.location.state)).toBeDefined());
    await userEvent.click(screen.getByRole('button', { name: 'Filtrar' }));
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('/?marca=ngk'));

    await back();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(screen.getByTestId('url')).toHaveTextContent('/?marca=ngk'));
    expect(dialogMark(router.state.location.state)).toBeUndefined();
  });

  it('si el «atrás» llega antes de que se dibuje lo elegido, lo conserva igual (WebKit, 22-dic)', async () => {
    const { router } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir panel' }));
    await waitFor(() => expect(dialogMark(router.state.location.state)).toBeDefined());

    // La URL cambia y el «atrás» llega sin que React alcance a dibujar entre los dos
    await act(async () => {
      await router.navigate('/?marca=ngk', {
        ...dialogAwareNavigation(router.state.location.state),
      });
      await router.navigate(-1);
    });

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(router.state.location.search).toBe('?marca=ngk'));
    expect(dialogMark(router.state.location.state)).toBeUndefined();
  });

  it('un enlace del panel lleva a otra página; al volver se salta la entrada del panel', async () => {
    const { router, firstKey, back } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Abrir panel' }));
    await waitFor(() => expect(dialogMark(router.state.location.state)).toBeDefined());
    await userEvent.click(screen.getByRole('link', { name: 'Otra página' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/otra'));
    // El panel no deshace la navegación al cerrarse
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(router.state.location.pathname).toBe('/otra');

    await back();
    await waitFor(() => expect(router.state.location.key).toBe(firstKey));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('un aviso que no se puede cerrar (verificando) sigue abierto con el «atrás»', async () => {
    const { router, back } = setup({ dismissible: false });
    await userEvent.click(screen.getByRole('button', { name: 'Abrir aviso' }));
    await waitFor(() => expect(dialogMark(router.state.location.state)).toBeDefined());

    await back();
    await waitFor(() => expect(dialogMark(router.state.location.state)).toBeUndefined());
    expect(screen.getByRole('dialog', { name: 'Antes de continuar' })).toBeInTheDocument();
  });
});
