import { isAdminUser, isSupportUser } from "@/lib/roles";
import { PortalLayout } from "./PortalLayout";
import { QueryDesk } from "./QueryDesk";

/** /support — customer-service staff answer enquiries sent from the website */
export default function SupportDesk() {
  return (
    <PortalLayout title="Customer Service Desk" allow={(u) => isSupportUser(u) || isAdminUser(u)}>
      <QueryDesk />
    </PortalLayout>
  );
}
