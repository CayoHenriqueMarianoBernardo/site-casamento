"use client";

import { Loader2, Undo2 } from "lucide-react";
import { useActionState, useState } from "react";
import { cancelReservationAction } from "@/app/actions/public";
import { Button } from "@/components/ui/button";

export function CancelReservationForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(cancelReservationAction, null);
  const [confirming, setConfirming] = useState(false);

  if (state?.ok) {
    return <p className="mt-6 rounded-md bg-sage-mist px-4 py-3 text-sm text-olive-deep">Reserva cancelada. O presente voltou para a lista.</p>;
  }

  return (
    <div className="mt-7 border-t border-olive/15 pt-6">
      {!confirming ? (
        <Button variant="outline" className="w-full" onClick={() => setConfirming(true)}>
          <Undo2 /> Cancelar reserva
        </Button>
      ) : (
        <form action={action} className="space-y-3">
          <input type="hidden" name="token" value={token} />
          <p className="text-sm text-ink-soft">Tem certeza? O presente ficará disponível para outra pessoa reservar.</p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" className="flex-1" onClick={() => setConfirming(false)}>
              Manter
            </Button>
            <Button type="submit" variant="danger" className="flex-1" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} Sim, cancelar
            </Button>
          </div>
          {state && !state.ok && (
            <p className="text-sm text-danger" role="alert">
              {state.error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
