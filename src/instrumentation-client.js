import { installSharedRsc } from '@/services/http/sharedRsc';

// Next lo corre antes de hidratar: ya está puesto cuando sale la primera navegación.
installSharedRsc();
