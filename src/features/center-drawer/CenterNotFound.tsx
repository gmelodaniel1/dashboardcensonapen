import { SearchX } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { SheetClose, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

/** `center=id` na URL, mas o centro não existe (link antigo ou id digitado errado). */
export function CenterNotFound() {
  return (
    <div className="flex flex-col items-center gap-3 py-10 text-center">
      <SearchX className="size-8 text-muted" aria-hidden="true" />
      <SheetHeader className="items-center pr-0">
        <SheetTitle>Centro não encontrado</SheetTitle>
        <SheetDescription>O centro pedido não existe ou foi removido da rede.</SheetDescription>
      </SheetHeader>
      <SheetClose asChild>
        <Button variant="outline">Fechar</Button>
      </SheetClose>
    </div>
  );
}
