import { createFileRoute } from "@tanstack/react-router";
import AccountDetail from "@/pages/AccountDetail";

export const Route = createFileRoute("/crm/contas/$id")({
  component: AccountDetail,
});
