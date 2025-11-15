import { Alert, AlertDescription } from "./ui/alert";
import { Info, ExternalLink } from "lucide-react";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../utils/supabase/client";

export function GoogleSetupWarning() {
  const misconfigured = !SUPABASE_URL || !SUPABASE_ANON_KEY;

  return (
    <Alert className={misconfigured ? "mb-6 border-amber-500/20 bg-amber-950/20" : "mb-6 border-primary/10 bg-card/80"}>
      <Info className={misconfigured ? "h-4 w-4 text-amber-500" : "h-4 w-4 text-primary"} />
      <AlertDescription className={misconfigured ? "text-amber-200" : "text-foreground/80"}>
        <div className="flex items-center justify-between">
          <span>
            {misconfigured ? 'Para usar el login con Google, configura SUPABASE_URL y PUBLIC_ANON_KEY en el entorno.' : 'El login con Google está disponible si configuraste OAuth en Supabase.'}
          </span>
          <a
            href="https://supabase.com/docs/guides/auth/social-login/auth-google"
            target="_blank"
            rel="noopener noreferrer"
            className={misconfigured ? "flex items-center gap-1 text-amber-400 hover:text-amber-300 underline" : "flex items-center gap-1 text-primary hover:text-primary/80 underline"}
          >
            Ver guía
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </AlertDescription>
    </Alert>
  );
}