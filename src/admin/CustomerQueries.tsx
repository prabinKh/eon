import { QueryDesk } from "@/dealers/QueryDesk";

/** /admin/queries — the same enquiry desk customer service uses at /support */
export default function CustomerQueries() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Customer Enquiries</h1>
        <p className="text-sm text-muted-foreground">Questions sent from the website, grouped by customer. Replies are emailed and shown in the customer’s account.</p>
      </div>
      <QueryDesk />
    </div>
  );
}
