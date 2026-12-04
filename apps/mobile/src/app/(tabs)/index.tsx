import { CollectScreen } from "@/features/collect/collect-screen";
import { useImportPhoto } from "@/features/import/use-import-photo";

export default function CollectRoute() {
  const { busy, takePhoto } = useImportPhoto();

  return <CollectScreen onImport={takePhoto} importing={busy} />;
}
