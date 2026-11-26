"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useActionState, useState } from "react";
import { deleteGiftAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";

/** Só aparece para presentes sem nenhuma reserva — a regra também é validada no servidor. */
export function DeleteGiftButton({ id }: { id: string }) {
  const [state, action, pending] = useActionState(deleteGiftAction, null);
  const [confirm, setConfirm] = useState(false);
  if (!confirm) {
    return (
      <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/10" onClick={() => setConfirm(true)}>
        <Trash2 /> Excluir
      </Button>
    );
  }
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirm(false)}>
        Cancelar
      </Button>
      <Button type="submit" variant="danger" size="sm" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} Confirmar exclusão
      </Button>
      {state && !state.ok && <span className="text-xs text-danger">{state.error}</span>}
    </form>
  );
}
