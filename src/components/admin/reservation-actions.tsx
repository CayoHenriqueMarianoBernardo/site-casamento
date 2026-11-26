"use client";

import { Check, Loader2, Undo2, X } from "lucide-react";
import { useActionState } from "react";
import { reservationAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";

export function ReservationActions({ id, status }: { id: string; status: "ACTIVE" | "RECEIVED" | "CANCELLED" }) {
  const [state, action, pending] = useActionState(reservationAction, null);
  if (status === "CANCELLED") return null;

  return (
    <form
      action={action}
      className="flex items-center gap-1.5"
      onSubmit={(e) => {
        const op = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
        if (op === "cancel" && !window.confirm("Cancelar esta reserva? A unidade volta a ficar disponível no site.")) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      {status === "ACTIVE" ? (
        <>
          <Button type="submit" name="op" value="received" size="sm" variant="outline" disabled={pending} title="Marcar como recebido">
            {pending ? <Loader2 className="animate-spin" /> : <Check />} Recebido
          </Button>
          <Button type="submit" name="op" value="cancel" size="sm" variant="ghost" className="text-danger hover:bg-danger/10" disabled={pending} title="Cancelar reserva">
            <X /> Cancelar
          </Button>
        </>
      ) : (
        <Button type="submit" name="op" value="undo-received" size="sm" variant="ghost" disabled={pending} title="Desfazer recebimento">
          <Undo2 /> Desfazer
        </Button>
      )}
      {state && !state.ok && <span className="text-xs text-danger">{state.error}</span>}
    </form>
  );
}
