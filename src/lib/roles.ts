/** Who may open which part of the site. The backend enforces the same rules. */
type RoleUser = { role?: string; is_admin?: boolean; is_staff?: boolean; is_superuser?: boolean } | null | undefined;

export const ADMIN_ROLES = ["superadmin", "company_admin", "staff"];

export const isAdminUser = (user: RoleUser) =>
  !!user && (!!user.is_admin || !!user.is_staff || !!user.is_superuser || ADMIN_ROLES.includes(user.role || ""));

export const isSalesUser = (user: RoleUser) => !!user && user.role === "sales";
export const isSupportUser = (user: RoleUser) => !!user && user.role === "support";
export const isDealerUser = (user: RoleUser) => !!user && user.role === "dealer";

/** Where to send someone right after they sign in */
export const homePathFor = (user: RoleUser) => {
  if (isAdminUser(user)) return "/admin";
  if (isSalesUser(user)) return "/sales";
  if (isSupportUser(user)) return "/support";
  return "/";
};

/** Label and link for the person's workspace in the header menu, if they have one */
export const workspaceLinkFor = (user: RoleUser): { label: string; href: string } | null => {
  if (isAdminUser(user)) return { label: "Admin Panel", href: "/admin" };
  if (isSalesUser(user)) return { label: "Sales Portal", href: "/sales" };
  if (isSupportUser(user)) return { label: "Customer Service Desk", href: "/support" };
  return null;
};
