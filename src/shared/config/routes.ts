/** Rutas de la aplicación. Única fuente para enlaces y para el router. */
export const routes = {
  home: '/',
  catalog: '/productos',
  product: (id: string) => `/productos/${id}`,
  productPattern: '/productos/:id',
  cart: '/carrito',
  about: '/nosotros',
  contact: '/contacto',
  admin: '/admin',
  adminLogin: '/admin/login',
  adminSetPassword: '/admin/definir-clave',
  adminResetPassword: '/admin/recuperar-clave',
  adminAccess: '/admin/accesos',
  adminNewProduct: '/admin/productos/nuevo',
  adminProduct: (id: string) => `/admin/productos/${id}`,
  adminProductPattern: '/admin/productos/:id',
} as const;

export const mainNavigation = [
  { label: 'Inicio', to: routes.home },
  { label: 'Productos', to: routes.catalog },
  { label: 'Nosotros', to: routes.about },
  { label: 'Contacto', to: routes.contact },
] as const;
