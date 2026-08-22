/**
 * Roles y su pantalla de inicio. Vive aparte de lib/auth para que lo pueda
 * importar el formulario de login, que corre en el navegador (lib/auth arrastra
 * código de servidor).
 */
export type Rol = "admin" | "vendedor" | "profesor";

export const INICIO_POR_ROL: Record<Rol, string> = {
  admin: "/admin",
  vendedor: "/pos",
  profesor: "/profesor",
};

export const NOMBRE_ROL: Record<Rol, string> = {
  admin: "Administrador",
  vendedor: "Vendedor",
  profesor: "Profesor",
};
