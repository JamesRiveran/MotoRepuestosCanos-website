/*
 * Textos de «Accesos» (requerimientos v2.14), juntos para revisarlos y aprobarlos de una vez.
 */
import type { StaffErrorCode } from './staff-error';

export const ACCESS_TEXTS = {
  title: 'Accesos',
  lead: 'Agrega empleados y elige qué secciones del panel pueden usar. Como administrador, tú puedes todo.',
  empty: 'Todavía no hay empleados.',
  add: 'Agregar empleado',
  addDialog: {
    title: 'Agregar empleado',
    name: 'Nombre',
    email: 'Correo',
    mode: '¿Cómo entra?',
    invite: 'Invitación por correo',
    inviteHint: 'Le llega un correo para crear su contraseña.',
    temporary: 'Contraseña temporal',
    temporaryHint:
      'Te mostramos una contraseña para que se la des; al entrar, tendrá que cambiarla.',
    submit: 'Agregar',
    cancel: 'Cancelar',
    useTemporary: 'Usar contraseña temporal',
  },
  invited: (email: string) => `Invitación enviada a ${email}.`,
  temporaryDialog: {
    title: (name: string) => `Contraseña temporal de ${name}`,
    body: 'Dásela en persona o por un medio seguro. No se vuelve a mostrar: cópiala ahora. Al entrar, tendrá que cambiarla.',
    copy: 'Copiar',
    copied: 'Copiada',
    done: 'Listo',
  },
  status: {
    active: 'Activo',
    inactive: 'Desactivado',
    mustChange: 'Contraseña temporal sin cambiar',
    lastSignIn: (date: string) => `Último ingreso: ${date}`,
    neverSignedIn: 'Todavía no ha ingresado',
  },
  modulesLegend: (name: string) => `Secciones de ${name}`,
  viewLocked: 'Necesaria para las demás secciones.',
  actions: { deactivate: 'Desactivar', reactivate: 'Reactivar', remove: 'Retirar' },
  confirmDeactivate: {
    title: (name: string) => `¿Desactivar a ${name}?`,
    body: 'No podrá entrar al panel hasta que lo reactives. Sus secciones se conservan.',
    confirm: 'Sí, desactivar',
  },
  confirmRemove: {
    title: (name: string) => `¿Retirar a ${name}?`,
    body: 'Se borran su cuenta y sus accesos. Los productos no cambian. No se puede deshacer.',
    confirm: 'Sí, retirar',
  },
  done: {
    modules: 'Secciones actualizadas.',
    deactivated: 'Acceso desactivado.',
    reactivated: 'Acceso reactivado.',
    removed: 'Empleado retirado.',
  },
  loadError: 'No se pudieron cargar los empleados.',
  retry: 'Reintentar',
} as const;

/** Mensaje de cada error de la Edge Function. */
export const STAFF_ERROR_TEXTS: Record<StaffErrorCode, string> = {
  limite_correo:
    'No se pudo enviar la invitación: se alcanzó el límite de envío de correos (30 por hora o 100 por día). Inténtalo más tarde o agrega al empleado con contraseña temporal.',
  correo_no_enviado:
    'No se pudo enviar el correo de invitación. Inténtalo más tarde o agrega al empleado con contraseña temporal.',
  correo_existente: 'Ese correo ya tiene una cuenta.',
  correo_de_administrador: 'Ese correo es de un administrador: no se puede agregar como empleado.',
  datos_invalidos: 'Revisa el nombre y el correo.',
  no_autenticado: 'Tu sesión venció: vuelve a ingresar.',
  solo_administrador: 'Solo el administrador puede cambiar los accesos.',
  no_encontrado: 'Ese empleado ya no existe. Recarga la página.',
  red: 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.',
  error: 'No se pudo completar. Inténtalo de nuevo.',
};
