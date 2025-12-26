
export type ProgramGroup = 'regulier' | 'subvention' | 'all';

export interface AllocationRecord {
  id: string;
  type: string;
  programme: string;
  perimetre: string;
  essenceModifiee: string;
  nombreAjuste: number;
  supConcernee: number;
  plantationPar: string;
  draenf: string;
  dpanef: string;
  marchePlantation: string;
  etatFinale: string;
  marcheFP: string;
  pepiniereSSP: string;
  pepiniereEnlevementReel: string;
  nombrePlantsReel: number;
  pourcentageRealisation: number;
  dateEnlevement: string;
  emetteurBE: string;
  observationDraenf: string;
  programGroup: ProgramGroup;
}

export interface StockPrevisionnel {
  marcheFP: string;
  essence: string;
  quantiteInitiale: number;
}

export type ViewType = 'dashboard' | 'table' | 'enlevements' | 'pepinieres' | 'pivot';
