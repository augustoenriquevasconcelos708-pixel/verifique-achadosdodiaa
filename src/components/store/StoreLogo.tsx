import { previewLogo, useEditorPreviewVersion } from "@/lib/editor-preview";

export function StoreLogo({ className = "h-14 w-14" }: { className?: string }) {
  useEditorPreviewVersion();
  return (
    <img src={previewLogo() ?? "/media/achadinhos-do-dia/logo.png"} alt="Logo Achadinhos do Dia" width={256} height={256} decoding="async"
      data-editor-field="store-logoUrl" data-editor-label="logotipo"
      className={`shrink-0 rounded-full object-contain ${className}`} />
  );
}
