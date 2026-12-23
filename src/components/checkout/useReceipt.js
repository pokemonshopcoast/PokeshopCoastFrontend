'use client';
import { useRef, useState } from 'react';
import { getServices } from '@/services/container';

const EMPTY = { status: 'idle', file: null, data: null, error: '' };

/**
 * Comprobante de transferencia: se sube apenas se elige, así el error (o el OK)
 * se ve en el momento. status: idle | uploading | ready | error
 */
export function useReceipt() {
  const [receipt, setReceipt] = useState(EMPTY);
  const sequence = useRef(0);

  const pickReceipt = async (file) => {
    const mine = ++sequence.current;
    if (!file) {
      setReceipt(EMPTY);
      return;
    }
    setReceipt({ status: 'uploading', file, data: null, error: '' });
    try {
      const data = await getServices().orders.uploadReceipt(file);
      if (mine === sequence.current) setReceipt({ status: 'ready', file, data, error: '' });
    } catch (error) {
      if (mine !== sequence.current) return;
      setReceipt({ status: 'error', file, data: null, error: error.message || 'No pudimos subir el comprobante.' });
    }
  };

  return { receipt, pickReceipt };
}
