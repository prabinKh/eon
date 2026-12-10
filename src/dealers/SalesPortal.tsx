import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { dealerService } from "@/api/dealerService";
import { isAdminUser, isSalesUser } from "@/lib/roles";
import { PortalLayout } from "./PortalLayout";
import { DealerInbox } from "./DealerInbox";
import { StockTable } from "./StockTable";

/** /sales — a sales person's dealers, conversations and live stock. ?dealer=<id> opens one conversation. */
export default function SalesPortal() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "stock" ? "stock" : "dealers";
  const { data: me } = useQuery({ queryKey: ["portal-me"], queryFn: dealerService.me, refetchInterval: 20_000 });
  const unread = me && "unread" in me ? me.unread : 0;

  return (
    <PortalLayout
      title="Sales Portal"
      allow={(u) => isSalesUser(u) || isAdminUser(u)}
      tabs={[
        { label: "My dealers", to: "/sales", active: tab === "dealers", badge: unread },
        { label: "Stock", to: "/sales?tab=stock", active: tab === "stock" },
      ]}
    >
      {tab === "stock" ? <StockTable /> : (
        <DealerInbox
          selectedId={params.get("dealer")}
          onSelect={(id) => setParams(id ? { dealer: id } : {})}
        />
      )}
    </PortalLayout>
  );
}
