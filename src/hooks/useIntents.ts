import { useState, useMemo } from "react";
import { useAppKitAccount } from '@reown/appkit/react';
import type { Intent } from "../types";

// Hook para leer intents desde el contrato RecorrHook
export function useIntents() {
  const { address } = useAppKitAccount();
  const [intentIds] = useState<bigint[]>(() => {
    // Leer IDs de intents guardados en localStorage (creados por el usuario)
    const storedIds = localStorage.getItem("userIntentIds");
    if (storedIds) {
      try {
        const ids = JSON.parse(storedIds) as string[];
        return ids.map(id => BigInt(id));
      } catch (e) {
        console.error("Error parsing intent IDs:", e);
        return [];
      }
    }
    return [];
  });

  // Por ahora retornamos array vacío si no hay IDs
  // En producción usarías multicall o eventos para leer del contrato
  const intents = useMemo(() => {
    if (!address) return [];
    
    // TODO: Implementar lectura real con useReadContract para cada ID
    // Por ahora retornamos vacío hasta que el usuario cree intents
    const fetchedIntents: Intent[] = [];
    
    return fetchedIntents;
  }, [address]);

  const addIntentId = (id: bigint) => {
    const newIds = [...intentIds, id];
    localStorage.setItem("userIntentIds", JSON.stringify(newIds.map(i => i.toString())));
  };

  return {
    intents,
    addIntentId,
  };
}
