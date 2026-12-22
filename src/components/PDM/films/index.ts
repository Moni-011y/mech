import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

/* One short 3D film per PDM topic, each loaded only when a lesson that uses it is opened. */

export const FILMS = {
  flange: lazy(() => import('./FlangeFilm')),
  vault: lazy(() => import('./VaultFilm')),
  cad: lazy(() => import('./CadFilm')),
  checkout: lazy(() => import('./CheckoutFilm')),
  revision: lazy(() => import('./RevisionFilm')),
  metadata: lazy(() => import('./MetadataFilm')),
  bom: lazy(() => import('./BomFilm')),
  whereused: lazy(() => import('./WhereUsedFilm')),
  lifecycle: lazy(() => import('./LifecycleStatesFilm')),
  workflow: lazy(() => import('./WorkflowFilm')),
  ecr: lazy(() => import('./EcrFilm')),
  access: lazy(() => import('./AccessFilm')),
  depts: lazy(() => import('./DepartmentsFilm')),
} satisfies Record<string, LazyExoticComponent<ComponentType>>;

export type FilmId = keyof typeof FILMS;
