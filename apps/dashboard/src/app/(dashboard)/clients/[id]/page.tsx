import { ClientEditorPage } from "@/components/clients/client-editor-page";

export default function Page(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  return <ClientEditorPage {...props} section="clients" />;
}
