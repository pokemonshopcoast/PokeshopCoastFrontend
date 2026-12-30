'use client';
import { useEffect, useState } from 'react';
import { copyrightYear } from '@/config/site';

/**
 * Las páginas quedan guardadas hasta 30 días: arranca con el año que vino en el HTML
 * (servidor y navegador muestran lo mismo) y, si ya cambió, se corrige al cargar.
 */
export default function CopyrightYear({ initial }) {
  const [year, setYear] = useState(initial);
  useEffect(() => setYear(copyrightYear()), []);
  return year;
}
