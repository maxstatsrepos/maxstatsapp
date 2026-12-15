import PartidoView from "./PartidoView";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ liga?: string }>;
}) {
  const { id } = await params;
  const { liga } = await searchParams;
  return <PartidoView id={id} liga={liga ?? ""} />;
}
