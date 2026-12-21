// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// Bibliotecas que toda página da loja usa: ficam num único arquivo "vendor".
// As bibliotecas pesadas e raras (realce de código, diagramas) ficam fora para
// continuar sendo baixadas só quando alguém precisa delas.
const CORE_VENDOR =
  /node_modules\/(react|react-dom|scheduler|@tanstack|@radix-ui|@floating-ui|@supabase|lucide-react|zod|clsx|tailwind-merge|class-variance-authority|sonner|aria-hidden|react-remove-scroll|react-remove-scroll-bar|react-style-singleton|use-callback-ref|use-sidecar|tslib|seroval|seroval-plugins|tiny-invariant|tiny-warning|cookie-es|use-sync-external-store|isbot)\//;
// Código da loja usado por mais de uma página (dados, carrinho, componentes).
const SHARED_SOURCE = /\/src\/(lib|data|hooks|integrations|components\/(ui|store|checkout))\//;

export default defineConfig({
  vite: {
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              // Poucos arquivos grandes em vez de dezenas de pequenos: lojas
              // abertas por espelhamento estouram o limite de requisições.
              codeSplitting: {
                groups: [
                  { name: "vendor", test: CORE_VENDOR, priority: 20 },
                  { name: "shared", test: SHARED_SOURCE, minShareCount: 2, priority: 10 },
                ],
              },
            },
          },
        },
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
